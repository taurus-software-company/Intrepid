# Intrepid — Intrepid Flows (local automation engine)

A local-first, event-driven automation engine. Flows are plain files, versionable in git, inspectable by the AI assistant, and executable only with explicit user approval. No cloud, no telemetry, no hidden daemons.

## 11.1 Core concepts

- **Flow:** a named automation with one trigger and an ordered action list.
- **Trigger types:**
  - `hotkey` — a global keyboard shortcut.
  - `schedule` — cron-style or interval-based.
  - `app_event` — an app is launched, closed, or focused.
  - `file_event` — a file in a watched workspace is created, changed, or deleted.
  - `command` — the user runs a named command from the command bar.
  - `ai_event` — the assistant emits a structured event.
  - `webhook` — a local-only HTTP endpoint on `127.0.0.1` with a per-flow token.
- **Action types:**
  - `launch_app` — launch a library app by id.
  - `run_terminal` — send a command to a specific terminal session. Requires `requires_approval: true` unless in the allow-list.
  - `write_file` / `append_file` — inside a registered workspace only.
  - `open_url` — through `HttpsGuard` and the browser policy.
  - `notify` — native OS notification.
  - `ai_prompt` — call the assistant with a restricted tool scope.
  - `catalog_install` — produce the catalog's terminal command, still awaiting the user's Enter.
  - `delay` — wait N ms, capped.
  - `set_variable` — store a value in the flow context.
- **Variable interpolation:** `{{trigger.app_name}}`, `{{trigger.file_path}}`, `{{steps.0.output}}`. Resolved by the Rust engine and passed as structured arguments — never as shell strings.
- **File format:** TOML or YAML in `~/.config/intrepid/flows/<name>.flow`. Fields: `name`, `description`, `enabled`, `trigger`, `actions`.

## 11.2 Execution model and security

- **No hidden execution.** Each flow runs in a Tokio task with a bounded concurrency limit (default: one flow per trigger type). Every process spawn or file write emits an `AutomationEvent` to the UI before execution.
- **Approval gates:**
  - `run_terminal` and `write_file` require either an allow-list entry (exact command or path prefix) or a per-run approval prompt.
  - `ai_prompt` actions cannot call write or spawn tools unless the flow manifest lists them and the user has approved the flow once. The assistant's normal tool approval still applies on top.
  - `webhook` triggers bind to `127.0.0.1` only, require a per-flow bearer token in the OS credential vault, and are off by default.
- **Sandboxing:** actions run through the same Rust command layer as the manual UI. No direct `std::process::Command` escape hatch. Paths validated against registered workspaces.
- **Dry-run mode:** every flow can be dry-run from the editor. Actions are validated and logged, not executed. Default for new flows.
- **Kill switch:** global "Pause all flows" toggle in the tray and in Settings. Per-flow disable. Auto-disable after three consecutive errors, with a notification carrying the exact error.
- **Audit log:** every trigger and action result goes to the command-history table with `source = "flow"`, flow name, and step index.

## 11.3 Flow editor UI

- **List view:** dense table (name, trigger, enabled, last run status, last run time in monospace). Status uses `--success` / `--danger` dots, not badges.
- **Editor view:** two panes.
  - **Left:** Monaco editing the TOML with schema validation and diagnostics.
  - **Right:** read-only timeline of steps generated from the Monaco content on save. Each step shows type, one-line summary, and an approval badge if confirmation is required. No drag-and-drop canvas.
- **Test panel:** "Run dry" button that validates and shows the resolved context, exact commands, and target paths, without executing.
- **Empty state:** "No flows yet. Create one from a template or write a flow file in `~/.config/intrepid/flows`." Templates are read-only until saved.
- **Command bar:** `flow new`, `flow run <name>`, `flow edit <name>`, `flow pause`, `flow resume`.

Frontend folder: `src/features/flows/` with `FlowList`, `FlowEditor`, `FlowTimeline`, `FlowTestPanel`, `FlowTemplates`, `FlowStatusChip`.

## 11.4 Integration

- **Library:** `launch_app` references app ids. Link policy applies to `open_url`.
- **IDE:** `file_event` reuses the `notify` watcher. `write_file` scoped to registered workspaces.
- **Terminal:** `run_terminal` targets a named session, pre-fills the command on approval, matching the catalog's terminal hand-off pattern.
- **AI:** `ai_event` triggers react to assistant events. `ai_prompt` uses a restricted tool scope. The assistant can read flows via `list_flows` / `get_flow` and propose a new flow in chat, but cannot save, enable, or run it.
- **Catalog:** `catalog_install` produces the same command as the manual catalog.
- **Browser policy:** `open_url` passes through `HttpsGuard` and the active mode.
- **Command history:** every flow run is logged alongside manual commands.

## 11.5 Templates

Templates live in `assets/flow-templates/` (in the skill directory). Copy one into `~/.config/intrepid/flows/` and edit. New flows start disabled and in dry-run mode. Do not paste templates into this reference file.

## Rust module

`src-tauri/src/flows/`:

- `model.rs` — `Flow`, `Trigger`, `Action`, `FlowContext`. serde and `tauri-specta` derives.
- `engine.rs` — scheduler, trigger dispatcher, action executor.
- `triggers/` — `hotkey.rs`, `schedule.rs`, `app_event.rs`, `file_event.rs`, `command.rs`, `ai_event.rs`, `webhook.rs`.
- `actions/` — `launch.rs`, `terminal.rs`, `fs.rs`, `url.rs`, `notify.rs`, `ai.rs`, `catalog.rs`, `delay.rs`, `variable.rs`.
- `store.rs` — load/save/watch flow files.
- `commands.rs` — `list_flows`, `get_flow`, `save_flow`, `delete_flow`, `run_flow`, `dry_run_flow`, `pause_all_flows`, `resume_all_flows`, `get_flow_log`.
