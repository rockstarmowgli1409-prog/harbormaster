import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { Shell, Panel } from "@/components/shell";
import { comparisonReports } from "@/lib/harbor/retrieve";

export const Route = createFileRoute("/")({ component: Brief });

function pct(n: number): string {
  return `${Math.round(n * 100)}%`;
}

function Brief() {
  const reports = useMemo(() => comparisonReports(), []);
  const raw = reports[0];
  const tuned = reports[3];
  const bullets = [
    `Built a retrieval bench over a freight tariff: contextual chunking and a feature reranker lifted Hit@1 from ${pct(raw.hitAt1)} to ${pct(tuned.hitAt1)} on a 12-question gold set, and listed every miss.`,
    `Shipped an orchestrator–workers–judge crew for terminal exceptions. One desk can time out; the graph retries that worker only, and the judge still rules from the evidence.`,
    `Drove a browser agent through a sandboxed terminal portal, including a 503 on the carrier folder. Finish is rejected unless every number in the answer was read off a page.`,
  ];

  return (
    <Shell>
      <p className="text-xs tracking-wide text-muted uppercase">Portfolio · three systems, one desk</p>
      <h1 className="mt-3 max-w-3xl font-display text-4xl leading-tight text-fg md:text-5xl">
        The projects that get an AI interview, running on a boring freight problem.
      </h1>
      <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted">
        Harbormaster is a working sample, not a claim that anyone here runs a terminal.
        Hiring managers already see chatbot wrappers. This desk shows retrieval you can measure,
        a crew that survives a failed worker, and a browser agent that cannot bluff a number it did not read.
      </p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <Link to="/retrieval" className="block">
          <Panel className="h-full transition-colors duration-150 hover:bg-raised">
            <p className="text-xs text-muted">01 · Retrieval</p>
            <h2 className="mt-2 text-2xl">Right chunk, then the answer</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              TF–IDF vectors, BM25, synonym expansion, and a reranker. Hit@1 moves from {pct(raw.hitAt1)} on the raw body to {pct(tuned.hitAt1)} once the section title is part of the chunk.
            </p>
          </Panel>
        </Link>
        <Link to="/crew" className="block">
          <Panel className="h-full transition-colors duration-150 hover:bg-raised">
            <p className="text-xs text-muted">02 · Crew</p>
            <h2 className="mt-2 text-2xl">Plan, work, retry, judge</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Three exceptions. Workers run in parallel. Switch on a timeout and watch one desk fail, retry, and still land in front of the judge.
            </p>
          </Panel>
        </Link>
        <Link to="/portal" className="block">
          <Panel className="h-full transition-colors duration-150 hover:bg-raised">
            <p className="text-xs text-muted">03 · Portal</p>
            <h2 className="mt-2 text-2xl">A browser with a goal</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              The agent only sees the page in front of it. The carrier folder 503s once. A finish with a made-up rate is thrown out.
            </p>
          </Panel>
        </Link>
      </div>

      <Panel className="mt-4">
        <h2 className="text-2xl">Resume lines, from this desk</h2>
        <p className="mt-2 text-sm text-muted">
          The percentages are computed from the gold set in the app, not typed in by hand.
        </p>
        <ul className="mt-4 space-y-3">
          {bullets.map((bullet) => (
            <li key={bullet} className="border-t border-line pt-3 text-sm leading-relaxed text-fg">
              {bullet}
            </li>
          ))}
        </ul>
      </Panel>

      <p className="mt-6 max-w-2xl text-sm leading-relaxed text-faint">
        Ranking and the crew’s arithmetic run in the browser, so a walkthrough does not depend on a model.
        Grok writes the cited answer, the radio memo, and — if you ask — each click in the portal.
        The desk date is frozen at 1 Dec 2026 so the day counts stay checkable.{" "}
        <a
          href="https://github.com/rockstarmowgli1409-prog/harbormaster"
          className="underline decoration-line underline-offset-2"
        >
          Source
        </a>
        .
      </p>
    </Shell>
  );
}
