import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { GhostButton, Panel, PrimaryButton, Shell } from "@/components/shell";
import { chooseBrowserAction } from "@/lib/harbor/grok";
import {
  GOALS,
  applyAction,
  initialPortal,
  observation,
  pageFor,
  parseAction,
  scriptedPlan,
  type GoalId,
  type PortalState,
} from "@/lib/harbor/portal";

export const Route = createFileRoute("/portal")({ component: PortalPage });

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function PortalPage() {
  const [goalId, setGoalId] = useState<GoalId>("reefer-row");
  const [state, setState] = useState<PortalState>(initialPortal());
  const [busy, setBusy] = useState(false);
  const [modelNote, setModelNote] = useState<string | null>(null);
  const stop = useRef(false);

  const goal = GOALS.find((item) => item.id === goalId) ?? GOALS[0];
  const page = pageFor(state);

  async function play(actions: { run: (current: PortalState) => Promise<PortalState | null> }[]) {
    stop.current = false;
    setBusy(true);
    setModelNote(null);
    let current = initialPortal();
    setState(current);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    for (const step of actions) {
      if (stop.current) break;
      const next = await step.run(current);
      if (!next) break;
      current = next;
      setState(current);
      if (current.answer) break;
      if (!reduced) await sleep(420);
    }
    setBusy(false);
  }

  function runReliable() {
    const plan = scriptedPlan(goalId);
    void play(plan.map((action) => ({ run: async (current: PortalState) => applyAction(current, action) })));
  }

  function runModel() {
    void play(
      Array.from({ length: 8 }, () => ({
        run: async (current: PortalState) => {
          const history = current.trace.map((step) => `${step.ok ? "ok" : "no"} ${step.action}: ${step.result}`).join("\n");
          const result = await chooseBrowserAction({
            data: { goal: goal.prompt, observation: observation(current), history },
          });
          if (!result.ok) {
            setModelNote(result.error);
            return null;
          }
          const action = parseAction(result.text);
          if (!action) {
            setModelNote("The model did not return an action. Stopped.");
            return null;
          }
          return applyAction(current, action);
        },
      })),
    );
  }

  return (
    <Shell>
      <p className="text-xs text-muted">Portal · browser agent</p>
      <h1 className="mt-2 text-4xl">Give it a goal. It may only use the page it is on.</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        This is a small website, not the public internet. Links are the only way to move.
        The carrier folder returns 503 the first time. Finish is refused when a number in the answer was never read.
      </p>

      <div className="mt-6 grid gap-3 md:grid-cols-3">
        {GOALS.map((item) => (
          <button key={item.id} type="button" onClick={() => setGoalId(item.id)} className="text-left" disabled={busy}>
            <Panel className={item.id === goalId ? "border-accent" : ""}>
              <h2 className="text-xl">{item.title}</h2>
              <p className="mt-2 text-sm text-muted">{item.prompt}</p>
            </Panel>
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <PrimaryButton onClick={runReliable} disabled={busy}>Run reliable policy</PrimaryButton>
        <GhostButton onClick={runModel} disabled={busy}>Let Grok drive</GhostButton>
        <GhostButton
          onClick={() => {
            stop.current = true;
            setBusy(false);
          }}
          disabled={!busy}
        >
          Stop
        </GhostButton>
      </div>
      {modelNote && <p className="mt-3 text-sm text-bad">{modelNote}</p>}

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Panel className="overflow-hidden p-0">
          <div className="flex items-center gap-2 border-b border-line px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-line" />
            <p className="truncate font-mono text-xs text-muted">https://portal.oakbay.test{state.path}</p>
          </div>
          <div className="space-y-3 px-4 py-4">
            {page.blocks.map((block, index) => {
              if (block.kind === "h") return <h2 key={index} className="text-2xl">{block.text}</h2>;
              if (block.kind === "p") return <p key={index} className="text-sm leading-relaxed text-muted">{block.text}</p>;
              if (block.kind === "error") return <p key={index} className="text-sm text-bad">{block.text}</p>;
              if (block.kind === "link") {
                return (
                  <p key={index} className="text-sm text-fg underline decoration-line underline-offset-4">{block.label}</p>
                );
              }
              if (block.kind === "form") {
                return (
                  <p key={index} className="font-mono text-xs text-muted">
                    {block.label}: {state.draft || "____"} → {block.button}
                  </p>
                );
              }
              return (
                <div key={index} className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr>
                        {block.headers.map((header) => (
                          <th key={header} className="border-b border-line py-2 pr-3 font-medium text-faint">{header}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {block.rows.map((row) => (
                        <tr key={row.join("|")}>
                          {row.map((cell) => (
                            <td key={cell} className="border-b border-line py-2 pr-3 text-fg">{cell}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              );
            })}
          </div>
        </Panel>

        <div className="space-y-3">
          <Panel>
            <p className="text-xs text-muted">Trace</p>
            {state.trace.length === 0 && <p className="mt-2 text-sm text-faint">No steps yet.</p>}
            <ol className="mt-2 space-y-2">
              {state.trace.map((step, index) => (
                <li key={`${step.action}-${index}`} className="text-sm">
                  <span className={step.ok ? "text-ok" : "text-warn"}>{step.ok ? "ok" : "no"}</span>
                  <span className="text-fg"> · {step.action}</span>
                  <span className="block text-muted">{step.result}</span>
                </li>
              ))}
            </ol>
          </Panel>
          {state.answer && (
            <Panel>
              <p className="text-xs text-muted">Accepted answer</p>
              <p className="mt-2 text-sm leading-relaxed">{state.answer}</p>
            </Panel>
          )}
        </div>
      </div>
    </Shell>
  );
}
