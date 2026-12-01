export type GoalId = "reefer-row" | "saturday" | "hazmat";

export type Goal = {
  id: GoalId;
  title: string;
  prompt: string;
};

export const GOALS: Goal[] = [
  {
    id: "reefer-row",
    title: "Free time and a yard row",
    prompt: "Find MSC free time for a 40-foot reefer, and the yard row for container MSCU4829103.",
  },
  {
    id: "saturday",
    title: "Saturday gate",
    prompt: "What time does the gate close on Saturday?",
  },
  {
    id: "hazmat",
    title: "Class 3 next to class 8",
    prompt: "Can IMDG class 3 sit next to class 8 in Shed B?",
  },
];

type Block =
  | { kind: "p"; text: string }
  | { kind: "h"; text: string }
  | { kind: "link"; label: string; href: string }
  | { kind: "table"; headers: string[]; rows: string[][] }
  | { kind: "form"; field: string; label: string; button: string }
  | { kind: "error"; text: string };

type Page = { path: string; title: string; blocks: Block[] };

const HOME: Page = {
  path: "/",
  title: "Oak Bay Terminal",
  blocks: [
    { kind: "h", text: "Public desk" },
    {
      kind: "p",
      text: "Tariff, gate hours, the yard board, and Shed B. The carrier folder is only linked from a yard result.",
    },
    { kind: "link", label: "Tariff", href: "/tariff" },
    { kind: "link", label: "Gate hours", href: "/hours" },
    { kind: "link", label: "Yard board", href: "/yard" },
    { kind: "link", label: "Hazmat shed", href: "/hazmat" },
    { kind: "link", label: "Crane notices", href: "/crane" },
  ],
};

const TARIFF: Page = {
  path: "/tariff",
  title: "Tariff",
  blocks: [
    { kind: "h", text: "Free time and power" },
    {
      kind: "table",
      headers: ["Service", "Rule"],
      rows: [
        ["MSC dry 20' and 40'", "5 calendar days, then $95"],
        ["MSC reefer 40'", "3 calendar days, then $185"],
        ["COSCO dry", "4 working days, then $110"],
        ["Reefer electricity", "$62 per calendar day from discharge, including free time"],
      ],
    },
    { kind: "link", label: "Back to desk", href: "/" },
  ],
};

const HOURS: Page = {
  path: "/hours",
  title: "Gate hours",
  blocks: [
    { kind: "h", text: "Gate" },
    { kind: "p", text: "Monday to Friday, 07:00 to 16:30. Saturday opens at 08:00 and closes at 12:00. Sunday the gate is closed." },
    { kind: "link", label: "Back to desk", href: "/" },
  ],
};

const YARD: Page = {
  path: "/yard",
  title: "Yard board",
  blocks: [
    { kind: "h", text: "Look up a box" },
    { kind: "p", text: "The board is empty until you submit a container number." },
    { kind: "form", field: "container", label: "Container", button: "Look up" },
    { kind: "link", label: "Back to desk", href: "/" },
  ],
};

const HAZMAT: Page = {
  path: "/hazmat",
  title: "Shed B",
  blocks: [
    { kind: "h", text: "Segregation" },
    { kind: "p", text: "IMDG class 3 may not sit next to class 8 in Shed B. Keep at least two empty bays between them. A segregation plan is required before discharge." },
    { kind: "link", label: "Back to desk", href: "/" },
  ],
};

const CRANE: Page = {
  path: "/crane",
  title: "Crane notices",
  blocks: [
    { kind: "h", text: "Wind" },
    { kind: "p", text: "Crane 2 stops above 40 knots. Storage charges do not pause for a closure under six hours. This page does not list free time or yard rows." },
    { kind: "link", label: "Back to desk", href: "/" },
  ],
};

const CARRIER_DOWN: Page = {
  path: "/carrier",
  title: "Carrier folder",
  blocks: [
    { kind: "error", text: "503 — MSC document portal did not answer. Try again." },
    { kind: "link", label: "Try again", href: "/carrier" },
    { kind: "link", label: "Back to yard", href: "/yard" },
  ],
};

const CARRIER_UP: Page = {
  path: "/carrier",
  title: "Carrier folder",
  blocks: [
    { kind: "h", text: "MSCU4829103" },
    { kind: "p", text: "Booking release is on file. The pre-trip certificate is not on file." },
    { kind: "link", label: "Back to yard", href: "/yard" },
  ],
};

export type Action =
  | { type: "click"; label: string }
  | { type: "fill"; field: string; value: string }
  | { type: "submit" }
  | { type: "read" }
  | { type: "back" }
  | { type: "finish"; answer: string };

export type TraceStep = {
  action: string;
  result: string;
  ok: boolean;
};

export type PortalState = {
  path: string;
  stack: string[];
  draft: string;
  query: string;
  carrierHits: number;
  evidence: string[];
  trace: TraceStep[];
  answer: string | null;
  rejectedFinish: string | null;
};

export function initialPortal(): PortalState {
  return {
    path: "/",
    stack: [],
    draft: "",
    query: "",
    carrierHits: 0,
    evidence: [],
    trace: [],
    answer: null,
    rejectedFinish: null,
  };
}

function yardResult(query: string): Block[] {
  const id = query.toUpperCase().replace(/\s+/g, "");
  if (id === "MSCU4829103") {
    return [
      { kind: "h", text: "MSCU4829103" },
      { kind: "p", text: "40-foot reefer. Row C, slot C-14. Alarm open. Pre-trip certificate missing on the yard file." },
      { kind: "link", label: "Carrier status", href: "/carrier" },
      { kind: "link", label: "Back to desk", href: "/" },
    ];
  }
  if (id === "COSU2201844") {
    return [
      { kind: "h", text: "COSU2201844" },
      { kind: "p", text: "20-foot dry. Row A, slot A-02. Discharged 20 Nov 2026. No hold." },
      { kind: "link", label: "Back to desk", href: "/" },
    ];
  }
  return [
    { kind: "p", text: `No box named ${query || "(blank)"} is on the board.` },
    { kind: "form", field: "container", label: "Container", button: "Look up" },
    { kind: "link", label: "Back to desk", href: "/" },
  ];
}

export function pageFor(state: PortalState): Page {
  if (state.path === "/yard" && state.query) {
    return { path: "/yard", title: "Yard board", blocks: yardResult(state.query) };
  }
  if (state.path === "/carrier") return state.carrierHits >= 2 ? CARRIER_UP : CARRIER_DOWN;
  if (state.path === "/tariff") return TARIFF;
  if (state.path === "/hours") return HOURS;
  if (state.path === "/hazmat") return HAZMAT;
  if (state.path === "/crane") return CRANE;
  if (state.path === "/yard") return YARD;
  return HOME;
}

export function visibleText(state: PortalState): string {
  return pageFor(state)
    .blocks.map((block) => {
      if (block.kind === "table") {
        return [block.headers.join(" | "), ...block.rows.map((row) => row.join(" | "))].join("\n");
      }
      if (block.kind === "link") return block.label;
      if (block.kind === "form") return block.label;
      if (block.kind === "h" || block.kind === "p" || block.kind === "error") return block.text;
      return "";
    })
    .filter(Boolean)
    .join("\n");
}

function push(state: PortalState, action: string, result: string, ok: boolean): PortalState {
  return { ...state, trace: [...state.trace, { action, result, ok }], rejectedFinish: ok ? null : state.rejectedFinish };
}

function numbersIn(text: string): string[] {
  return text.match(/\d{1,2}:\d{2}|\$\d+|\d+/g) ?? [];
}

export function applyAction(state: PortalState, action: Action): PortalState {
  if (state.answer) return state;
  const page = pageFor(state);
  if (action.type === "click") {
    const link = page.blocks.find((block) => block.kind === "link" && block.label.toLowerCase() === action.label.toLowerCase());
    if (!link || link.kind !== "link") {
      return push(state, `click “${action.label}”`, "That link is not on this page.", false);
    }
    const nextHits = link.href === "/carrier" ? state.carrierHits + 1 : state.carrierHits;
    const next: PortalState = {
      ...state,
      stack: [...state.stack, state.path],
      path: link.href,
      carrierHits: nextHits,
      query: link.href === "/yard" ? state.query : state.query,
      rejectedFinish: null,
    };
    const landed = pageFor(next);
    const status = landed.blocks.find((block) => block.kind === "error");
    return push(next, `click “${link.label}”`, status && status.kind === "error" ? status.text : `Opened ${landed.title}.`, !status);
  }
  if (action.type === "fill") {
    const form = page.blocks.find((block) => block.kind === "form");
    if (!form || form.kind !== "form" || form.field !== action.field) {
      return push(state, `fill ${action.field}`, "That field is not on this page.", false);
    }
    return push({ ...state, draft: action.value, rejectedFinish: null }, `fill ${action.field}`, action.value, true);
  }
  if (action.type === "submit") {
    const form = page.blocks.find((block) => block.kind === "form");
    if (!form) return push(state, "submit", "There is no form on this page.", false);
    const next = { ...state, query: state.draft.trim(), rejectedFinish: null };
    return push(next, "submit", state.draft.trim() ? `Looked up ${state.draft.trim()}.` : "Submitted an empty lookup.", true);
  }
  if (action.type === "read") {
    const text = visibleText(state);
    return push({ ...state, evidence: [...state.evidence, text], rejectedFinish: null }, "read", "Copied the visible page into evidence.", true);
  }
  if (action.type === "back") {
    const stack = [...state.stack];
    const prev = stack.pop();
    if (!prev) return push(state, "back", "There is no previous page.", false);
    return push({ ...state, stack, path: prev, rejectedFinish: null }, "back", `Returned to ${prev}.`, true);
  }
  const evidence = state.evidence.join("\n");
  const missing = numbersIn(action.answer).filter((n) => !evidence.includes(n));
  const wantsRow = /row\s+[a-d]/i.test(action.answer);
  const rowOk = !wantsRow || /row\s+[a-d]/i.test(evidence);
  if (!evidence.trim() || missing.length > 0 || !rowOk) {
    const why = !evidence.trim()
      ? "Finish rejected: you have not read a page yet."
      : `Finish rejected: ${missing.join(", ") || "a row"} is not in the pages you read.`;
    return {
      ...push(state, "finish", why, false),
      rejectedFinish: why,
    };
  }
  return push({ ...state, answer: action.answer.trim(), rejectedFinish: null }, "finish", "Answer accepted. Every number in it was on a page you read.", true);
}

export function observation(state: PortalState): string {
  const page = pageFor(state);
  const links = page.blocks.filter((block) => block.kind === "link").map((block) => (block.kind === "link" ? block.label : ""));
  const form = page.blocks.find((block) => block.kind === "form");
  return [
    `URL: https://portal.oakbay.test${state.path}`,
    `Title: ${page.title}`,
    state.rejectedFinish ? `Last guard: ${state.rejectedFinish}` : "",
    form && form.kind === "form" ? `Form field: ${form.field}. Draft: ${state.draft || "(empty)"}` : "",
    `Links: ${links.join(", ") || "(none)"}`,
    "Visible text:",
    visibleText(state),
  ]
    .filter(Boolean)
    .join("\n");
}

/** Reliable policy. Same action type the model uses — it does not skip the pages. */
export function scriptedPlan(goal: GoalId): Action[] {
  if (goal === "saturday") {
    return [
      { type: "click", label: "Gate hours" },
      { type: "read" },
      { type: "finish", answer: "The gate closes at 12:00 on Saturday." },
    ];
  }
  if (goal === "hazmat") {
    return [
      { type: "click", label: "Hazmat shed" },
      { type: "read" },
      { type: "finish", answer: "No. Class 3 may not sit next to class 8 in Shed B. Keep at least two empty bays between them." },
    ];
  }
  return [
    { type: "click", label: "Tariff" },
    { type: "read" },
    { type: "click", label: "Back to desk" },
    { type: "click", label: "Yard board" },
    { type: "fill", field: "container", value: "MSCU4829103" },
    { type: "submit" },
    { type: "read" },
    { type: "click", label: "Carrier status" },
    { type: "click", label: "Try again" },
    { type: "read" },
    {
      type: "finish",
      answer: "MSC reefer 40' free time is 3 calendar days, then $185. MSCU4829103 is in Row C, slot C-14. The pre-trip certificate is not on file.",
    },
  ];
}

export function parseAction(raw: string): Action | null {
  const match = raw.match(/\{[\s\S]*\}/);
  if (!match) return null;
  try {
    const body = JSON.parse(match[0]) as { action?: string; label?: string; field?: string; value?: string; answer?: string };
    if (body.action === "click" && body.label) return { type: "click", label: body.label };
    if (body.action === "fill" && body.field && typeof body.value === "string") return { type: "fill", field: body.field, value: body.value };
    if (body.action === "submit") return { type: "submit" };
    if (body.action === "read") return { type: "read" };
    if (body.action === "back") return { type: "back" };
    if (body.action === "finish" && body.answer) return { type: "finish", answer: body.answer };
    return null;
  } catch {
    return null;
  }
}

export function runScripted(goal: GoalId): PortalState {
  return scriptedPlan(goal).reduce((state, action) => applyAction(state, action), initialPortal());
}
