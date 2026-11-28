import { Check, Cpu, LoaderCircle, Plug, Terminal, TriangleAlert } from "lucide-react";

export type StartupStep = "workspace" | "plugins" | "toolchain";
export type StartupStatus = "pending" | "running" | "done" | "warning" | "skipped";

export interface StartupState {
  steps: Record<StartupStep, StartupStatus>;
  warning: string | null;
  canContinue: boolean;
}

const checks: { id: StartupStep; label: string; icon: typeof Cpu }[] = [
  { id: "workspace", label: "Workspace", icon: Cpu },
  { id: "plugins", label: "Plugins", icon: Plug },
  { id: "toolchain", label: "Build tools", icon: Terminal },
];

export function StartupSplash({ state, onContinue }: { state: StartupState; onContinue: () => void }): React.JSX.Element {
  return <main className="startup-splash" role="status" aria-live="polite">
    <div className="startup-card">
      <div className="startup-symbol" aria-hidden="true"><Cpu size={32} strokeWidth={1.5}/></div>
      <div className="startup-heading"><h1>Tang FPGA Studio</h1><p>Built for Everyone</p></div>
      <div className="startup-checks" aria-label="Startup checks">{checks.map(({ id, label, icon: Icon }) => {
        const status = state.steps[id];
        return <div className={`startup-check ${status}`} key={id}>
          <Icon size={15} aria-hidden="true"/><span>{label}</span>
          {status === "done" ? <Check size={15} aria-label="Ready"/> : status === "warning" ? <TriangleAlert size={15} aria-label="Needs attention"/> : status === "running" ? <LoaderCircle size={15} className="spin" aria-label="Checking"/> : status === "skipped" ? <span className="startup-skipped" aria-label="Desktop only">—</span> : <span className="startup-pending" aria-label="Waiting"/>}
        </div>;
      })}</div>
      {state.warning ? <p className="startup-warning" role="alert">{state.warning}</p> : <p className="startup-caption">{state.steps.toolchain === "skipped" ? "Build tools are checked in the desktop app." : "Checking this installation before opening your project."}</p>}
      {state.canContinue && <button className="primary-button" onClick={onContinue}>Open Studio</button>}
    </div>
  </main>;
}
