import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { GhostButton, Panel, PrimaryButton, Shell } from "@/components/shell";
import { CASES, runCrew, type CaseId, type CrewRun, type TraceEvent } from "@/lib/harbor/crew";
import { writeRadioMemo } from "@/lib/harbor/grok";

export const Route = createFileRoute("/crew")({ component: CrewPage });

function CrewPage() {
  const [caseId, setCaseId] = useState<CaseId>("reefer-hold");
  const [failOnce, setFailOnce] = useState(true);
  const [run, setRun] = useState<CrewRun | null>(null);
  const [shown, setShown] = useState(0);
  const [radio, setRadio] = useState<string | null>(null);
  const [radioError, setRadioError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setShown(run.events.length);
      return;
    }
    setShown(1);
    let n = 1;
    const timer = window.setInterval(() => {
      n += 1;
      setShown(n);
      if (n >= run.events.length) window.clearInterval(timer);
    }, 650);
    return () => window.clearInterval(timer);
  }, [run]);

  function start() {
    setRadio(null);
    setRadioError(null);
    setRun(runCrew(caseId, failOnce));
  }

  async function memo() {
    if (!run) return;
    setPending(true);
    setRadio(null);
    setRadioError(null);
    const result = await writeRadioMemo({
      data: {
        recommendation: run.recommendation,
        memo: run.memo,
        checks: run.checks.map((check) => `${check.pass ? "pass" : "fail"} — ${check.label}: ${check.detail}`).join("\n"),
      },
    });
    setPending(false);
    if (!result.ok) setRadioError(result.error);
    else setRadio(result.text);
  }

  const visible = run?.events.slice(0, shown) ?? [];
  const done = run !== null && shown >= run.events.length;

  return (
    <Shell>
      <p className="text-xs text-muted">Crew · orchestrator, workers, judge</p>
      <h1 className="mt-2 text-4xl">One desk times out. The ruling still happens.</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        The planner splits the exception. Workers read the tariff, the yard, and a folder that can fail.
        A timeout retries that worker only. The judge checks the evidence after the retry, not instead of it.
        The day count is code, not a guess from a model.
      </p>

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {CASES.map((item) => (
          <button key={item.id} type="button" onClick={() => setCaseId(item.id)} className="text-left">
            <Panel className={item.id === caseId ? "border-accent" : ""}>
              <p className="font-mono text-xs text-muted">{item.box}</p>
              <h2 className="mt-1 text-xl">{item.title}</h2>
              <p className="mt-2 text-sm text-muted">{item.summary}</p>
            </Panel>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <PrimaryButton onClick={start}>Run the crew</PrimaryButton>
        <GhostButton onClick={() => setFailOnce((v) => !v)}>
          {failOnce ? "Timeout once: on" : "Timeout once: off"}
        </GhostButton>
      </div>

      {run && (
        <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="space-y-3">
            {visible.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </div>
          <Panel>
            <p className="text-xs text-muted">Judge</p>
            <h2 className="mt-1 text-2xl">{done ? run.recommendation : "Waiting on the workers"}</h2>
            <ul className="mt-4 space-y-2">
              {done && run.checks.map((check) => (
                <li key={check.label} className="text-sm">
                  <span className={check.pass ? "text-ok" : "text-bad"}>{check.pass ? "Pass" : "Fail"}</span>
                  <span className="text-fg"> · {check.label}</span>
                  <span className="block text-muted">{check.detail}</span>
                </li>
              ))}
            </ul>
            {done && <p className="mt-4 text-sm leading-relaxed text-muted">{run.memo}</p>}
            {done && (
              <div className="mt-4">
                <PrimaryButton onClick={memo} disabled={pending}>
                  {pending ? "Writing…" : "Write the radio call"}
                </PrimaryButton>
              </div>
            )}
            {radio && <p className="mt-4 text-sm leading-relaxed">{radio}</p>}
            {radioError && <p className="mt-4 text-sm text-bad">{radioError}</p>}
          </Panel>
        </div>
      )}
    </Shell>
  );
}

function EventCard({ event }: { event: TraceEvent }) {
  const tone =
    event.status === "timeout" ? "text-warn" : event.status === "retry-ok" ? "text-ok" : "text-muted";
  return (
    <Panel>
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs text-faint">{event.wave} · {event.agent}</p>
        <p className={`font-mono text-xs ${tone}`}>{event.status}</p>
      </div>
      <h2 className="mt-1 text-xl">{event.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted">{event.detail}</p>
    </Panel>
  );
}
