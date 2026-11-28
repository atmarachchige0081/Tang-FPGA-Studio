import { confirmAction } from "../lib/documents";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Braces, CaseSensitive, CheckCircle2, ChevronDown, ChevronRight, CirclePlus, FileCode2, FilePlus2, Files, Folder, FolderOpen, FolderPlus, GitBranch, MoreHorizontal, PackageCheck, RefreshCw, ReplaceAll, Search, Sparkles, X } from "lucide-react";
import { bridge } from "../lib/bridge";
import { searchableSymbols } from "../lib/hdl-intelligence";
import { fileName, languageForPath } from "../lib/language";
import { openWorkspaceLocation } from "../lib/navigation";
import { useWorkbench } from "../store/workbench";
import type { GitStatus, HdlPattern, PluginInfo, ProjectNode } from "../types";

function TreeNode({ node, depth = 0 }: { node: ProjectNode; depth?: number }): React.JSX.Element {
  const [expanded, setExpanded] = useState(depth < 1);
  const { root, openFile, appendOutput, fileChanges } = useWorkbench();
  const change = fileChanges.find((item) => item.path === node.path);
  const activate = async () => {
    if (node.kind === "directory") return setExpanded((value) => !value);
    try {
      const { content, readOnlyReason } = await bridge.previewText(root, node.path);
      openFile({ path: node.path, name: fileName(node.path), language: readOnlyReason ? "plaintext" : languageForPath(node.path), content, savedContent: content, previewReason: readOnlyReason ?? undefined });
    } catch (error) {
      appendOutput({ jobId: "editor", phase: "open", stream: "stderr", message: error instanceof Error ? error.message : String(error), timestamp: new Date().toISOString() });
    }
  };
  return <div><button className="tree-row" style={{ paddingLeft: `${8 + depth * 14}px` }} onClick={() => void activate()} title={node.path}>
    {node.kind === "directory" ? (expanded ? <ChevronDown size={13}/> : <ChevronRight size={13}/>) : <span className="tree-indent"/>}
    {node.kind === "directory" ? (expanded ? <FolderOpen size={15} className="folder-icon"/> : <Folder size={15} className="folder-icon"/>) : <FileCode2 size={14} className={node.name.endsWith(".sv") ? "hdl-icon" : "file-icon"}/>}<span>{node.name}</span>{change && <b className={`tree-change change-kind ${change.kind}`} title={`${change.kind} · Review file changes`}>{change.kind === "added" ? "A" : "M"}</b>}
  </button>{expanded && node.children?.map((child) => <TreeNode node={child} depth={depth + 1} key={child.path}/>)}</div>;
}

function Explorer(): React.JSX.Element {
  const { root, project, projectPath, tree, hdlIndex, intelligenceStatus, openFile, refreshProjectTree, setActivity, appendOutput } = useWorkbench();
  const [outlineOpen, setOutlineOpen] = useState(true);
  const [createKind, setCreateKind] = useState<"file" | "folder" | null>(null);
  const [entryPath, setEntryPath] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [showGenerated, setShowGenerated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const refresh = useCallback(async () => {
    if (!root || busy) return;
    setBusy(true); setError("");
    try {
      const snapshot = await bridge.openProject(root, projectPath);
      refreshProjectTree(snapshot.tree);
      appendOutput({ jobId: "explorer", phase: "refresh", stream: "system", message: `Refreshed ${snapshot.project}.`, timestamp: new Date().toISOString() });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason);
      setError(message);
      appendOutput({ jobId: "explorer", phase: "refresh", stream: "stderr", message, timestamp: new Date().toISOString() });
    } finally { setBusy(false); }
  }, [appendOutput, busy, projectPath, refreshProjectTree, root]);
  const beginCreate = (kind: "file" | "folder") => { setCreateKind(kind); setEntryPath(""); setError(""); setMenuOpen(false); };
  const createEntry = async (event: React.FormEvent) => {
    event.preventDefault();
    const requested = entryPath.trim();
    if (!requested || !createKind || busy) return;
    setBusy(true); setError("");
    try {
      const created = await bridge.createProjectEntry(root, projectPath, requested, createKind === "folder");
      const snapshot = await bridge.openProject(root, projectPath);
      refreshProjectTree(snapshot.tree);
      if (createKind === "file") {
        const { content, readOnlyReason } = await bridge.previewText(root, created);
        openFile({ path: created, name: fileName(created), language: readOnlyReason ? "plaintext" : languageForPath(created), content, savedContent: content, previewReason: readOnlyReason ?? undefined });
      }
      appendOutput({ jobId: "explorer", phase: "create", stream: "system", message: `Created ${createKind} ${requested}.`, timestamp: new Date().toISOString() });
      setCreateKind(null); setEntryPath("");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason);
      setError(message);
      appendOutput({ jobId: "explorer", phase: "create", stream: "stderr", message, timestamp: new Date().toISOString() });
    } finally { setBusy(false); }
  };
  const generated = tree.some((node) => node.kind === "directory" && node.name.toLowerCase() === "build");
  const visibleTree = showGenerated ? tree : tree.filter((node) => node.kind !== "directory" || node.name.toLowerCase() !== "build");
  return <><div className="sidebar-heading"><span>EXPLORER</span><div><button title="New file" aria-label="New file" onClick={() => beginCreate("file")}><CirclePlus size={14}/></button><button title="Refresh Explorer" aria-label="Refresh Explorer" onClick={() => void refresh()} disabled={busy}><RefreshCw className={busy ? "spin" : ""} size={14}/></button><button title="More Explorer actions" aria-label="More Explorer actions" onClick={() => setMenuOpen((value) => !value)}><MoreHorizontal size={14}/></button></div></div>{menuOpen && <div className="explorer-actions"><button onClick={() => beginCreate("file")}><FilePlus2 size={13}/> New file</button><button onClick={() => beginCreate("folder")}><FolderPlus size={13}/> New folder</button><button onClick={() => setActivity("search")}><Search size={13}/> Find in project</button><button onClick={() => setShowGenerated((value) => !value)}><Files size={13}/> {showGenerated ? "Hide" : "Show"} generated files</button></div>}{createKind && <form className="explorer-create" onSubmit={(event) => void createEntry(event)}><div><span>{createKind === "file" ? <FilePlus2 size={13}/> : <FolderPlus size={13}/>} New {createKind}</span><button type="button" aria-label="Cancel new entry" onClick={() => setCreateKind(null)}><X size={12}/></button></div><input autoFocus aria-label={`New ${createKind} path`} value={entryPath} onChange={(event) => setEntryPath(event.target.value)} placeholder={createKind === "file" ? "rtl/new_module.sv" : "rtl/components"}/><small>Path is relative to the active project.</small><button className="primary-button" disabled={!entryPath.trim() || busy}>Create</button></form>}{error && <div className="sidebar-message error compact"><AlertCircle size={14}/><span>{error}</span></div>}<div className="project-heading"><ChevronDown size={13}/><strong>{project.toUpperCase()}</strong></div><div className="tree-scroll">{visibleTree.map((node) => <TreeNode node={node} key={node.path}/>)}{generated && <button className="generated-files-toggle" onClick={() => setShowGenerated((value) => !value)}>{showGenerated ? "Hide generated files" : "Show generated files"}</button>}</div><button className="outline-section" onClick={() => setOutlineOpen((value) => !value)}>{outlineOpen ? <ChevronDown size={13}/> : <ChevronRight size={13}/>}<strong>HDL OUTLINE</strong><span>{hdlIndex?.symbols.length ?? 0} symbols</span></button>{outlineOpen && <div className="outline-tree">{hdlIndex?.modules.map((module) => <div key={`${module.file}:${module.name}`}><button onClick={() => void openWorkspaceLocation(module.file, module.line, 1)}><Braces size={12}/><strong>{module.name}</strong>{module.name === hdlIndex.top && <small>TOP</small>}</button>{hdlIndex.instances.filter((instance) => instance.parentModule === module.name).map((instance) => <button className="outline-instance" key={`${instance.file}:${instance.line}:${instance.instanceName}`} onClick={() => void openWorkspaceLocation(instance.file, instance.line, 1)}><span>└</span><code>{instance.instanceName}</code><small>{instance.moduleName}</small></button>)}</div>)}{intelligenceStatus === "indexing" && <div className="outline-state"><RefreshCw className="spin" size={12}/> Indexing project…</div>}{intelligenceStatus === "degraded" && <div className="outline-state warning"><AlertCircle size={12}/> Syntax highlighting remains available.</div>}</div>}<div className="outline-section"><ChevronRight size={13}/><strong>DEPENDENCIES</strong><span>{hdlIndex?.instances.length ?? 0} instances</span></div></>;
}

type SearchMode = "text" | "files" | "symbols";

function flattenFiles(nodes: ProjectNode[]): ProjectNode[] {
  return nodes.flatMap((node) => node.kind === "file" ? [node] : flattenFiles(node.children ?? []));
}

function WorkspaceSearch(): React.JSX.Element {
  const { root, projectPath, tree, hdlIndex, setHdlIndex, appendOutput } = useWorkbench();
  const [mode, setMode] = useState<SearchMode>("text");
  const [query, setQuery] = useState("");
  const [replacement, setReplacement] = useState("");
  const [replaceVisible, setReplaceVisible] = useState(false);
  const [textResults, setTextResults] = useState<Array<{ file: string; line: number; column: number; preview: string }>>([]);
  const [loading, setLoading] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const [searchRevision, setSearchRevision] = useState(0);
  const scopeRevision = useRef(0);
  useEffect(() => () => { scopeRevision.current += 1; }, [root, projectPath]);
  const [error, setError] = useState("");
  const files = useMemo(() => flattenFiles(tree), [tree]);

  useEffect(() => {
    const reveal = (event: Event) => {
      const requested = (event as CustomEvent<{ mode?: SearchMode }>).detail?.mode;
      if (requested) setMode(requested);
      setQuery("");
    };
    window.addEventListener("fpga-studio:workspace-search", reveal);
    return () => window.removeEventListener("fpga-studio:workspace-search", reveal);
  }, []);

  useEffect(() => {
    if (hdlIndex || !root) return;
    setHdlIndex(null, "indexing");
    let disposed = false;
    void bridge.hdlIndex(root, projectPath).then((value) => { if (!disposed) setHdlIndex(value, "ready"); }).catch(() => { if (!disposed) setHdlIndex(null, "degraded"); });
    return () => { disposed = true; };
  }, [hdlIndex, root, projectPath, setHdlIndex]);

  useEffect(() => {
    if (mode !== "text" || !query.trim()) {
      setTextResults([]);
      setLoading(false);
      return;
    }
    let disposed = false;
    setLoading(true);
    setTextResults([]);
    setError("");
    const timer = window.setTimeout(() => {
      void bridge.searchProject(root, projectPath, query).then((results) => { if (!disposed) setTextResults(results); }).catch((reason: unknown) => { if (!disposed) setError(reason instanceof Error ? reason.message : String(reason)); }).finally(() => { if (!disposed) setLoading(false); });
    }, 220);
    return () => { disposed = true; window.clearTimeout(timer); };
  }, [mode, query, root, projectPath, searchRevision]);

  const normalized = query.trim().toLowerCase();
  const fileResults = mode === "files" ? files.filter((file) => !normalized || file.path.toLowerCase().includes(normalized)).slice(0, 300) : [];
  const symbolResults = mode === "symbols" && hdlIndex ? searchableSymbols(hdlIndex, query) : [];
  const open = (file: string, line = 1, column = 1) => void openWorkspaceLocation(file, line, column).catch((reason: unknown) => appendOutput({ jobId: "search", phase: "open", stream: "stderr", message: reason instanceof Error ? reason.message : String(reason), timestamp: new Date().toISOString() }));
  const resultCount = mode === "text" ? textResults.length : mode === "files" ? fileResults.length : symbolResults.length;
  const replaceAll = async () => {
    const needle = query.trim();
    if (!needle || loading || replacing || !textResults.length) return;
    const operationRevision = scopeRevision.current;
    const current = () => {
      const state = useWorkbench.getState();
      return scopeRevision.current === operationRevision && state.root === root && state.projectPath === projectPath;
    };
    const matchedFiles = new Set(textResults.map((result) => result.file));
    if (useWorkbench.getState().tabs.some((tab) => matchedFiles.has(tab.path) && tab.content !== tab.savedContent)) {
      setError("Save modified matching files before Replace all, so unsaved editor work is never overwritten.");
      return;
    }
    setReplacing(true); setError("");
    try {
      if (!await confirmAction(`Replace every occurrence of “${needle}” across the active project?`)) return;
      if (!current()) return;
      if (useWorkbench.getState().tabs.some((tab) => matchedFiles.has(tab.path) && tab.content !== tab.savedContent)) {
        setError("Save modified matching files before Replace all, so unsaved editor work is never overwritten.");
        return;
      }
      const summary = await bridge.replaceProject(root, projectPath, needle, replacement);
      for (const path of summary.files) {
        if (!current()) break;
        if (useWorkbench.getState().tabs.some((tab) => tab.path === path)) {
          const content = await bridge.readText(root, path);
          // The user can type while either native operation is awaiting I/O.
          if (current()) useWorkbench.getState().syncFile(path, content, false);
        }
      }
      if (current()) {
        setHdlIndex(null, "idle");
        // Re-run the search effect with the latest query, not this handler's old one.
        setSearchRevision((revision) => revision + 1);
      }
      appendOutput({ jobId: "search", phase: "replace", stream: "system", message: `Replaced ${summary.replacements} match${summary.replacements === 1 ? "" : "es"} in ${summary.filesChanged} file${summary.filesChanged === 1 ? "" : "s"} (${projectPath === "." ? root : projectPath}).`, timestamp: new Date().toISOString() });
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason);
      if (current()) setError(message);
      appendOutput({ jobId: "search", phase: "replace", stream: "stderr", message: `${projectPath === "." ? root : projectPath}: ${message}`, timestamp: new Date().toISOString() });
    } finally { setReplacing(false); }
  };

  return <div className="workspace-search"><div className="sidebar-heading"><span>PROJECT SEARCH</span><strong>{resultCount}</strong></div><div className="search-modes" role="tablist"><button role="tab" aria-selected={mode === "text"} className={mode === "text" ? "active" : ""} onClick={() => setMode("text")}><CaseSensitive size={13}/> Text</button><button role="tab" aria-selected={mode === "files"} className={mode === "files" ? "active" : ""} onClick={() => setMode("files")}><Files size={13}/> Files</button><button role="tab" aria-selected={mode === "symbols"} className={mode === "symbols" ? "active" : ""} onClick={() => setMode("symbols")}><Braces size={13}/> Symbols</button></div><div className="workspace-search-input">{mode === "text" && <button className="replace-toggle" aria-label="Toggle Replace" title="Toggle Replace" onClick={() => setReplaceVisible((value) => !value)}>{replaceVisible ? <ChevronDown size={13}/> : <ChevronRight size={13}/>}</button>}<Search size={14}/><input aria-label="Find in project" autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder={mode === "text" ? "Search project text" : mode === "files" ? "Go to file" : "Go to symbol"}/>{loading && <RefreshCw className="spin" size={13}/>}</div>{mode === "text" && replaceVisible && <div className="search-replace-row"><input aria-label="Replace in project" value={replacement} onChange={(event) => setReplacement(event.target.value)} placeholder="Replace with"/><button title="Replace all matches" aria-label="Replace all matches" disabled={loading || !textResults.length || replacing} onClick={() => void replaceAll()}><ReplaceAll className={replacing ? "spin" : ""} size={14}/></button></div>}{error && <div className="search-state error"><AlertCircle size={14}/>{error}</div>}<div className="search-results">{mode === "text" && textResults.map((result) => <button key={`${result.file}:${result.line}:${result.column}`} onClick={() => open(result.file, result.line, result.column)}><div><strong>{fileName(result.file)}</strong><code>{result.line}:{result.column}</code></div><span>{result.preview}</span><small>{result.file}</small></button>)}{mode === "files" && fileResults.map((file) => <button key={file.path} onClick={() => open(file.path)}><div><FileCode2 size={13}/><strong>{file.name}</strong></div><small>{file.path}</small></button>)}{mode === "symbols" && symbolResults.map((symbol) => <button key={`${symbol.file}:${symbol.line}:${symbol.name}`} onClick={() => open(symbol.file, symbol.line, symbol.column)}><div><Braces size={13}/><strong>{symbol.name}</strong><code>{symbol.kind}</code></div><span>{symbol.detail}</span><small>{symbol.file}:{symbol.line}</small></button>)}{!loading && normalized && !resultCount && <div className="search-state">No {mode} matches in the active project.</div>}{!normalized && <div className="search-state">{mode === "text" ? "Type to search every source file. Generated build files are skipped." : mode === "files" ? "Type a filename, or browse every project file." : "Search modules, ports, signals, parameters, functions, and tasks."}</div>}</div></div>;
}

function Placeholder({ title, text, action, onAction }: { title: string; text: string; action: string; onAction: () => void }): React.JSX.Element {
  return <div className="sidebar-placeholder"><div className="sidebar-heading"><span>{title}</span></div><Sparkles size={28}/><p>{text}</p><button className="secondary-button" onClick={onAction}>{action}</button></div>;
}

function IpLibrary(): React.JSX.Element {
  const { root, tabs, activePath, updateFile, setView, appendOutput } = useWorkbench();
  const [patterns, setPatterns] = useState<HdlPattern[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<HdlPattern | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    if (!root) return;
    setLoading(true); setError(null);
    try { setPatterns(await bridge.hdlPatterns(root)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); }
    finally { setLoading(false); }
  }, [root]);
  useEffect(() => { void load(); }, [load]);
  const active = tabs.find((tab) => tab.path === activePath);
  const matches = patterns.filter((pattern) => `${pattern.title} ${pattern.summary} ${pattern.category} ${pattern.aliases.join(" ")}`.toLowerCase().includes(query.toLowerCase())).slice(0, 72);
  const insert = () => {
    if (!selected || !active) return;
    const separator = active.content.endsWith("\n") ? "\n" : "\n\n";
    updateFile(active.path, `${active.content}${separator}// ${selected.title}\n${selected.code}\n`);
    setView("editor");
    appendOutput({ jobId: "ip-library", phase: "insert", stream: "system", message: `Inserted '${selected.title}' into ${active.path}. Review signal names, then lint and simulate.`, timestamp: new Date().toISOString() });
  };
  if (selected) return <div className="ip-library"><div className="sidebar-heading"><button className="ip-back" onClick={() => setSelected(null)}><ArrowLeft size={14}/> Catalog</button></div><div className="ip-detail"><span className="ip-meta">{selected.category} - {selected.difficulty}</span><h3>{selected.title}</h3><p>{selected.summary}</p><div className="ip-badges"><span>{selected.synthesizable ? "Synthesizable RTL" : "Simulation only"}</span>{selected.aliases.map((alias) => <code key={alias}>{alias}</code>)}</div><pre><code>{selected.code}</code></pre><button className="primary-button" disabled={!active} onClick={insert}><FileCode2 size={14}/> {active ? `Insert into ${active.name}` : "Open an HDL file to insert"}</button><small>Patterns are learning references. Rename signals and add project-specific reset and clock handling before use.</small></div></div>;
  return <div className="ip-library"><div className="sidebar-heading"><span>HDL PATTERN LIBRARY</span><div><strong>{patterns.length}</strong><button title="Reload HDL patterns" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "spin" : ""} size={13}/></button></div></div><label className="ip-search"><Search size={14}/><input aria-label="Search HDL patterns" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="FIFO, CDC, assertion..."/></label>{error ? <div className="sidebar-message error"><AlertCircle size={17}/><span>{error}</span><button className="secondary-button" onClick={() => void load()}>Try again</button></div> : loading && !patterns.length ? <div className="sidebar-message"><RefreshCw className="spin" size={17}/><span>Loading the local pattern catalog...</span></div> : <div className="ip-list">{matches.map((pattern) => <button key={pattern.title} onClick={() => setSelected(pattern)}><span><strong>{pattern.title}</strong><small>{pattern.category} - {pattern.difficulty}</small></span><ChevronRight size={13}/></button>)}</div>}<div className="ip-footer">{matches.length} matches - reviewed local examples</div></div>;
}

function SourceControl(): React.JSX.Element {
  const { root, projectPath, appendOutput } = useWorkbench();
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    if (!root) return;
    setLoading(true); setError("");
    try { setStatus(await bridge.gitStatus(root, projectPath)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); }
    finally { setLoading(false); }
  }, [projectPath, root]);
  useEffect(() => { void load(); }, [load]);
  const openChange = async (path: string) => {
    try {
      await openWorkspaceLocation(path);
    } catch (reason) {
      appendOutput({ jobId: "git", phase: "open", stream: "stderr", message: reason instanceof Error ? reason.message : String(reason), timestamp: new Date().toISOString() });
    }
  };
  return <div className="provider-panel"><div className="sidebar-heading"><span>SOURCE CONTROL</span><button title="Refresh Git status" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "spin" : ""} size={14}/></button></div>{error ? <div className="sidebar-message error"><AlertCircle size={19}/><span>{error}</span></div> : !status ? <div className="sidebar-message"><RefreshCw className="spin" size={18}/><span>Finding Git...</span></div> : !status.available || !status.repository ? <div className="sidebar-message error"><GitBranch size={23}/><strong>{status.available ? "Repository not found" : "Git not found"}</strong><span>{status.message}</span>{status.executable && <code>{status.executable}</code>}</div> : <><div className="provider-summary"><GitBranch size={19}/><div><strong>{status.branch ?? "Detached HEAD"}</strong><span>{status.message}</span></div><span>{status.changes.length}</span></div>{status.upstream && <div className="tracking-row"><span>{status.upstream}</span><span>up {status.ahead} / down {status.behind}</span></div>}<div className="change-list">{status.changes.map((change) => <button key={`${change.indexStatus}${change.worktreeStatus}:${change.path}`} onClick={() => void openChange(change.path)} title={change.path}><code>{change.indexStatus === " " ? change.worktreeStatus : change.indexStatus}</code><span>{change.path}</span></button>)}{!status.changes.length && <div className="sidebar-message compact"><CheckCircle2 size={20}/><span>Working tree clean</span></div>}</div><div className="ip-footer">{status.version} - read-only status</div></>}</div>;
}

function Extensions(): React.JSX.Element {
  const { root } = useWorkbench();
  const [items, setItems] = useState<PluginInfo[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    if (!root) return;
    setLoading(true); setError("");
    try { setItems(await bridge.plugins(root)); }
    catch (reason) { setError(reason instanceof Error ? reason.message : String(reason)); }
    finally { setLoading(false); }
  }, [root]);
  useEffect(() => { void load(); }, [load]);
  return <div className="provider-panel"><div className="sidebar-heading"><span>LOCAL PROVIDERS</span><div><strong>{items.filter((item) => item.valid).length}</strong><button title="Reload plugin manifests" onClick={() => void load()} disabled={loading}><RefreshCw className={loading ? "spin" : ""} size={14}/></button></div></div>{error ? <div className="sidebar-message error"><AlertCircle size={19}/><span>{error}</span></div> : loading && !items.length ? <div className="sidebar-message"><RefreshCw className="spin" size={18}/><span>Validating plugin manifests...</span></div> : <div className="provider-list">{items.map((item) => <article key={item.id} className={item.valid ? "" : "invalid"}><div className="provider-icon">{item.valid ? <PackageCheck size={17}/> : <AlertCircle size={17}/>}</div><div><strong>{item.name}</strong><span>{item.kind} - v{item.version}</span><small>{item.message}</small><div>{item.capabilities.map((capability) => <code key={capability}>{capability}</code>)}</div></div></article>)}{!items.length && <div className="sidebar-message"><Sparkles size={22}/><span>No plugin manifests found in <code>plugins/</code>.</span></div>}</div>}<div className="ip-footer">Declarative only - no arbitrary native code</div></div>;
}

export function Sidebar(): React.JSX.Element {
  const { activity, setView, project, openProjectWizard } = useWorkbench();
  if (!project) return <aside className="sidebar"><div className="sidebar-heading"><span>EXPLORER</span></div><div className="sidebar-start"><FolderOpen size={21}/><strong>No project open</strong><p>Choose a project to see its files here.</p><button onClick={() => window.dispatchEvent(new Event("fpga-studio:open-project"))}>Open project</button><button onClick={openProjectWizard}>New project</button></div></aside>;
  const panels: Record<typeof activity, React.JSX.Element> = {
    explorer: <Explorer/>,
    search: <WorkspaceSearch/>,
    source: <SourceControl/>,
    hardware: <Placeholder title="HARDWARE" text="Programmers, boards, and serial connections are managed here." action="Open hardware manager" onAction={() => setView("hardware")}/>,
    ip: <IpLibrary/>,
    extensions: <Extensions/>,
  };
  return <aside className="sidebar">{panels[activity]}</aside>;
}
