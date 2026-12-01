import { DESK_DATE_LABEL } from "./corpus";

export type CaseId = "reefer-hold" | "demurrage" | "hazmat";

export type Check = { label: string; pass: boolean; detail: string };

export type TraceEvent = {
  id: string;
  wave: "plan" | "work" | "retry" | "judge";
  agent: string;
  status: "ok" | "timeout" | "retry-ok" | "ruled";
  title: string;
  detail: string;
};

export type CrewRun = {
  caseId: CaseId;
  title: string;
  recommendation: string;
  checks: Check[];
  memo: string;
  events: TraceEvent[];
  failedAgent: string;
};

export type CaseBrief = {
  id: CaseId;
  title: string;
  box: string;
  summary: string;
};

export const CASES: CaseBrief[] = [
  {
    id: "reefer-hold",
    title: "Live box, alarm open",
    box: "MSCU4829103",
    summary: "Temp alarm and a missing pre-trip. A trucker is at the gate asking for a pass.",
  },
  {
    id: "demurrage",
    title: "Demurrage invoice looks long",
    box: "COSU2201844",
    summary: "Invoice 8841 bills six demurrage days. The box is still in row A.",
  },
  {
    id: "hazmat",
    title: "Class 3 with no plan",
    box: "TCLU9088122",
    summary: "IMDG class 3 is on the crane. Shed B already has a class 8 in bay R10.",
  },
];

function workingDaysAfter(startIso: string, count: number): string[] {
  const days: string[] = [];
  const cursor = new Date(`${startIso}T12:00:00Z`);
  cursor.setUTCDate(cursor.getUTCDate() + 1);
  while (days.length < count) {
    const dow = cursor.getUTCDay();
    if (dow !== 0 && dow !== 6) days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

function calendarDaysInclusive(startIso: string, endIso: string): string[] {
  const days: string[] = [];
  const cursor = new Date(`${startIso}T12:00:00Z`);
  const end = new Date(`${endIso}T12:00:00Z`);
  while (cursor <= end) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

function reeferCase(failOnce: boolean): CrewRun {
  const free = ["2026-11-29", "2026-11-30", "2026-12-01"];
  const events: TraceEvent[] = [
    {
      id: "plan",
      wave: "plan",
      agent: "Planner",
      status: "ok",
      title: "Split the hold into three desks",
      detail:
        "Need the yard fact, the tariff clock, and the pre-trip file. The gate cannot print a pass from the yard fact alone.",
    },
    {
      id: "yard",
      wave: "work",
      agent: "Yard",
      status: "ok",
      title: "MSCU4829103 is in C-14",
      detail:
        "Discharged 28 Nov 2026. Set point −18°C, probe −11°C at 02:11, alarm open. Pre-trip certificate is not on the yard file.",
    },
    {
      id: "tariff",
      wave: "work",
      agent: "Tariff",
      status: "ok",
      title: "Last free day is today",
      detail: `MSC reefer free time is three calendar days from the day after discharge: ${free.join(", ")}. Desk date ${DESK_DATE_LABEL} is the last free day. Power still bills at $62 from discharge day, including today.`,
    },
  ];
  if (failOnce) {
    events.push({
      id: "carrier-fail",
      wave: "work",
      agent: "Carrier desk",
      status: "timeout",
      title: "Portal timed out",
      detail: "MSC document portal did not answer within 800ms. The graph retries this worker once. The others are not rerun.",
    });
  }
  events.push({
    id: "carrier",
    wave: failOnce ? "retry" : "work",
    agent: "Carrier desk",
    status: failOnce ? "retry-ok" : "ok",
    title: "Pre-trip still missing",
    detail: "MSC portal shows no pre-trip certificate uploaded for MSCU4829103. Booking release exists. Certificate does not.",
  });
  const checks: Check[] = [
    { label: "Yard location known", pass: true, detail: "Row C, slot C-14." },
    { label: "Temperature inside the set point", pass: false, detail: "Probe −11°C against a −18°C set point." },
    { label: "Pre-trip on file", pass: false, detail: "Missing in the yard file and on the carrier portal." },
    { label: "Carrier desk answered", pass: true, detail: failOnce ? "Answered on the retry." : "Answered on the first call." },
  ];
  return {
    caseId: "reefer-hold",
    title: "Hold MSCU4829103",
    recommendation: "Do not print a gate pass",
    failedAgent: "Carrier desk",
    checks,
    memo: `Hold the box. The alarm is open and the pre-trip certificate is missing, so the gate rule blocks the pass. Free time ends today (${free[2]}); power has been billing at $62 since discharge on 28 Nov. Tell the trucker the certificate has to land before the clerk will print.`,
    events: [
      ...events,
      {
        id: "judge",
        wave: "judge",
        agent: "Judge",
        status: "ruled",
        title: "Do not print a gate pass",
        detail: "Two hard fails (temperature and certificate). A timeout on the carrier desk did not erase the yard evidence, and the retry confirmed the missing file.",
      },
    ],
  };
}

function demurrageCase(failOnce: boolean): CrewRun {
  const free = workingDaysAfter("2026-11-20", 4);
  const demurrage = calendarDaysInclusive("2026-11-27", "2026-11-30");
  const events: TraceEvent[] = [
    {
      id: "plan",
      wave: "plan",
      agent: "Planner",
      status: "ok",
      title: "Count the days before arguing the invoice",
      detail: "Need discharge date, COSCO's free-time rule, the desk's counting rule, and the invoice line itself.",
    },
    {
      id: "yard",
      wave: "work",
      agent: "Yard",
      status: "ok",
      title: "Discharged 20 Nov, still in A-02",
      detail: "COSU2201844 discharged Friday 20 November 2026 at 16:40. No hold. Present on the desk date.",
    },
    {
      id: "tariff",
      wave: "work",
      agent: "Tariff",
      status: "ok",
      title: "Four working days",
      detail: `COSCO dry free time is four working days from the day after discharge. Those days are ${free.join(", ")}. First demurrage day is 27 Nov.`,
    },
    {
      id: "claims",
      wave: "work",
      agent: "Claims",
      status: "ok",
      title: "Four calendar days, not six",
      detail: `After free time, demurrage is every calendar day through the invoice date. That is ${demurrage.join(", ")} — ${demurrage.length} days. The discharge day is not counted. Dispute window is ten calendar days from 30 Nov, so it is open on ${DESK_DATE_LABEL}.`,
    },
  ];
  if (failOnce) {
    events.push({
      id: "doc-fail",
      wave: "work",
      agent: "Invoice desk",
      status: "timeout",
      title: "Invoice image timed out",
      detail: "The imaging share did not answer within 800ms. Retry only this worker.",
    });
  }
  events.push({
    id: "doc",
    wave: failOnce ? "retry" : "work",
    agent: "Invoice desk",
    status: failOnce ? "retry-ok" : "ok",
    title: "Invoice 8841 says six days",
    detail: "Line item: demurrage, 6 days, COSU2201844, invoice date 30 November 2026. No pickup date — the box was still in the yard.",
  });
  return {
    caseId: "demurrage",
    title: "Dispute invoice 8841",
    recommendation: "File the dispute for two extra days",
    failedAgent: "Invoice desk",
    checks: [
      { label: "Discharge date on file", pass: true, detail: "20 Nov 2026." },
      { label: "Free-time rule applied", pass: true, detail: `Working days ${free.join(", ")}.` },
      { label: "Billed days match the count", pass: false, detail: `Billed 6, counted ${demurrage.length}.` },
      { label: "Dispute window open", pass: true, detail: "Invoice date 30 Nov, desk date 1 Dec." },
      { label: "Invoice desk answered", pass: true, detail: failOnce ? "Answered on the retry." : "Answered on the first call." },
    ],
    memo: `File the dispute. COSCO allows four working days (${free.join(", ")}). Demurrage then runs 27–30 Nov inclusive, which is ${demurrage.length} calendar days, not 6. Ask them to rebill ${demurrage.length} days. The ten-day window is still open.`,
    events: [
      ...events,
      {
        id: "judge",
        wave: "judge",
        agent: "Judge",
        status: "ruled",
        title: "File the dispute for two extra days",
        detail: "The invoice line and the counted days disagree. The judge does not need the failed attempt; the retry brought the line back, and the count stands without it.",
      },
    ],
  };
}

function hazmatCase(failOnce: boolean): CrewRun {
  const events: TraceEvent[] = [
    {
      id: "plan",
      wave: "plan",
      agent: "Planner",
      status: "ok",
      title: "Check the plan and the neighbor",
      detail: "A class 3 cannot be discharged on a missing plan, and Shed B already has a corrosive.",
    },
    {
      id: "sop",
      wave: "work",
      agent: "SOP",
      status: "ok",
      title: "Two empty bays, plan before discharge",
      detail: "Class 3 may not sit next to class 8. Minimum two empty bays. No plan means the box stays on the crane. Class 3 bays are R1–R4. Class 8 bays are R9–R12.",
    },
    {
      id: "shed",
      wave: "work",
      agent: "Shed",
      status: "ok",
      title: "Class 8 already in R10",
      detail: "Bay R10 is occupied by a class 8. R5–R8 are the buffer and must stay empty while both classes are inside.",
    },
  ];
  if (failOnce) {
    events.push({
      id: "stow-fail",
      wave: "work",
      agent: "Stowage desk",
      status: "timeout",
      title: "Stowage desk timed out",
      detail: "The plan folder did not answer within 800ms. Retry only this worker.",
    });
  }
  events.push({
    id: "stow",
    wave: failOnce ? "retry" : "work",
    agent: "Stowage desk",
    status: failOnce ? "retry-ok" : "ok",
    title: "No plan on TCLU9088122",
    detail: "Folder for TCLU9088122 has the IMDG declaration and no segregation plan.",
  });
  return {
    caseId: "hazmat",
    title: "Leave TCLU9088122 on the crane",
    recommendation: "Do not discharge",
    failedAgent: "Stowage desk",
    checks: [
      { label: "Segregation rule loaded", pass: true, detail: "Two empty bays, plan required before discharge." },
      { label: "Neighbor class known", pass: true, detail: "Class 8 in bay R10." },
      { label: "Segregation plan on file", pass: false, detail: "Declaration only." },
      { label: "Stowage desk answered", pass: true, detail: failOnce ? "Answered on the retry." : "Answered on the first call." },
    ],
    memo: "Do not discharge TCLU9088122. There is no segregation plan, and Shed B already has a class 8 in R10. Even after a plan arrives, class 3 has to sit in R1–R4 with R5–R8 empty.",
    events: [
      ...events,
      {
        id: "judge",
        wave: "judge",
        agent: "Judge",
        status: "ruled",
        title: "Do not discharge",
        detail: "The missing plan is enough to stop discharge. The timeout delayed the folder, it did not change the SOP or the occupied bay.",
      },
    ],
  };
}

export function runCrew(caseId: CaseId, failOnce: boolean): CrewRun {
  if (caseId === "reefer-hold") return reeferCase(failOnce);
  if (caseId === "demurrage") return demurrageCase(failOnce);
  return hazmatCase(failOnce);
}
