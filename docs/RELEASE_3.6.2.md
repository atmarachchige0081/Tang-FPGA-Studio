# Tang FPGA Studio 3.6.2 — project-creation and AI-agent hotfix

## Custom projects

The 3.6.1 custom-project wizard could reject a matching board and FPGA target
with “The FPGA target does not match the selected registered board package.”
The frontend and backend split Gowin package and speed-grade text differently
for devices such as Tang Nano 20K's `GW2AR-LV18QN88C8/I7` and Tang Primer
20K's `GW2A-LV18PG256C8/I7`. This was a Studio defect, not a user setup error.

The backend now checks the selected vendor, family, and device against the
registered board, then writes the board's canonical target details to the
new project. Derived package/speed fields from older clients cannot block a
valid board or corrupt the saved manifest. Parsing is aligned in the UI and
backend, with regressions for Nano, Primer, and Console board packages and an
actual Nano 20K custom-project creation test. The physical board's pin and
programmer configuration still comes from its registered package.

## Coding agents

Choose **Codex** or **Claude** in AI Assistant. Both can read and search the
active project, propose edits for review, request native FPGA jobs, offer inline
suggestions, and receive follow-up corrections during a running turn. Claude
adds a model selector, persistent project-scoped conversation history, and
individually approved commands for project verification. See
[AI Assistant setup and safety](https://github.com/atmarachchige0081/Tang-FPGA-Studio/blob/v3.6.2/docs/AI_ASSISTANT.md).

Claude requires each user's own Anthropic API key; Studio does not include a
shared key or copy the developer's credentials. The key stays in process
memory. Commands are **not OS-sandboxed** and must be reviewed before approval.
Live Claude API behavior depends on the user's own key and model access; the
release checks do not claim a live paid-provider acceptance test.

## Installation and verification

Windows beginners should use the matching
[guided one-file installer](https://github.com/atmarachchige0081/Tang-FPGA-Studio-Installer/releases/tag/v3.6.2)
once that separate release finishes. The Windows package attached to the
[Studio release](https://github.com/atmarachchige0081/Tang-FPGA-Studio/releases/tag/v3.6.2)
is app-only and does not download the FPGA toolchain. Existing projects and
toolchain installations remain in place when upgrading.

Release verification covers frontend and native tests, production builds,
Windows installed-package smoke testing, and Linux package validation. These
checks do not substitute for testing every board and USB-driver combination.
