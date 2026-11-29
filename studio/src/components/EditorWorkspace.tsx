import { useEffect, useRef, useState } from "react";
import Editor, { type BeforeMount, type Monaco, type OnMount } from "@monaco-editor/react";
import { CircleX, Code2, GitCompareArrows, X } from "lucide-react";
import { inlineSuggestionsEnabled, setInlineSuggestions, InlineSuggestionService } from "../ai/inline-completion";
import { bridge } from "../lib/bridge";
import { confirmDiscardUnsaved } from "../lib/documents";
import {
  completionCandidates,
  definitionFor,
  emptyHdlIndex,
  hdlKeywords,
  moduleAtPosition,
  referencesFor,
  symbolsFromBuffer,
  type CompletionCandidate,
} from "../lib/hdl-intelligence";
import { fileName, languageForPath } from "../lib/language";
import "../lib/monaco-loader";
import { openWorkspaceLocation } from "../lib/navigation";
import { useWorkbench } from "../store/workbench";
import type { HdlIndex, ProjectNode } from "../types";

type MonacoModel = import("monaco-editor").editor.ITextModel;
type MonacoPosition = import("monaco-editor").Position;
type MonacoEditor = import("monaco-editor").editor.IStandaloneCodeEditor;

let liveIndex: HdlIndex = emptyHdlIndex();
let liveRoot = "";
let monacoApi: Monaco | null = null;
let languageServicesConfigured = false;
let inlineStatus: (message: string) => void = () => undefined;
const inlineService = new InlineSuggestionService(async (prefix, suffix) => {
  const state = useWorkbench.getState();
  if (!state.activePath) return "";
  inlineStatus("Requesting suggestion…");
  try {
    await bridge.aiConnect(state.root, state.projectPath);
    const account = await bridge.aiAccount();
    if (!account.account && account.requiresOpenaiAuth !== false) throw new Error(`Connect ${bridge.aiSelectedProvider() === "claude" ? "Claude" : "Codex"} in the assistant to use AI suggestions.`);
    const text = await bridge.aiInlineCompletion(state.projectPath, state.activePath, prefix, suffix);
    inlineStatus(text ? "Tab to accept · Esc to dismiss" : "No suggestion");
    return text;
  } catch (error) { inlineStatus(String(error)); return ""; }
});

function firstSourceFile(nodes: ProjectNode[]): string | undefined {
  for (const node of nodes) {
    if (node.kind === "file" && /\.(?:sv|v|svh|vh)$/i.test(node.name)) return node.path;
    const nested = node.children ? firstSourceFile(node.children) : undefined;
    if (nested) return nested;
  }
  return undefined;
}

function candidateKind(monaco: Monaco, candidate: CompletionCandidate): number {
  if (candidate.kind === "keyword") return monaco.languages.CompletionItemKind.Keyword;
  if (candidate.kind === "module") return monaco.languages.CompletionItemKind.Module;
  if (candidate.kind === "port") return monaco.languages.CompletionItemKind.Interface;
  if (candidate.kind === "parameter") return monaco.languages.CompletionItemKind.Constant;
  if (candidate.kind === "file") return monaco.languages.CompletionItemKind.File;
  if (candidate.kind === "snippet") return monaco.languages.CompletionItemKind.Snippet;
  return monaco.languages.CompletionItemKind.Variable;
}

function applyHdlMarkers(): void {
  if (!monacoApi) return;
  for (const model of monacoApi.editor.getModels()) {
    const path = model.uri.path.replace(/^\//, "");
    const markers = liveIndex.diagnostics
      .filter((item) => item.file && (path.endsWith(item.file) || item.file.endsWith(path)))
      .map((item) => ({
        severity: item.severity === "error" ? monacoApi!.MarkerSeverity.Error : item.severity === "warning" ? monacoApi!.MarkerSeverity.Warning : monacoApi!.MarkerSeverity.Info,
        message: item.suggestion ? `${item.message}\n${item.suggestion}` : item.message,
        source: item.source,
        code: item.code,
        startLineNumber: item.line ?? 1,
        startColumn: item.column ?? 1,
        endLineNumber: item.line ?? 1,
        endColumn: (item.column ?? 1) + 1,
      }));
    monacoApi.editor.setModelMarkers(model, "fpga-studio", markers);
  }
}

function fileModel(monaco: Monaco, file: string): Promise<MonacoModel | null> {
  const normalized = file.replaceAll("\\", "/").replace(/^\//, "");
  const existing = monaco.editor.getModels().find((model: MonacoModel) => model.uri.path.replace(/^\//, "").endsWith(normalized));
  if (existing) return Promise.resolve(existing);
  if (!liveRoot) return Promise.resolve(null);
  return bridge.readText(liveRoot, normalized).then((content) => {
    const uri = monaco.Uri.parse(`file:///${normalized}`);
    return monaco.editor.getModel(uri) ?? monaco.editor.createModel(content, languageForPath(normalized), uri);
  }).catch(() => null);
}

const configureMonaco: BeforeMount = (monaco) => {
  monacoApi = monaco;
  for (const id of ["verilog", "systemverilog"]) {
    if (!monaco.languages.getLanguages().some((language: { id: string }) => language.id === id)) monaco.languages.register({ id });
    monaco.languages.setMonarchTokensProvider(id, {
      keywords: [...hdlKeywords],
      tokenizer: {
        root: [[/\/\/.*$/, "comment"], [/\/\*/, "comment", "@comment"], [/[a-zA-Z_$][\w$]*/, { cases: { "@keywords": "keyword", "@default": "identifier" } }], [/\d+'[bdho][0-9a-fA-F_xzXZ]+/, "number"], [/\d+/, "number"], [/".*?"/, "string"], [/[{}()[\]]/, "@brackets"], [/[;,.]/, "delimiter"]],
        comment: [[/[^/*]+/, "comment"], [/\*\//, "comment", "@pop"], [/[/*]/, "comment"]],
      },
    });
    monaco.languages.setLanguageConfiguration(id, {
      comments: { lineComment: "//", blockComment: ["/*", "*/"] },
      brackets: [["{", "}"], ["[", "]"], ["(", ")"]],
      autoClosingPairs: [{ open: "(", close: ")" }, { open: "[", close: "]" }, { open: "{", close: "}" }, { open: "\"", close: "\"" }],
      surroundingPairs: [{ open: "(", close: ")" }, { open: "[", close: "]" }, { open: "{", close: "}" }, { open: "\"", close: "\"" }],
      indentationRules: {
        increaseIndentPattern: /^((?!\/\/).)*(\bbegin\b|\bcase[xz]?\b|\bgenerate\b|\bmodule\b).*$/,
        decreaseIndentPattern: /^\s*(end|endcase|endgenerate|endmodule)\b/,
      },
      folding: { markers: { start: /^\s*\/\/\s*#?region\b/, end: /^\s*\/\/\s*#?endregion\b/ } },
    });
  }
  if (languageServicesConfigured) return;
  languageServicesConfigured = true;
  for (const id of ["verilog", "systemverilog"]) {
    monaco.languages.registerInlineCompletionsProvider(id, {
      async provideInlineCompletions(model: MonacoModel, position: MonacoPosition, _context: import("monaco-editor").languages.InlineCompletionContext, token: import("monaco-editor").CancellationToken) {
        const state = useWorkbench.getState();
        const project = `${state.root}/${state.projectPath}`;
        const version = model.getVersionId();
        const active = state.activePath;
        const current = () => !token.isCancellationRequested && !model.isDisposed() && model.getVersionId() === version
          && useWorkbench.getState().activePath === active && `${useWorkbench.getState().root}/${useWorkbench.getState().projectPath}` === project && inlineSuggestionsEnabled();
        if (!current()) return { items: [] };
        await new Promise((resolve) => window.setTimeout(resolve, 900));
        if (!current()) return { items: [] };
        const insertText = await inlineService.suggest(model.getValue(), model.getOffsetAt(position), current);
        return { items: insertText ? [{ insertText, range: new monaco.Range(position.lineNumber, position.column, position.lineNumber, position.column) }] : [] };
      },
      disposeInlineCompletions() { /* Monaco owns the ghost text lifecycle. */ },
    });
    monaco.languages.registerCompletionItemProvider(id, {
      triggerCharacters: [".", "`", "\""],
      provideCompletionItems(model: MonacoModel, position: MonacoPosition) {
        const word = model.getWordUntilPosition(position);
        const range = new monaco.Range(position.lineNumber, word.startColumn, position.lineNumber, word.endColumn);
        const file = model.uri.path.replace(/^\//, "");
        const currentSymbols = symbolsFromBuffer(model.getValue(), file);
        const index = { ...liveIndex, symbols: [...liveIndex.symbols.filter((symbol) => !file.endsWith(symbol.file)), ...currentSymbols] };
        const candidates = completionCandidates(index, model.getValue(), model.getOffsetAt(position));
        return { suggestions: candidates.map((candidate) => ({
          label: candidate.label,
          kind: candidateKind(monaco, candidate),
          insertText: candidate.insertText,
          detail: candidate.detail,
          documentation: candidate.kind === "file" ? "Project-local HDL resource" : undefined,
          insertTextRules: candidate.snippet ? monaco.languages.CompletionItemInsertTextRule.InsertAsSnippet : undefined,
          range,
        })) };
      },
    });
    monaco.languages.registerHoverProvider(id, {
      provideHover(model: MonacoModel, position: MonacoPosition) {
        const word = model.getWordAtPosition(position)?.word;
        if (!word) return null;
        const file = model.uri.path.replace(/^\//, "");
        const symbol = symbolsFromBuffer(model.getValue(), file).find((item) => item.name === word)
          ?? definitionFor(liveIndex, word, file);
        if (!symbol) return null;
        return {
          range: new monaco.Range(position.lineNumber, position.column, position.lineNumber, position.column + word.length),
          contents: [{ value: `**${symbol.kind}** \`${symbol.name}\`` }, { value: `${symbol.detail}  \n${symbol.file}:${symbol.line}` }],
        };
      },
    });
    monaco.languages.registerDefinitionProvider(id, {
      async provideDefinition(model: MonacoModel, position: MonacoPosition) {
        const word = model.getWordAtPosition(position)?.word;
        const symbol = word ? definitionFor(liveIndex, word, model.uri.path.replace(/^\//, "")) : undefined;
        if (!symbol) return null;
        const target = await fileModel(monaco, symbol.file);
        return target ? { uri: target.uri, range: new monaco.Range(symbol.line, symbol.column, symbol.line, symbol.column + symbol.name.length) } : null;
      },
    });
    monaco.languages.registerReferenceProvider(id, {
      async provideReferences(model: MonacoModel, position: MonacoPosition) {
        const word = model.getWordAtPosition(position)?.word;
        if (!word) return [];
        const locations = await Promise.all(referencesFor(liveIndex, word).map(async (reference) => {
          const target = await fileModel(monaco, reference.file);
          return target ? { uri: target.uri, range: new monaco.Range(reference.line, reference.column, reference.line, reference.column + word.length) } : null;
        }));
        return locations.filter((location): location is NonNullable<typeof location> => Boolean(location));
      },
    });
    monaco.languages.registerSignatureHelpProvider(id, {
      signatureHelpTriggerCharacters: ["(", ",", "."],
      provideSignatureHelp(model: MonacoModel, position: MonacoPosition) {
        const prefix = model.getValue().slice(0, model.getOffsetAt(position));
        const module = moduleAtPosition(prefix, liveIndex.modules);
        if (!module) return null;
        const label = `${module.name} (${module.portDetails.map((port) => `${port.direction} ${port.dataType} ${port.name}`).join(", ")})`;
        return {
          value: {
            signatures: [{ label, documentation: `Interface declared at ${module.file}:${module.line}`, parameters: module.portDetails.map((port) => ({ label: port.name, documentation: `${port.direction} ${port.dataType}` })) }],
            activeSignature: 0,
            activeParameter: 0,
          },
          dispose: () => undefined,
        };
      },
    });
    monaco.languages.registerDocumentSymbolProvider(id, {
      provideDocumentSymbols(model: MonacoModel) {
        return symbolsFromBuffer(model.getValue(), model.uri.path.replace(/^\//, "")).map((symbol) => {
          const range = new monaco.Range(symbol.line, symbol.column, symbol.line, symbol.column + symbol.name.length);
          return { name: symbol.name, detail: symbol.kind, kind: symbol.kind === "module" ? monaco.languages.SymbolKind.Module : monaco.languages.SymbolKind.Variable, tags: [], range, selectionRange: range };
        });
      },
    });
  }
};

export function EditorWorkspace(): React.JSX.Element {
  const {
    root, projectPath, tree, tabs, activePath, theme, fileChanges, openChangeReview, updateFile, closeFile, openFile, setDiagnostics,
    setHdlIndex, navigation, clearNavigation, navigateTo, appendOutput, setEditorSelection, setEditorCursor,
  } = useWorkbench();
  const [inlineEnabled, setInlineEnabled] = useState(inlineSuggestionsEnabled);
  const [suggestionStatus, setSuggestionStatus] = useState("");
  useEffect(() => { inlineStatus = setSuggestionStatus; return () => { inlineStatus = () => undefined; }; }, []);
  const [index, setIndex] = useState<HdlIndex>(liveIndex);
  const editorRef = useRef<MonacoEditor | null>(null);
  const [editorReady, setEditorReady] = useState(false);
  const highlights = useRef<import("monaco-editor").editor.IEditorDecorationsCollection | null>(null);
  const active = tabs.find((tab) => tab.path === activePath);
  const activeChange = fileChanges.find((change) => change.path === activePath);
  const savedRevision = tabs.map((tab) => `${tab.path}:${tab.savedContent}`).join("\u0000");
  const firstSource = firstSourceFile(tree);

  useEffect(() => {
    const frame=requestAnimationFrame(()=>{
      const editor=editorRef.current;
      if(!editor||!monacoApi||!active)return;
      highlights.current?.clear();
      if(!activeChange)return;
      const count=editor.getModel()?.getLineCount() ?? 1;
      highlights.current=editor.createDecorationsCollection(activeChange.hunks.map((hunk)=>({range:new monacoApi.Range(Math.min(count,hunk.newStart),1,Math.min(count,Math.max(hunk.newStart,hunk.newStart+hunk.newLines-1)),1),options:{isWholeLine:true,className:hunk.newLines===0?undefined:hunk.oldLines===0?"ai-updated-line":"disk-modified-line",linesDecorationsClassName:hunk.newLines===0?"disk-deleted-gutter":hunk.oldLines===0?"ai-updated-gutter":"disk-modified-gutter",hoverMessage:{value:"Unreviewed file change · Use Review changes for before/after"}}})));
    });
    return()=>cancelAnimationFrame(frame);
  },[active?.path,activeChange,active?.content]);
  useEffect(()=>()=>highlights.current?.clear(),[]);

  const openFirstSource = async () => {
    if (!firstSource) return;
    try {
      await openWorkspaceLocation(firstSource);
    } catch (error) {
      appendOutput({ jobId: "editor", phase: "open", stream: "stderr", message: error instanceof Error ? error.message : String(error), timestamp: new Date().toISOString() });
    }
  };

  useEffect(() => {
    let disposed = false;
    liveRoot = root;
    setHdlIndex(null, "indexing");
    const timer = window.setTimeout(() => {
      void bridge.hdlIndex(root, projectPath).then((value) => {
        if (disposed) return;
        liveIndex = value;
        setIndex(value);
        setHdlIndex(value, "ready");
        const existing = useWorkbench.getState().diagnostics.filter((item) => item.source !== "hdl-intelligence");
        setDiagnostics([...existing, ...value.diagnostics]);
        applyHdlMarkers();
      }).catch(() => { if (!disposed) setHdlIndex(null, "degraded"); });
    }, 180);
    return () => { disposed = true; window.clearTimeout(timer); };
  }, [root, projectPath, savedRevision, setDiagnostics, setHdlIndex]);

  useEffect(() => {
    if (!navigation || navigation.path !== activePath || !editorRef.current) return;
    const position = { lineNumber: Math.max(1, navigation.line), column: Math.max(1, navigation.column) };
    editorRef.current.setPosition(position);
    editorRef.current.revealPositionInCenter(position);
    editorRef.current.focus();
    clearNavigation();
  }, [navigation, activePath, clearNavigation, editorReady]);

  const openSymbol = async (editor: MonacoEditor) => {
    const position = editor.getPosition();
    const model = editor.getModel();
    const word = position && model ? model.getWordAtPosition(position)?.word : undefined;
    const local = model && word ? symbolsFromBuffer(model.getValue(), activePath ?? "").find((symbol) => symbol.name === word) : undefined;
    const symbol = local ?? (word ? definitionFor(liveIndex, word, activePath ?? undefined) : undefined);
    if (!symbol) return;
    const path = symbol.file.replaceAll("\\", "/");
    const content = path === activePath && model ? model.getValue() : await bridge.readText(root, path);
    openFile({ path, name: fileName(path), language: languageForPath(path), content, savedContent: content });
    navigateTo(path, symbol.line, symbol.column);
  };

  const mounted: OnMount = (editor, monaco) => {
    monacoApi = monaco;
    editorRef.current = editor;
    editor.addAction({
      id: "fpga.inline-suggestion", label: "Request AI inline suggestion", keybindings: [monaco.KeyMod.Alt | monaco.KeyCode.Backslash],
      run: () => { if (inlineSuggestionsEnabled()) void editor.getAction("editor.action.inlineSuggest.trigger")?.run(); },
    });
    editor.onMouseDown((event)=>{
      if(event.target.type!==monaco.editor.MouseTargetType.GUTTER_LINE_DECORATIONS||!event.target.position)return;
      const state=useWorkbench.getState(),line=event.target.position.lineNumber;
      const change=state.fileChanges.find((file)=>file.path===state.activePath);
      if(change?.hunks.some((hunk)=>line>=hunk.newStart&&line<=Math.max(hunk.newStart,hunk.newStart+hunk.newLines-1))) state.openChangeReview(state.activePath ?? undefined);
    });
    editor.addCommand(monaco.KeyCode.F12, () => void openSymbol(editor));
    editor.onDidChangeCursorSelection(({ selection }) => {
      setEditorSelection((editor.getModel()?.getValueInRange(selection) ?? "").slice(0, 12_000));
      setEditorCursor(selection.positionLineNumber, selection.positionColumn);
    });
    applyHdlMarkers();
    // Navigation may arrive before the asynchronously loaded editor mounts.
    setEditorReady(true);
  };

  return (
    <section className="editor-workspace">
      <div className="editor-tabs" role="tablist">
        {tabs.map((tab) => <button role="tab" aria-selected={tab.path === activePath} className={tab.path === activePath ? "active" : ""} key={tab.path} onClick={() => openFile(tab)}><Code2 size={14}/><span>{tab.name}</span>{tab.content !== tab.savedContent && <span className="dirty-dot" title="Unsaved"/>}<X size={13} onClick={async (event) => { event.stopPropagation(); if (await confirmDiscardUnsaved([tab])) closeFile(tab.path); }}/></button>)}
      </div>
      {active ? <>
        {active.previewReason && <div className="external-file-notice preview-notice" role="status"><span>{active.previewReason}</span></div>}
        {(active.externalContent !== undefined || active.externalMissing) && <div className="external-file-notice" role="alert"><span>{active.externalMissing ? "This file was removed outside Studio. Your editor buffer is preserved." : "This file changed on disk. Your unsaved edits are preserved."}</span>{active.externalContent !== undefined && <><button onClick={() => useWorkbench.getState().reloadFile(active.path,active.externalContent!)}>Load disk version</button><button onClick={() => useWorkbench.getState().keepLocalFile(active.path)}>Keep my edits</button></>}</div>}
        <div className="breadcrumbs"><button className="inline-toggle" aria-pressed={inlineEnabled} title="Use your connected Codex account for HDL ghost text. Sends nearby code only when enabled. Tab accepts, Esc dismisses, Alt+\\ requests a suggestion." onClick={() => { const next = !inlineEnabled; setInlineEnabled(next); setInlineSuggestions(next); setSuggestionStatus(next ? "Tab accepts · Esc dismisses" : ""); }}>AI suggestions {inlineEnabled ? "on" : "off"}</button>{inlineEnabled && <button className="inline-toggle" title="Request ghost text (Alt+Backslash)" onClick={() => { editorRef.current?.focus(); void editorRef.current?.getAction("editor.action.inlineSuggest.trigger")?.run(); }}>Suggest</button>}{inlineEnabled && suggestionStatus && <span className="inline-status" title={suggestionStatus}>{suggestionStatus}</span>}<span>{active.path.replaceAll("/", "  ›  ")}</span>{active.externallyUpdated && <span className="external-update-label" title="Clean editor buffers follow changes from the assistant and other tools">Updated from disk</span>}{activeChange && <button className="inline-toggle review-file-button" onClick={()=>openChangeReview(active.path)}><GitCompareArrows size={13}/> Review changes</button>}<span className="breadcrumb-symbol" title={`${index.symbols.length} symbols · F12 definition · Shift+F12 references`}>◇ {index.top}</span></div>
        <div className="editor-area">
          <Editor beforeMount={configureMonaco} onMount={mounted} path={active.path} language={active.language} value={active.content} theme={theme === "light" ? "light" : "vs-dark"} onChange={(value) => { if (!active.previewReason) updateFile(active.path, value ?? ""); }} options={{ readOnly: Boolean(active.previewReason), inlineSuggest: { enabled: inlineEnabled && !active.previewReason, suppressSuggestions: true }, fontFamily: "'JetBrains Mono', 'Cascadia Code', Consolas, monospace", fontSize: 13, lineHeight: 21, minimap: { enabled: true, scale: 1 }, smoothScrolling: true, cursorSmoothCaretAnimation: "on", renderWhitespace: "selection", bracketPairColorization: { enabled: true }, guides: { bracketPairs: true, indentation: true }, padding: { top: 12 }, automaticLayout: true, formatOnPaste: true, scrollBeyondLastLine: false, wordWrap: "off", snippetSuggestions: "top", tabCompletion: "on", quickSuggestionsDelay: 100, quickSuggestions: { other: true, comments: false, strings: false }, suggestOnTriggerCharacters: true, folding: true, multiCursorModifier: "alt" }}/>
        </div>
      </> : <div className="empty-editor"><CircleX size={30}/><h2>No source file open</h2><p>Select a file from Explorer or create a module.</p><button className="secondary-button" disabled={!firstSource} onClick={() => void openFirstSource()}><GitCompareArrows size={15}/> Open first HDL source</button></div>}
    </section>
  );
}
