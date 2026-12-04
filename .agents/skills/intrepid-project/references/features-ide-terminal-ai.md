# Intrepid — IDE, terminal, AI assistant

## 5. Built-in coding IDE

- **Editor:** Monaco via `@monaco-editor/react` (or direct Monaco). Multi-cursor, find/replace, command palette, bracket matching.
- **File explorer:** Rust commands `list_directory`, `read_file`, `write_file`, `rename`, `delete`, `create_file`, `create_directory`. Lazy-load directory contents. Use the `notify` crate for watching open folders. Debounce refreshes to 200ms.
- **Workspace model:** a workspace is a folder bound to an IDE session. Persist open files, cursor positions, and layout in SQLite. Multiple workspaces open side by side.
- **Search:** full-text search across the workspace with cancellation. Results grouped by file. Exposed as Monaco markers where appropriate.
- **Git surface (minimal):** branch name, changed files, inline diffs. Read-only. No commits, no pushes. Open a terminal for git operations.
- **LSP (milestone 4+):** one language server per workspace, per language. Spawned as a child process, bridged via JSON-RPC. Do not spawn per-file.
- **Theming:** the Intrepid Monaco theme is generated from CSS variables so the editor tracks light/dark/auto and the accent color automatically. See `design-tokens.md`.
- **Markdown preview:** sandboxed webview. Optional per-session noise on `navigator` and canvas (see `features-brave-utilities.md`, section 10.5).

Path validation: every file command calls `validate_path(path, workspace.root)`. Traversal outside the workspace root is rejected with a user-facing message.

## 6. Integrated terminal

- **Renderer:** `@xterm/xterm` v6+ with WebGL renderer and DOM fallback. Addons: `fit`, `search`, `web-links`, `ligatures`.
- **Backend PTY:** `portable-pty` in Rust. On Windows it uses ConPTY. On Unix it uses pseudoterminals. Spawn shells lazily on first tab focus.
- **Commands:** `spawn_terminal`, `write_terminal`, `resize_terminal`, `kill_terminal`. Output streams to the frontend via Tauri `Channel`. Batch input and output (16ms coalescing) to reduce IPC chatter.
- **Shell selection:** `pwsh` or `cmd` on Windows, `$SHELL` on Unix. Configurable override in settings.
- **Sessions:** each workspace gets one terminal by default. Additional tabs and split panes in milestone 4. Track PTY generation IDs so stale output after a respawn is ignored.
- **Security:** explicit program + argument vector, never a shell string. Minimal environment variables. Capability scoped to terminal commands only.
- **UI:** bottom panel in the IDE. `` Ctrl+` `` toggles. Monospace font from design tokens. Same surface tone as the editor. Scrollback preserved when switching tabs.

## 7. AI assistant

### Provider strategy

1. **Local (default).** Ollama at `http://127.0.0.1:11434`, or any OpenAI-compatible endpoint (llama.cpp, vLLM, LM Studio). No API key. No data leaves the machine.
2. **OpenRouter (optional).** `https://openrouter.ai/api/v1` with a user-supplied key. Curated free models: `qwen/qwen3-coder:free`, `minimax/minimax-m2.5:free`, `meta-llama/llama-3.3-70b-instruct:free`, `openrouter/free` meta-router. Model picker, not a single hard-coded model.
3. **Custom endpoint.** Any OpenAI-compatible base URL and key.

### SDK

Use `openrouter_api` / `openrouter-rs` in Rust, or a thin `reqwest` SSE client. Streaming updates the UI incrementally. Streaming must not block the main thread; use a Tokio task per request.

### Tool registry

Tools map to Intrepid commands and are scoped:

| Tool | Scope |
|---|---|
| `list_apps` / `launch_app` | Library |
| `read_file` / `write_file` | Active workspace only |
| `search_workspace` | Active workspace only |
| `run_terminal_command` | Requires explicit approval; exact command and cwd shown |
| `get_browser_policy_status` | Read-only |
| `open_youtube` | Routes through `HttpsGuard` |
| `search_catalog` | Read-only |
| `vpn_status` | Read-only |
| `list_flows` / `get_flow` | Read-only; the AI cannot save, enable, or run flows |

### Approval model

Every destructive or external action requires explicit confirmation. The prompt shows the exact operation, its target path or command, and offers `Allow once / Allow for this session / Deny`. Silence is never consent.

### Streaming UI

Compact panel docked to the right of the IDE, or opened as a command-palette overlay. Messages stream token-by-token. Tool calls are inline cards with a status label. Hairline-separated blocks, no chat bubbles.

### Storage

Local SQLite. Export as JSON. Session-only mode available (see `features-brave-utilities.md`, section 10.7). No cloud sync, no telemetry.

### Model metadata

Fetch provider model lists on connection. For OpenRouter, cache context length, modality, and tool support. For local providers, query `/api/tags` or equivalent.
