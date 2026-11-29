# Native AI coding agent

Tang FPGA Studio includes an optional project-scoped AI Assistant. Choose
**Codex** or **Claude** in the provider selector at the top of the panel. The
Codex integration uses the official Codex App Server. It is an agent rather than a chat-only widget: Codex
can inspect the active project, search RTL and constraints, explain diagnostics,
prepare reviewable patches, run approved commands, inspect the results, and
continue within the same conversation.

## Claude with your own API key

Select **Claude** in AI Assistant, connect the active project, and enter an
Anthropic API key from [Claude Console](https://console.anthropic.com/). Studio
checks the key against Anthropic's model catalog, then keeps it in process memory
only. It is cleared on disconnect, sign-out, or app exit and is never committed,
written to a project, or sent to Studio's servers. Your prompts, selected IDE
context, attachments, and files Claude reads are sent directly to Anthropic.
Anthropic bills API usage to the key owner. Claude.ai Free/Pro/Max subscription
sign-in is not offered in this third-party app.

Claude can stream answers, read and search project files, use selected IDE
context and attachments, propose targeted or whole-file edits for diff review,
request native FPGA workflows, run individually approved project commands, and
provide inline suggestions. Both agents accept follow-up corrections while a
turn is running. **Upload** and **Flash** always need explicit user approval
through Studio's native workflow. The project boundary rejects file paths
outside the project, symlinks that escape it, common credential folders, and
edits to generated or binary files.

Claude's command tool launches a named executable directly in the project
folder, without shell interpolation. Studio resolves it on `PATH` and shows
the exact executable path in the approval prompt. Every command requires **Allow once**;
there is no permanent command approval. Commands run with your OS user
permissions and are **not OS-sandboxed**, so review the executable and every
argument before allowing them. Even allowed programs can have side effects.
The command tool disallows shell programs,
Git writes, and direct hardware programming; use Studio's native build,
simulation, and hardware actions for those tasks. Stop cancels the agent's
command or FPGA job. An in-flight network read can take a moment to unwind.

Claude conversation history survives app restarts in Studio's per-user local
app-data `claude-history` folder, scoped by project. The API key is not stored
there; older image bytes are omitted from saved history. Codex continues to own
its separate credential and conversation store.

## Codex prerequisite and sign-in

The desktop application discovers `codex` on `PATH` and the official Codex
binary shipped by current OpenAI VS Code extensions. If neither is available,
install the official CLI and restart Studio:

```powershell
npm install -g @openai/codex
codex --version
```

Open **AI Assistant** from the robot icon or press `Ctrl+Shift+A`, select
**Connect agent**, and then choose one of the supported account methods:

- **Sign in with ChatGPT** opens the official OpenAI browser flow.
- **Device code** shows a short code and opens the official verification page.
- **OpenAI API key** passes the key directly to the local Codex process. Studio
  never saves or logs the key. API use is billed separately from ChatGPT.

Authentication and conversation storage are owned by Codex. Studio stores only
non-sensitive panel preferences and the active thread identifier.

## Coding workflow

1. Open the FPGA project and, optionally, select the relevant RTL.
2. Choose a model and thinking level above the message box, or leave the account
   defaults. Refresh the model list after changing accounts. The provider's
   catalog is not an entitlement guarantee; unavailable models can still be
   rejected when a turn starts.
3. Ask a concrete question such as `Find the synthesis error and propose a fix`.
4. Follow the visible activity stream while the agent searches, reads, or runs a
   tool. Current file/cursor, open files, diagnostics, recent tool output, and Git
   status are supplied as bounded, untrusted IDE context.
5. Review command or file-change cards. File changes show paths and the available
   diff before approval. Choose **Allow once**, **Allow session**, **Always
   allow** for guarded file edits, **Reject**, or **Cancel agent**. Generic
   shell commands can only be approved once per request.
6. Click a response reference such as `rtl/top.sv:42` to open that location in
   the existing editor. Press **Stop** at any time to interrupt the turn.

Conversations are scoped to the active project. Changing projects disconnects
the old provider session so project context cannot leak into the new workspace.

## Images and file attachments

Use the paperclip beside the message box to choose images or text/source files.
You can also paste an image or file from the clipboard into the message box.
Review the thumbnails and filenames, remove unwanted items with **X**, then send.
Selection and paste read the chosen files locally; content is sent to the
selected AI provider only when you send the message.

- PNG, JPEG, GIF and WebP: up to 2 MB per image.
- UTF-8 text/source files (including RTL, constraints, logs and Markdown): up to
  128 KB per file. The selected file's saved contents are sent; save editor changes
  first if you want to attach the updated version.
- Up to six attachments and 8 MB of encoded attachment content per message.
- PDFs, archives, executables, other binary files and sensitive filenames such as
  `.env`, credential files and private keys are rejected with an explanation.

A failed send preserves the draft attachments. **Retry** includes the original
attachments. Switching projects clears unsent attachments and ignores late file
reads from the old project. Wait for the current reply to finish before attaching
files; text follow-ups remain available during a running turn.

Images use the selected provider's image input rather than a filename in a text prompt. Text files
are labelled as user-selected, untrusted content. Neither grants additional tool
access or changes the existing approval policy. Image understanding depends on
the selected model and account. Sent content may be retained in Codex history;
Codex image previews are restored when history provides an inline image, without
fetching remote image URLs or reading historical local paths automatically.

## Integration coverage

Studio uses the official App Server, but its UI is maintained separately from
the VS Code extension. Current coverage:

| Capability | Studio support |
| --- | --- |
| Model and thinking selection | Provider model catalog and supported effort levels |
| Project context | Active file/selection, cursor, open files, diagnostics and bounded output |
| Tools and approvals | Command/file approval cards, questions, Stop and running-turn steering |
| Edits | Native diffs, review and editor synchronization |
| Responses | Tables, lists, headings, code, emphasis and clickable file references |
| Attachments | Explicitly selected images and UTF-8 text/source files |
| PDF, audio and arbitrary binary attachments | Not supported |
| Skill picker, connector browser and complete extension UI parity | Not implemented |

## Security model

- The native host canonicalizes the active project and gives Codex one
  workspace-write sandbox rooted at that project. Tool networking is disabled.
- Approval requests are validated again in Rust. Traversal, absolute paths
  outside the project, and symlink escapes are rejected.
- Proposed files are hashed before approval. A patch is rejected if the file
  changed afterward or has unsaved editor content.
- Credential and private-key file changes are blocked. Sensitive open files are
  not added to automatic IDE context, and credential-like protocol data is
  redacted before it reaches UI logs.
- Repository text is marked as untrusted context and never grants permission.
  Destructive commands cannot receive permanent approval.
- SRAM programming and flash remain approval-gated. Flash is persistent and
  should be used only when the user explicitly requests it.

Closing the panel does not discard a conversation. Use **New conversation** to
clear the current panel, **Disconnect local provider** to stop the process, or
**Sign out** to remove the account through Codex.

## Troubleshooting

- **Codex CLI required:** install the official CLI or the official OpenAI VS Code
  extension, then choose **Check again**.
- **Provider stopped:** reconnect from the panel. Pending operations fail instead
  of being reported as successful.
- **Stale file / unsaved changes:** save or discard the editor change, then ask
  the agent to regenerate its patch.
- **Authentication failed:** retry the browser or device flow. Never enter a
  ChatGPT password inside Studio.
- **Build failed:** open Problems or Output, then ask the agent to interpret the
  exact diagnostics. Normal Build/Lint/Simulate controls continue to work while
  the AI panel is closed or idle.

The integration follows OpenAI's documented [Codex App Server](https://developers.openai.com/codex/app-server/)
and [authentication](https://developers.openai.com/codex/auth/) interfaces.
