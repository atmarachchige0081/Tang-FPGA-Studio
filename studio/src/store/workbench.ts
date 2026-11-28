import { create } from "zustand";
import type { ProjectFileChange, Activity, BoardProfile, BottomPanel, BuildEvent, BuildSummary, Diagnostic, GitStatus, HdlIndex, OpenFile, ProjectNode, ThemeMode, WorkbenchView } from "../types";

interface NavigationTarget {
  path: string;
  line: number;
  column: number;
  nonce: number;
}

interface WorkbenchState {
  ready: boolean;
  root: string;
  project: string;
  projectPath: string;
  tree: ProjectNode[];
  recentProjects: string[];
  activity: Activity;
  view: WorkbenchView;
  bottomPanel: BottomPanel;
  bottomOpen: boolean;
  sidebarOpen: boolean;
  aiPanelOpen: boolean;
  theme: ThemeMode;
  tabs: OpenFile[];
  activePath: string | null;
  editorSelection: string;
  editorCursor: { line: number; column: number } | null;
  output: BuildEvent[];
  diagnostics: Diagnostic[];
  hdlIndex: HdlIndex | null;
  intelligenceStatus: "idle" | "indexing" | "ready" | "degraded";
  navigation: NavigationTarget | null;
  build: BuildSummary | null;
  runningJob: string | null;
  board: BoardProfile | null;
  git: GitStatus | null;
  projectWizardOpen: boolean;
  fileChanges: ProjectFileChange[];
  fileChangeRevision: number;
  changeTrackingLimited: boolean;
  changeReviewOpen: boolean;
  changeReviewPath: string | null;
  setFileChanges: (changes: ProjectFileChange[], limited: boolean, revision?: number) => void;
  openChangeReview: (path?: string) => void;
  closeChangeReview: () => void;
  setWorkspace: (root: string, project: string, projectPath: string, tree: ProjectNode[], recentProjects?: string[]) => void;
  refreshProjectTree: (tree: ProjectNode[]) => void;
  setActivity: (activity: Activity) => void;
  setView: (view: WorkbenchView) => void;
  setBottomPanel: (panel: BottomPanel) => void;
  toggleBottom: () => void;
  toggleSidebar: () => void;
  toggleAiPanel: () => void;
  setAiPanelOpen: (open: boolean) => void;
  setTheme: (theme: ThemeMode) => void;
  openFile: (file: OpenFile) => void;
  closeFile: (path: string) => void;
  updateFile: (path: string, content: string) => void;
  markSaved: (path: string, persistedContent?: string) => void;
  syncFile: (path: string, content: string | null, missing: boolean) => void;
  keepLocalFile: (path: string) => void;
  reloadFile: (path: string, content: string) => void;
  appendOutput: (event: BuildEvent) => void;
  clearOutput: () => void;
  setDiagnostics: (items: Diagnostic[]) => void;
  setHdlIndex: (index: HdlIndex | null, status?: WorkbenchState["intelligenceStatus"]) => void;
  navigateTo: (path: string, line?: number, column?: number) => void;
  clearNavigation: () => void;
  setEditorSelection: (selection: string) => void;
  setEditorCursor: (line: number, column: number) => void;
  setBuild: (summary: BuildSummary) => void;
  setRunningJob: (jobId: string | null) => void;
  setBoard: (board: BoardProfile) => void;
  setGit: (git: GitStatus) => void;
  openProjectWizard: () => void;
  closeProjectWizard: () => void;
}

export function readStoredTheme(storage?: Pick<Storage, "getItem">): ThemeMode {
  try {
    const value = (storage ?? globalThis.localStorage).getItem("fpga-studio.theme");
    return value === "dark" || value === "light" || value === "system" ? value : "dark";
  } catch {
    return "dark";
  }
}

export function writeStoredTheme(theme: ThemeMode, storage?: Pick<Storage, "setItem">): void {
  try {
    (storage ?? globalThis.localStorage).setItem("fpga-studio.theme", theme);
  } catch {
    // Restricted WebViews may disable persistent storage; the in-memory theme still works.
  }
}

const storedTheme = readStoredTheme();

export const useWorkbench = create<WorkbenchState>((set) => ({
  ready: false,
  root: "",
  project: "",
  projectPath: ".",
  tree: [],
  recentProjects: [],
  activity: "explorer",
  view: "welcome",
  bottomPanel: "output",
  bottomOpen: true,
  sidebarOpen: true,
  aiPanelOpen: false,
  theme: storedTheme,
  tabs: [],
  activePath: null,
  editorSelection: "",
  editorCursor: null,
  output: [],
  diagnostics: [],
  hdlIndex: null,
  intelligenceStatus: "idle",
  navigation: null,
  build: null,
  runningJob: null,
  board: null,
  git: null,
  projectWizardOpen: false,
  fileChanges: [], fileChangeRevision: 0, changeTrackingLimited: false, changeReviewOpen: false, changeReviewPath: null,
  setFileChanges: (fileChanges,changeTrackingLimited,revision) => set((s) => revision !== undefined && revision < s.fileChangeRevision ? s : {fileChanges,changeTrackingLimited,fileChangeRevision:revision ?? s.fileChangeRevision}),
  openChangeReview: (path) => set((s) => ({changeReviewOpen:true,changeReviewPath:path ?? s.fileChanges[0]?.path ?? null})),
  closeChangeReview: () => set({changeReviewOpen:false}),
  setWorkspace: (root, project, projectPath, tree, recentProjects = []) => set({ root, project, projectPath, tree, recentProjects, ready: true, build: null, board: null, git: null, diagnostics: [], fileChanges: [], fileChangeRevision: 0, changeReviewOpen: false, changeReviewPath: null, changeTrackingLimited: false, tabs: [], activePath: null, editorSelection: "", editorCursor: null, view: "welcome", sidebarOpen: Boolean(project), aiPanelOpen: false, hdlIndex: null, intelligenceStatus: "idle", navigation: null }),
  refreshProjectTree: (tree) => set({ tree, hdlIndex: null, intelligenceStatus: "idle" }),
  setActivity: (activity) => set({ activity, sidebarOpen: true }),
  setView: (view) => set((state) => ({ view: state.project ? view : "welcome" })),
  setBottomPanel: (bottomPanel) => set({ bottomPanel, bottomOpen: true }),
  toggleBottom: () => set((state) => ({ bottomOpen: !state.bottomOpen })),
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  toggleAiPanel: () => set((state) => ({ aiPanelOpen: state.project ? !state.aiPanelOpen : false })),
  setAiPanelOpen: (aiPanelOpen) => set((state) => ({ aiPanelOpen: Boolean(state.project) && aiPanelOpen })),
  setTheme: (theme) => {
    writeStoredTheme(theme);
    set({ theme });
  },
  openFile: (file) => set((state) => ({
    tabs: state.tabs.some((tab) => tab.path === file.path) ? state.tabs : [...state.tabs, file],
    activePath: file.path,
    ...(state.activePath !== file.path ? { editorSelection: "", editorCursor: null } : {}),
    view: "editor",
  })),
  closeFile: (path) => set((state) => {
    const index = state.tabs.findIndex((tab) => tab.path === path);
    const tabs = state.tabs.filter((tab) => tab.path !== path);
    const fallback = tabs[Math.max(0, index - 1)]?.path ?? tabs[0]?.path ?? null;
    return { tabs, ...(state.activePath === path ? { editorSelection: "", editorCursor: null } : {}), activePath: state.activePath === path ? fallback : state.activePath, view: tabs.length ? state.view : "welcome" };
  }),
  updateFile: (path, content) => set((state) => ({ tabs: state.tabs.map((tab) => tab.path === path ? { ...tab, content } : tab) })),
  markSaved: (path, persistedContent) => set((state) => ({ tabs: state.tabs.map((tab) => tab.path === path ? { ...tab, savedContent: persistedContent ?? tab.content, externalContent: undefined, externalMissing: false } : tab) })),
  syncFile: (path, content, missing) => set((state) => ({ tabs: state.tabs.map((tab) => {
    if (tab.path !== path) return tab;
    if (missing) return { ...tab, externalMissing: true };
    if (content === null) return tab;
    if (content === tab.savedContent) return tab.externalMissing || tab.externalContent !== undefined ? { ...tab, externalMissing: false, externalContent: undefined } : tab;
    if (tab.content !== tab.savedContent && tab.content !== content) return { ...tab, externalContent: content, externalMissing: false };
    return { ...tab, content, savedContent: content, externalContent: undefined, externalMissing: false, externallyUpdated: Date.now() };
  }) })),
  keepLocalFile: (path) => set((state) => ({ tabs: state.tabs.map((tab) => tab.path === path ? { ...tab, savedContent: tab.externalContent ?? tab.savedContent, externalContent: undefined } : tab) })),
  reloadFile: (path, content) => set((state) => ({ tabs: state.tabs.map((tab) => tab.path === path ? { ...tab, content, savedContent: content, externalContent: undefined, externalMissing: false } : tab) })),
  appendOutput: (event) => set((state) => {
    const previous = state.output.at(-1);
    if (previous && previous.jobId === event.jobId && previous.phase === event.phase && previous.stream === event.stream && previous.message === event.message) return state;
    return { output: [...state.output.slice(-1999), event] };
  }),
  clearOutput: () => set({ output: [] }),
  setDiagnostics: (diagnostics) => set({ diagnostics }),
  setHdlIndex: (hdlIndex, intelligenceStatus = hdlIndex ? "ready" : "degraded") => set({ hdlIndex, intelligenceStatus }),
  navigateTo: (path, line = 1, column = 1) => set({ navigation: { path, line, column, nonce: Date.now() } }),
  clearNavigation: () => set({ navigation: null }),
  setEditorSelection: (editorSelection) => set({ editorSelection: editorSelection.slice(0, 12_000) }),
  setEditorCursor: (line, column) => set({ editorCursor: { line: Math.max(1, line), column: Math.max(1, column) } }),
  setBuild: (build) => set({ build }),
  setRunningJob: (runningJob) => set({ runningJob }),
  setBoard: (board) => set({ board }),
  setGit: (git) => set({ git }),
  openProjectWizard: () => set({ projectWizardOpen: true }),
  closeProjectWizard: () => set({ projectWizardOpen: false }),
}));
