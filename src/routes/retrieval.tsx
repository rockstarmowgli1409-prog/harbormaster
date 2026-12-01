import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { GhostButton, Panel, PrimaryButton, Shell } from "@/components/shell";
import { GOLD } from "@/lib/harbor/corpus";
import { answerFromPassages } from "@/lib/harbor/grok";
import { buildIndex, comparisonReports, evaluate, search, type IndexMode } from "@/lib/harbor/retrieve";

export const Route = createFileRoute("/retrieval")({ component: RetrievalPage });

function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

function RetrievalPage() {
  const [question, setQuestion] = useState(GOLD[0].question);
  const [mode, setMode] = useState<IndexMode>("contextual");
  const [expand, setExpand] = useState(true);
  const [useRerank, setUseRerank] = useState(true);
  const [alpha, setAlpha] = useState(0.45);
  const [answer, setAnswer] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const reports = useMemo(() => comparisonReports(alpha), [alpha]);
  const active = useMemo(
    () =>
      evaluate(mode, {
        expand,
        alpha,
        rerank: useRerank,
        label: "This setting",
      }),
    [mode, expand, alpha, useRerank],
  );
  const hits = useMemo(
    () => search(buildIndex(mode), question, { expand, alpha, rerank: useRerank, k: 4 }),
    [mode, question, expand, alpha, useRerank],
  );

  async function ask() {
    setPending(true);
    setError(null);
    setAnswer(null);
    const result = await answerFromPassages({
      data: {
        question,
        passages: hits.map((hit) => ({
          id: hit.chunk.id,
          doc: hit.chunk.doc,
          section: hit.chunk.section,
          text: hit.chunk.text,
        })),
      },
    });
    setPending(false);
    if (!result.ok) setError(result.error);
    else setAnswer(result.text);
  }

  const chart = reports.map((report) => ({
    name: report.label.replace("Contextual + rerank", "Rerank").replace("Raw + synonyms", "Synonyms").replace("Contextual", "Context").replace("Raw body", "Raw"),
    hit: Math.round(report.hitAt1 * 100),
  }));

  return (
    <Shell>
      <p className="text-xs text-muted">Retrieval · gold set of {GOLD.length}</p>
      <h1 className="mt-2 text-4xl">Check the chunk before you tune the prompt.</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        Each chunk is a section of the terminal’s tariff, yard orders, or shed rules.
        Contextual mode prepends the document and section title before TF–IDF and BM25,
        which is where words like “refrigerated” and the box number actually live.
        The reranker then mixes coverage, phrase, title, and an exact container-id feature.
      </p>

      <div className="mt-6 grid gap-3 sm:grid-cols-4">
        {reports.map((report) => (
          <Panel key={report.label} className="p-3">
            <p className="text-xs text-muted">{report.label}</p>
            <p className="mt-2 font-mono text-2xl tabular-nums">{pct(report.hitAt1)}</p>
            <p className="text-xs text-faint">Hit@1 · Hit@3 {pct(report.hitAt3)} · MRR {report.mrr.toFixed(2)}</p>
          </Panel>
        ))}
      </div>

      <Panel className="mt-4 h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chart} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
            <XAxis dataKey="name" tick={{ fill: "var(--color-muted)", fontSize: 11 }} interval={0} />
            <YAxis domain={[0, 100]} tick={{ fill: "var(--color-faint)", fontSize: 11 }} />
            <Tooltip
              cursor={{ fill: "var(--color-raised)" }}
              contentStyle={{ background: "var(--color-surface)", border: "1px solid var(--color-line)", borderRadius: 8 }}
            />
            <Bar dataKey="hit" fill="var(--color-accent)" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Panel>

      <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <Panel>
          <label className="text-xs text-muted" htmlFor="q">Question</label>
          <textarea
            id="q"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            rows={4}
            className="mt-2 w-full resize-none rounded-md border border-line bg-raised px-3 py-3 text-sm text-fg outline-none"
          />
          <div className="mt-3 flex flex-wrap gap-2">
            {GOLD.map((gold) => (
              <button
                key={gold.id}
                type="button"
                onClick={() => setQuestion(gold.question)}
                className="min-h-11 rounded-sm border border-line px-3 text-xs text-muted"
              >
                {gold.id.toUpperCase()}
              </button>
            ))}
          </div>
          <div className="mt-4 space-y-3 text-sm">
            <Toggle label="Contextual chunk (doc + section + body)" on={mode === "contextual"} set={(v) => setMode(v ? "contextual" : "raw")} />
            <Toggle label="Synonym expansion (plug → electricity)" on={expand} set={setExpand} />
            <Toggle label="Reranker" on={useRerank} set={setUseRerank} />
            <label className="block text-muted">
              Vector weight {alpha.toFixed(2)}
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(alpha * 100)}
                onChange={(e) => setAlpha(Number(e.target.value) / 100)}
                className="mt-2 w-full accent-accent"
              />
            </label>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <PrimaryButton onClick={ask} disabled={pending || hits.length === 0}>
              {pending ? "Writing…" : "Answer from these chunks"}
            </PrimaryButton>
            <GhostButton onClick={() => { setAnswer(null); setError(null); }}>Clear reply</GhostButton>
          </div>
          <p className="mt-3 text-xs text-faint">
            This setting’s Hit@1 is {pct(active.hitAt1)}. Failed at Hit@3: {active.failed.length}.
          </p>
        </Panel>

        <div className="space-y-3">
          {hits.map((hit, index) => (
            <Panel key={hit.chunk.id}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-mono text-xs text-muted">#{index + 1} · {hit.chunk.id}</p>
                <p className="font-mono text-xs tabular-nums text-fg">
                  {useRerank ? hit.rerank.toFixed(2) : hit.hybrid.toFixed(2)}
                </p>
              </div>
              <h2 className="mt-1 text-xl">{hit.chunk.section}</h2>
              <p className="text-xs text-faint">{hit.chunk.doc}</p>
              <p className="mt-2 text-sm leading-relaxed text-muted">{hit.chunk.text}</p>
              <div className="mt-3 h-1.5 overflow-hidden rounded-sm bg-raised">
                <div
                  className="h-full bg-accent"
                  style={{ width: `${Math.round((useRerank ? hit.rerank : hit.hybrid) * 100)}%` }}
                />
              </div>
              <p className="mt-2 font-mono text-xs text-faint">
                cov {hit.features.coverage.toFixed(2)} · phrase {hit.features.phrase} · title {hit.features.title.toFixed(2)} · id {hit.features.exactId}
              </p>
            </Panel>
          ))}
          {answer && (
            <Panel>
              <p className="text-xs text-muted">Cited answer</p>
              <p className="mt-2 text-sm leading-relaxed">{answer}</p>
            </Panel>
          )}
          {error && (
            <Panel>
              <p className="text-sm text-bad">{error}</p>
              <p className="mt-2 text-sm text-muted">The ranking above is still the result. The model only writes the sentence.</p>
            </Panel>
          )}
        </div>
      </div>

      <Panel className="mt-4">
        <h2 className="text-2xl">Why a question misses</h2>
        <ul className="mt-3 space-y-3">
          {active.questions.filter((q) => !q.hitAt1).map((q) => (
            <li key={q.gold.id} className="border-t border-line pt-3 text-sm">
              <p className="text-fg">{q.gold.question}</p>
              <p className="mt-1 text-muted">{q.gold.trap}</p>
              <p className="mt-1 font-mono text-xs text-faint">
                wanted {q.gold.chunkId} · rank {q.rank ?? "miss"} · top {q.topId}
              </p>
            </li>
          ))}
          {active.questions.every((q) => q.hitAt1) && (
            <li className="text-sm text-muted">Every gold question is rank 1 with this setting.</li>
          )}
        </ul>
      </Panel>
    </Shell>
  );
}

function Toggle({ label, on, set }: { label: string; on: boolean; set: (v: boolean) => void }) {
  return (
    <button type="button" onClick={() => set(!on)} className="flex min-h-11 w-full items-center justify-between gap-3 text-left">
      <span className="text-muted">{label}</span>
      <span className={on ? "font-mono text-xs text-ok" : "font-mono text-xs text-faint"}>{on ? "On" : "Off"}</span>
    </button>
  );
}
