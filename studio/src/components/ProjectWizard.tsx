import { useEffect, useMemo, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { Check, Cpu, FolderOpen, FolderPlus, LoaderCircle, SlidersHorizontal, X } from "lucide-react";
import { bridge } from "../lib/bridge";
import { confirmDiscardUnsaved } from "../lib/documents";
import { fpgaTargetFromBoard } from "../lib/hdl-intelligence";
import { useWorkbench } from "../store/workbench";
import type { BoardProfile, ProjectTemplate } from "../types";

const validIdentifier = /^[A-Za-z_]\w*$/;
type ProjectMode = "template" | "custom";

const projectNameProblem = (name: string): string => {
  const trimmed = name.trim();
  if (!trimmed || [...trimmed].length > 80) return "Enter a project name using 1–80 characters.";
  if (trimmed.startsWith(".") || /[. ]$/.test(trimmed) || /[<>:"/\\|?*\u0000-\u001f]/.test(trimmed)) {
    return 'Avoid leading dots, trailing dots/spaces, and these characters: < > : " / \\ | ? *';
  }
  const stem = trimmed.split(".")[0]?.toUpperCase() ?? "";
  if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])$/.test(stem)) return "That name is reserved by Windows.";
  return "";
};

const defaultProjectLocation = (root: string): string => {
  if (!root || root === "Browser preview") return "projects";
  const separator = root.startsWith("/") ? "/" : "\\";
  return `${root.replace(/[\\/]$/, "")}${separator}projects`;
};

const packagedPath = (path: string | undefined, fallback: string): string => {
  const name = path?.replaceAll("\\", "/").split("/").at(-1);
  return `constraints/${name || fallback}`;
};

// Gowin B and C silicon can share the same ordering part number.
const targetKey = (board: BoardProfile) => `${board.vendor}/${board.family}/${board.device}`;

export function ProjectWizard(): React.JSX.Element | null {
  const { projectWizardOpen, closeProjectWizard, root, setWorkspace, setBuild, setBoard } = useWorkbench();
  const [templates, setTemplates] = useState<ProjectTemplate[]>([]);
  const [boards, setBoards] = useState<BoardProfile[]>([]);
  const [mode, setMode] = useState<ProjectMode>(() => import.meta.env.DEV && new URLSearchParams(window.location.search).get("capture") === "custom-project" ? "custom" : "template");
  const [templateId, setTemplateId] = useState("serial_commands");
  const [boardId, setBoardId] = useState("tang_primer_20k");
  const [targetId, setTargetId] = useState("Gowin/GW2A-18/GW2A-LV18PG256C8/I7");
  const [projectName, setProjectName] = useState("My FPGA Project");
  const [location, setLocation] = useState("");
  const [top, setTop] = useState("top");
  const [clockMhz, setClockMhz] = useState("27");
  const [constraintPath, setConstraintPath] = useState("constraints/primer20k_dock.cst");
  const [timingPath, setTimingPath] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!projectWizardOpen || !root) return;
    let disposed = false;
    setError("");
    void Promise.all([bridge.projectTemplates(root), bridge.boards(root)]).then(([templateItems, boardItems]) => {
      if (disposed) return;
      setTemplates(templateItems);
      setBoards(boardItems);
      if (templateItems[0] && !templateItems.some((item) => item.id === templateId)) setTemplateId(templateItems[0].id);
      if (boardItems[0] && !boardItems.some((item) => targetKey(item) === targetId)) setTargetId(targetKey(boardItems[0]));
    }).catch((reason: unknown) => { if (!disposed) setError(reason instanceof Error ? reason.message : String(reason)); });
    return () => { disposed = true; };
  }, [projectWizardOpen, root]);

  useEffect(() => {
    if (projectWizardOpen && root) setLocation(defaultProjectLocation(root));
  }, [projectWizardOpen, root]);

  const selectedTemplate = useMemo(() => templates.find((item) => item.id === templateId), [templates, templateId]);
  const targets = useMemo(() => boards.filter((board, index) => boards.findIndex((candidate) => targetKey(candidate) === targetKey(board)) === index), [boards]);
  const compatibleBoards = useMemo(() => {
    if (mode === "custom") return boards.filter((board) => targetKey(board) === targetId);
    const supported = selectedTemplate?.supportedBoards?.length ? selectedTemplate.supportedBoards : ["tang_primer_20k"];
    return boards.filter((board) => supported.includes(board.id) && (!board.id.startsWith("tang_mega_") || board.build?.backend === "oss-cad-suite"));
  }, [boards, mode, selectedTemplate, targetId]);
  const selectedBoard = compatibleBoards.find((board) => board.id === boardId) ?? compatibleBoards[0];
  const unsupportedMegaRevision = Boolean(selectedBoard?.id.startsWith("tang_mega_") && selectedBoard.build?.backend !== "oss-cad-suite");
  const selectedTarget = selectedBoard ? fpgaTargetFromBoard(selectedBoard) : null;
  const nameProblem = projectNameProblem(projectName);
  const nameValid = !nameProblem;
  const customValid = Boolean(selectedBoard && selectedTarget && validIdentifier.test(top) && Number(clockMhz) >= 0.1 && Number(clockMhz) <= 1000 && /^constraints\/(?!.*\.\.)[^/].*\.cst$/i.test(constraintPath) && (!timingPath || /^constraints\/(?!.*\.\.)[^/].*\.sdc$/i.test(timingPath)));

  useEffect(() => {
    if (compatibleBoards[0] && !compatibleBoards.some((board) => board.id === boardId)) setBoardId(compatibleBoards[0].id);
  }, [compatibleBoards, boardId]);

  useEffect(() => {
    if (!selectedBoard || mode !== "custom") return;
    setClockMhz(String((selectedBoard.clocks[0]?.frequencyHz ?? 27_000_000) / 1_000_000));
    setConstraintPath(packagedPath(selectedBoard.constraints[0], `${selectedBoard.id}.cst`));
    setTimingPath(selectedBoard.timingConstraints?.[0] ? packagedPath(selectedBoard.timingConstraints[0], `${selectedBoard.id}.sdc`) : "");
  }, [selectedBoard?.id, mode]);

  const chooseLocation = async () => {
    setError("");
    try {
      const selected = await open({
        directory: true,
        multiple: false,
        defaultPath: location || defaultProjectLocation(root),
        title: "Choose where to create the FPGA project",
      });
      if (typeof selected === "string") setLocation(selected);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  };

  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!nameValid || !selectedBoard || loading || unsupportedMegaRevision || (mode === "template" ? !selectedTemplate : !customValid || !selectedTarget)) return;
    if (!await confirmDiscardUnsaved(useWorkbench.getState().tabs)) return;
    setLoading(true);
    setError("");
    try {
      const snapshot = mode === "template"
        ? await bridge.createProject(root, projectName.trim(), location, templateId, projectName.trim(), selectedBoard.id)
        : await bridge.createCustomProject(root, projectName.trim(), location, {
          displayName: projectName.trim(),
          boardId: selectedBoard.id,
          target: selectedTarget!,
          top,
          clockSignal: selectedBoard.clocks[0]?.name ?? "clk",
          clockMhz: Number(clockMhz),
          constraintPath,
          timingConstraintPath: timingPath || undefined,
          toolchain: selectedBoard.build?.backend ?? "oss-cad-suite",
          programmer: selectedBoard.programmer.board,
          sourceRoots: ["rtl"],
          testRoots: ["sim"],
        });
      setWorkspace(snapshot.root, snapshot.project, snapshot.projectPath, snapshot.tree, snapshot.recentProjects);
      const [summary, board] = await Promise.all([
        bridge.buildSummary(snapshot.root, snapshot.projectPath),
        bridge.activeBoard(snapshot.root, snapshot.projectPath),
      ]);
      setBuild(summary);
      setBoard(board);
      closeProjectWizard();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setLoading(false);
    }
  };

  if (!projectWizardOpen) return null;
  return <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !loading) closeProjectWizard(); }}>
    <section className="project-wizard" role="dialog" aria-modal="true" aria-labelledby="wizard-title">
      <header><div><h1 id="wizard-title">New FPGA project</h1></div><button className="icon-button" onClick={closeProjectWizard} disabled={loading} aria-label="Close project wizard"><X size={17}/></button></header>
      <form onSubmit={(event) => void create(event)}>
        <div className="wizard-mode" role="tablist" aria-label="Project mode"><button type="button" role="tab" aria-selected={mode === "template"} className={mode === "template" ? "selected" : ""} onClick={() => setMode("template")}><FolderPlus size={14}/> Template project</button><button type="button" role="tab" aria-selected={mode === "custom"} className={mode === "custom" ? "selected" : ""} onClick={() => setMode("custom")}><SlidersHorizontal size={14}/> Custom project</button></div>
        <div className="wizard-layout">
          <section className="wizard-pane template-pane">
            <div className="wizard-pane-title"><strong>{mode === "template" ? "Choose a starter" : "FPGA target"}</strong></div>
            <div className="template-grid">{mode === "template" ? templates.map((template) => <button type="button" className={`template-card ${template.id === templateId ? "selected" : ""}`} key={template.id} onClick={() => setTemplateId(template.id)}><span className="template-check">{template.id === templateId && <Check size={11}/>}</span><span className="template-category">{template.category}</span><strong>{template.name}</strong><p>{template.description}</p><span className="template-meta">{template.level} · {template.hardwareReady ? "hardware ready" : "simulation first"}</span></button>) : targets.map((board) => {
              const target = fpgaTargetFromBoard(board);
              return <button type="button" className={`template-card target-card ${targetKey(board) === targetId ? "selected" : ""}`} key={targetKey(board)} onClick={() => setTargetId(targetKey(board))}><Cpu size={15}/><span className="template-category">{target.vendor}</span><strong>{target.family}</strong><p>{target.device}</p><span className="template-meta">{target.package} · {target.speedGrade}</span></button>;
            })}{!templates.length && !error && <div className="wizard-loading"><LoaderCircle className="spin" size={18}/> Loading registered project packages...</div>}</div>
          </section>
          <section className="wizard-pane project-options">
            <div className="wizard-pane-title"><strong>Project details</strong></div>
            <label className="field-label">Project name<input className={!nameValid ? "invalid" : ""} value={projectName} maxLength={80} onChange={(event) => setProjectName(event.target.value)} placeholder="My UART Controller"/>{nameProblem && <small className="field-error">{nameProblem}</small>}</label>
            <label className="field-label">Save location<div className="location-picker"><input value={location} readOnly title={location}/><button type="button" className="secondary-button" onClick={() => void chooseLocation()} disabled={loading}><FolderOpen size={14}/> Browse…</button></div></label>
            <label className="field-label board-select">Physical board<select value={selectedBoard?.id ?? ""} onChange={(event) => setBoardId(event.target.value)}>{compatibleBoards.map((board) => <option key={board.id} value={board.id}>{board.name}</option>)}</select></label>
            {unsupportedMegaRevision && <p role="status">Open-source builds are not available for this Mega Rev B target yet. Choose a supported Rev C or 60K board; Rev B project creation is disabled until the open-source device database and packer are verified.</p>}
            {!unsupportedMegaRevision && selectedBoard?.build?.backend === "gowin-eda" && <p>Build requires Gowin EDA and access to its `gw_sh` tool.</p>}
            {mode === "custom" && selectedBoard && selectedTarget ? <div className="custom-project-fields">
              <div className="target-properties"><div><span>FPGA vendor</span><strong>{selectedTarget.vendor}</strong></div><div><span>Device</span><code title={selectedTarget.device}>{selectedTarget.device}</code></div><div><span>Package / speed</span><strong>{selectedTarget.package} · {selectedTarget.speedGrade}</strong></div><div><span>Toolchain</span><strong>{selectedBoard.build?.backend ?? "oss-cad-suite"}</strong></div><div><span>Programmer</span><strong>{selectedBoard.programmer.backend} / {selectedBoard.programmer.board}</strong></div></div>
              <div className="custom-field-grid"><label className="field-label">Top module<input value={top} onChange={(event) => setTop(event.target.value)} className={!validIdentifier.test(top) ? "invalid" : ""}/></label><label className="field-label">Timing target (MHz)<input type="number" min="0.1" max="1000" step="0.1" value={clockMhz} onChange={(event) => setClockMhz(event.target.value)}/></label></div>
              <label className="field-label">Clock signal<input value={selectedBoard.clocks[0]?.name ?? ""} readOnly title="Defined by the selected board"/></label>
              <label className="field-label">Constraint path<input value={constraintPath} onChange={(event) => setConstraintPath(event.target.value)} spellCheck={false}/></label>
              {selectedBoard.timingConstraints?.length ? <label className="field-label">Timing constraint path<input value={timingPath} onChange={(event) => setTimingPath(event.target.value)} spellCheck={false}/></label> : null}
            </div> : <ul className="creation-list"><li><Check size={13}/> RTL and self-checking simulation</li><li><Check size={13}/> Board settings and constraints</li></ul>}
          </section>
        </div>
        {error && <div className="wizard-error">{error}</div>}
        <footer><button type="button" className="secondary-button" onClick={closeProjectWizard} disabled={loading}>Cancel</button><button type="submit" className="primary-button" disabled={!nameValid || !selectedBoard || loading || unsupportedMegaRevision || (mode === "template" ? !selectedTemplate : !customValid)}>{loading ? <LoaderCircle className="spin" size={15}/> : <FolderPlus size={15}/>} {loading ? "Creating..." : "Create project"}</button></footer>
      </form>
    </section>
  </div>;
}
