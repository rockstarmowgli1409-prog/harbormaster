import { CHUNKS, GOLD, SYNONYMS, type Chunk, type GoldQuestion } from "./corpus";

const STOP = new Set([
  "a", "an", "the", "of", "on", "in", "for", "to", "and", "or", "is", "does",
  "do", "how", "what", "which", "when", "from", "per", "it", "be", "by", "with",
  "at", "as", "that", "this", "are", "was", "can", "may", "its", "if", "not",
  "into", "inside", "about", "during", "keep", "does",
]);

export type IndexMode = "raw" | "contextual";

export type Scored = {
  chunk: Chunk;
  bm25: number;
  cosine: number;
  hybrid: number;
  rerank: number;
  features: {
    bm25: number;
    cosine: number;
    coverage: number;
    phrase: number;
    title: number;
    exactId: number;
  };
};

export type EvalQuestion = {
  gold: GoldQuestion;
  hitAt1: boolean;
  hitAt3: boolean;
  reciprocal: number;
  topId: string | null;
  rank: number | null;
};

export type EvalReport = {
  label: string;
  hitAt1: number;
  hitAt3: number;
  mrr: number;
  failed: EvalQuestion[];
  questions: EvalQuestion[];
};

export type Index = {
  mode: IndexMode;
  chunks: Chunk[];
  docs: string[][];
  idf: Map<string, number>;
  tfidf: Map<string, number>[];
  avgLen: number;
  lengths: number[];
};

function tokenize(input: string): string[] {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 1 && !STOP.has(t));
}

export function expandTokens(tokens: string[], expand: boolean): string[] {
  if (!expand) return tokens;
  const out = [...tokens];
  for (const token of tokens) {
    for (const alt of SYNONYMS[token] ?? []) {
      if (!out.includes(alt)) out.push(alt);
    }
  }
  return out;
}

function indexedText(chunk: Chunk, mode: IndexMode): string {
  if (mode === "raw") return chunk.text;
  return `${chunk.doc}. Section: ${chunk.section}. ${chunk.text}`;
}

export function buildIndex(mode: IndexMode): Index {
  const docs = CHUNKS.map((chunk) => tokenize(indexedText(chunk, mode)));
  const df = new Map<string, number>();
  for (const doc of docs) {
    for (const term of new Set(doc)) df.set(term, (df.get(term) ?? 0) + 1);
  }
  const n = docs.length;
  const idf = new Map<string, number>();
  for (const [term, count] of df) {
    idf.set(term, Math.log(1 + (n - count + 0.5) / (count + 0.5)));
  }
  const tfidf = docs.map((doc) => {
    const tf = new Map<string, number>();
    for (const term of doc) tf.set(term, (tf.get(term) ?? 0) + 1);
    const vec = new Map<string, number>();
    let norm = 0;
    for (const [term, count] of tf) {
      const weight = (1 + Math.log(count)) * (idf.get(term) ?? 0);
      vec.set(term, weight);
      norm += weight * weight;
    }
    const denom = Math.sqrt(norm) || 1;
    for (const [term, weight] of vec) vec.set(term, weight / denom);
    return vec;
  });
  const lengths = docs.map((doc) => doc.length || 1);
  const avgLen = lengths.reduce((sum, len) => sum + len, 0) / lengths.length;
  return { mode, chunks: CHUNKS, docs, idf, tfidf, avgLen, lengths };
}

function bm25Score(index: Index, docIndex: number, query: string[]): number {
  const k1 = 1.2;
  const b = 0.75;
  const tf = new Map<string, number>();
  for (const term of index.docs[docIndex]) tf.set(term, (tf.get(term) ?? 0) + 1);
  const len = index.lengths[docIndex];
  let score = 0;
  for (const term of query) {
    const freq = tf.get(term) ?? 0;
    if (!freq) continue;
    const idf = index.idf.get(term) ?? 0;
    const denom = freq + k1 * (1 - b + (b * len) / index.avgLen);
    score += idf * ((freq * (k1 + 1)) / denom);
  }
  return score;
}

function cosine(index: Index, docIndex: number, query: string[]): number {
  const tf = new Map<string, number>();
  for (const term of query) tf.set(term, (tf.get(term) ?? 0) + 1);
  let norm = 0;
  const q = new Map<string, number>();
  for (const [term, count] of tf) {
    const weight = (1 + Math.log(count)) * (index.idf.get(term) ?? 0);
    if (!weight) continue;
    q.set(term, weight);
    norm += weight * weight;
  }
  const denom = Math.sqrt(norm) || 1;
  let dot = 0;
  const doc = index.tfidf[docIndex];
  for (const [term, weight] of q) dot += (weight / denom) * (doc.get(term) ?? 0);
  return dot;
}

function clamp01(n: number): number {
  if (n < 0) return 0;
  if (n > 1) return 1;
  return n;
}

function featuresFor(chunk: Chunk, query: string[], bm25: number, cosineScore: number): Scored["features"] {
  const titleTokens = new Set(tokenize(`${chunk.doc} ${chunk.section}`));
  const body = tokenize(chunk.text);
  const hay = new Set([...titleTokens, ...body]);
  const uniqueQuery = [...new Set(query)];
  const covered = uniqueQuery.filter((term) => hay.has(term)).length;
  const coverage = uniqueQuery.length ? covered / uniqueQuery.length : 0;
  let phrase = 0;
  const blob = `${chunk.doc} ${chunk.section} ${chunk.text}`.toLowerCase().replace(/[^a-z0-9]+/g, " ");
  for (let i = 0; i < uniqueQuery.length - 1; i += 1) {
    const bigram = `${uniqueQuery[i]} ${uniqueQuery[i + 1]}`;
    if (blob.includes(bigram)) phrase = 1;
  }
  const titleHits = uniqueQuery.filter((term) => titleTokens.has(term)).length;
  const title = uniqueQuery.length ? titleHits / uniqueQuery.length : 0;
  const ids: string[] = blob.match(/[a-z]{4}\d{7}/g) ?? [];
  const exactId = uniqueQuery.some((term) => ids.includes(term)) ? 1 : 0;
  return { bm25: clamp01(bm25), cosine: clamp01(cosineScore), coverage, phrase, title, exactId };
}

export function search(
  index: Index,
  question: string,
  options: { expand: boolean; alpha: number; k?: number; rerank: boolean },
): Scored[] {
  const k = options.k ?? 5;
  const query = expandTokens(tokenize(question), options.expand);
  if (query.length === 0) return [];
  const rough = index.chunks.map((chunk, i) => ({
    chunk,
    bm25: bm25Score(index, i, query),
    cosine: cosine(index, i, query),
  }));
  const maxBm25 = Math.max(...rough.map((row) => row.bm25), 0);
  const maxCos = Math.max(...rough.map((row) => row.cosine), 0);
  const alpha = clamp01(options.alpha);
  const ranked = rough
    .map((row) => {
      const bm25n = maxBm25 > 0 ? row.bm25 / maxBm25 : 0;
      const cosn = maxCos > 0 ? row.cosine / maxCos : 0;
      const features = featuresFor(row.chunk, query, bm25n, cosn);
      const hybrid = alpha * cosn + (1 - alpha) * bm25n;
      const rerank =
        0.18 * features.bm25 +
        0.16 * features.cosine +
        0.18 * features.coverage +
        0.14 * features.phrase +
        0.14 * features.title +
        0.2 * features.exactId;
      return { ...row, hybrid, rerank, features };
    })
    .sort((a, b) => (options.rerank ? b.rerank - a.rerank : b.hybrid - a.hybrid));
  return ranked.slice(0, k);
}

export function evaluate(
  mode: IndexMode,
  options: { expand: boolean; alpha: number; rerank: boolean; label: string },
): EvalReport {
  const index = buildIndex(mode);
  const questions = GOLD.map((gold) => {
    const hits = search(index, gold.question, { ...options, k: 5 });
    const rankIndex = hits.findIndex((hit) => hit.chunk.id === gold.chunkId);
    const rank = rankIndex === -1 ? null : rankIndex + 1;
    return {
      gold,
      hitAt1: rank === 1,
      hitAt3: rank !== null && rank <= 3,
      reciprocal: rank ? 1 / rank : 0,
      topId: hits[0]?.chunk.id ?? null,
      rank,
    };
  });
  const n = questions.length || 1;
  return {
    label: options.label,
    hitAt1: questions.filter((q) => q.hitAt1).length / n,
    hitAt3: questions.filter((q) => q.hitAt3).length / n,
    mrr: questions.reduce((sum, q) => sum + q.reciprocal, 0) / n,
    failed: questions.filter((q) => !q.hitAt3),
    questions,
  };
}

export function comparisonReports(alpha = 0.45): EvalReport[] {
  return [
    evaluate("raw", { expand: false, alpha, rerank: false, label: "Raw body" }),
    evaluate("raw", { expand: true, alpha, rerank: false, label: "Raw + synonyms" }),
    evaluate("contextual", { expand: true, alpha, rerank: false, label: "Contextual" }),
    evaluate("contextual", {
      expand: true,
      alpha,
      rerank: true,
      label: "Contextual + rerank",
    }),
  ];
}

export function chunkById(id: string): Chunk | undefined {
  return CHUNKS.find((chunk) => chunk.id === id);
}
