# PROJECT: Intrepid

Build "Intrepid", a desktop application launcher built with **Tauri (v2)**, **Rust backend**, and a **TypeScript + React (Vite) frontend**. Target **Windows** first. Structure the code so Linux and macOS can follow, and so the UI layer and core logic can later be reused for a mobile version (Tauri mobile).

Intrepid is not just a launcher. It is a **local-first command center**: an app library, a browser-policy enforcer, an ad-free YouTube player, a **built-in open-source coding IDE**, an **integrated terminal shell**, an **open-source AI assistant** that can run entirely on the user's machine or route through OpenRouter, a **Productivity Catalog** unifying open-source discovery and AI coding templates, a **Brave-derived utility layer** providing a free WireGuard VPN client, Shields-level ad blocking, and Brave's safety patterns for links, previews, and private sessions, and **Intrepid Flows**, a local event-driven automation engine — all without lock-in, telemetry, or a required account.

---

## Core purpose

1. Organize and launch the user's installed applications.
2. Enforce a "Brave-only" browsing policy by blocking all other web browsers.
3. Provide a standalone YouTube player that runs through Brave and delivers ad-free playback via Brave's own Shields plus a local `adblock-rust` proxy.
4. Offer a built-in coding workspace: editor, file explorer, terminal, and git surface.
5. Provide an AI assistant that works with local models (Ollama / llama.cpp / LM Studio) and OpenRouter-compatible endpoints, with full tool access to the IDE and terminal.
6. Surface a unified Productivity Catalog for open-source alternatives and AI coding templates.
7. Ship a Brave-derived utility layer: free WireGuard VPN client, per-app link routing, HTTPS-only enforcement, fingerprinting noise for previews, Tor-assisted private sessions, and session-only storage.
8. Provide Intrepid Flows: a local-first, event-driven automation engine that reacts to app launches, file changes, schedules, and AI events with approval-gated actions.

---

## Feature requirements

### 1. App library and launcher

- Auto-discover apps: scan Start Menu shortcuts (`.lnk`), registry uninstall entries, and Program Files. Extract name, icon, and target path.
- Custom groups/collections (e.g. "Work", "Games", "Media"), drag apps between groups, pin favorites, and reorder.
- Fuzzy search opened by a global hotkey (default `Alt+Space`, configurable). Results rank by recent and frequent use.
- Manual add (pick an `.exe` or folder), hide, rename, and custom icon.
- Persist locally (SQLite via `rusqlite` or `tauri-plugin-sql`). No cloud, no telemetry.
- Launch fast: cache icons, lazy-load the grid, never block the UI thread.
- Per-app link policy (see Section 10.3): `open in Brave` (default), `open in Brave app-mode`, or `block external links`.

### 2. Brave-only enforcement

Three selectable modes (Settings > Browser Policy):

- **Soft:** Hide other browsers from Intrepid's library and route every link opened from Intrepid to Brave.
- **Guard (default):** A lightweight Rust background watcher detects browser processes (chrome, msedge, firefox, opera, vivaldi, tor, duckduckgo, arc, etc.), closes them, and optionally relaunches the requested URL in Brave. Keep the process list editable and ship a sensible default.
- **Strict (opt-in, requires admin):** Apply system-level restrictions (Image File Execution Options redirect or AppLocker/SRP rules). Clearly warn the user, require explicit confirmation, and implement a one-click full rollback. Always write a restore script before applying anything.
- Detect Brave install path. If Brave is not installed, show a friendly onboarding step instead of failing.
- Offer a "set Brave as default browser" shortcut.
- Intrepid must never leave the user locked out: include a documented emergency-disable method.

### 3. Standalone YouTube player (ad-free via Brave Shields)

- Launch Brave in app mode: `brave.exe --app=https://www.youtube.com` with a dedicated profile via `--user-data-dir` so it is isolated from regular browsing.
- Support "play this URL" from a paste field or the global search bar.
- Track the window so Intrepid can show a "Now playing" mini-state, and reopen/focus the existing window instead of spawning duplicates.
- Make flags configurable (profile path, window size, ad-block shields on/off).
- **Ad-free playback (see Section 10.2):** Brave's built-in Shields are enabled by default in the app-mode profile. A local SOCKS5 proxy backed by `adblock-rust` runs alongside the player and applies EasyList, EasyPrivacy, and a small curated YouTube cosmetic filter set. The UI describes this as "Ad-free playback · Brave Shields + Intrepid filters." Intrepid does not forge YouTube Premium credentials; it filters requests and cosmetic elements the same way Brave does.
- **Private-session option (see Section 10.6):** Launch the player with `--incognito` and optional Tor SOCKS5 routing. The UI carries Brave's own honest caveat that Tor routing is a proxy, not Tor Browser.

### 4. Settings and system

- Launch on startup (optional), minimize to tray, single-instance lock.
- Import/export configuration as JSON.
- Light/dark/auto theme, accent color picker (curated palette).
- **AI provider settings:** local endpoint, OpenRouter key, custom base URL, model picker, and tool-permission defaults.
- **IDE settings:** font, tab size, word wrap, default workspace folder, terminal shell path.
- **Terminal settings:** font, cursor style, scrollback lines.
- **Catalog settings:** source configuration (feed URL, mirror URL), sync interval, per-type install policy.
- **VPN settings:** profile import, active profile, routing mode (system-wide vs. proxy-only), keyring-backed key storage.
- **Player filters:** filter-list management, custom filter lists, per-list toggle, blocked-request counter.
- **Privacy settings:** fingerprinting noise for previews (off by default), Tor proxy path, session-only storage toggle.
- **Flows settings:** flow allow-list (exact commands and path prefixes), pause-all toggle, auto-disable threshold.

### 5. Built-in coding IDE

A lightweight, open-source IDE that lives inside Intrepid and shares the same design language.

- **Editor:** Monaco Editor (`@monaco-editor/react` or direct Monaco) with syntax highlighting, multi-cursor, find/replace, and a command palette.
- **File explorer:** Tree view backed by Rust commands (`list_directory`, `read_file`, `write_file`, `rename`, `delete`, `create_file`, `create_directory`). Lazy-load directory contents; do not walk entire drives. Use the `notify` crate for a file watcher and refresh open folders without blocking the UI.
- **Workspace model:** A "workspace" is a folder bound to an IDE session. Persist open files, cursor positions, and layout in SQLite. Support multiple workspaces side by side, each with its own editor state and terminal shell.
- **Search:** Full-text workspace search with cancellation support. Search file contents and file names, results grouped by file. Expose results as Monaco markers where appropriate.
- **Git surface (minimal):** Show branch, changed files, and diffs. Do not build a full git client; expose status and diff through Rust commands and let the user open a terminal or external Git tool for commits.
- **LSP bridge (optional, milestone 4+):** Start a language server as a Tauri child process (one per workspace for TypeScript, Rust, Python) and bridge diagnostics and completion to Monaco. Use a JSON-RPC bridge; do not spawn one LSP per file.
- **Theming:** Monaco uses the same design tokens as the rest of Intrepid. Define an Intrepid Monaco theme from CSS variables so the editor follows light/dark/auto and the accent color.
- **Markdown preview with fingerprinting noise (see Section 10.5):** External content rendered in the preview can opt into per-session noise on `navigator` properties and canvas output.

**Architecture note:** Rust module `src-tauri/src/ide/` (`files.rs`, `workspace.rs`, `search.rs`, `git.rs`, `lsp.rs`). Frontend feature folder `src/features/ide/`.

### 6. Integrated terminal shell

A real PTY-backed terminal, not a toy shell.

- **Renderer:** `@xterm/xterm` (v6+) with WebGL renderer and DOM fallback. Addons: `fit`, `search`, `web-links`, `ligatures`.
- **Backend PTY:** Use `portable-pty` in Rust. On Windows it uses ConPTY; on Unix it uses pseudoterminals. Spawn shells lazily when the terminal tab is first selected.
- **Tauri commands:** Four PTY commands: `spawn_terminal`, `write_terminal`, `resize_terminal`, `kill_terminal`. Stream output to the frontend via Tauri `Channel` or events. Batch I/O on both sides to avoid IPC chatter.
- **Shell selection:** Default to the user's shell: `pwsh` or `cmd` on Windows, `$SHELL` on Unix. Configurable shell path in settings.
- **Multiple sessions:** Each IDE workspace gets one terminal by default. Additional terminal tabs and split panes in milestone 4. Track PTY generation IDs so stale output after respawn is ignored.
- **Security:** Validate every shell path and argument. Never concatenate user input into a shell string. Spawn the PTY with an explicit program and argument vector. Restrict terminal capability to the minimum Tauri permissions required.
- **UI:** The terminal lives in a bottom panel of the IDE, toggleable with `` Ctrl+` ``. It uses the monospace design token and the same surface tones as the editor. Scrollback is preserved when switching tabs.

**Architecture note:** Rust module `src-tauri/src/terminal/` (`pty_manager.rs`, `commands.rs`, `events.rs`). Frontend feature folder `src/features/terminal/`.

### 7. Open-source AI assistant (OpenRouter + local models)

A built-in AI assistant with **tool calling** over Intrepid itself. Provider-agnostic, open by design, works without an account when a local model is available.

- **Provider strategy — local first:**
  - **Local endpoint (default):** Connect to Ollama at `http://127.0.0.1:11434`, or to any OpenAI-compatible endpoint (llama.cpp, vLLM, LM Studio). No API key. No data leaves the machine.
  - **OpenRouter (optional):** Connect to `https://openrouter.ai/api/v1` with an API key. Surface a curated list of free models such as `qwen/qwen3-coder:free`, `minimax/minimax-m2.5:free`, `meta-llama/llama-3.3-70b-instruct:free`, and the `openrouter/free` meta-router. Model picker, not a single hard-coded model.
  - **Custom endpoint:** Any OpenAI-compatible base URL and key. No vendor lock-in.
- **Open-source SDK:** Use `openrouter_api` / `openrouter-rs` in Rust, or implement a thin `reqwest` SSE client. Streaming updates the UI incrementally via SSE without blocking the main thread.
- **Tool calling:** Controlled tool registry mapped to Intrepid commands. Initial tools:
  - `list_apps` / `launch_app`
  - `read_file` / `write_file` (scoped to the active IDE workspace)
  - `search_workspace`
  - `run_terminal_command` (requires explicit user approval; shows the exact command and working directory before execution)
  - `get_browser_policy_status`
  - `open_youtube`
  - `search_catalog` (queries the Productivity Catalog)
  - `vpn_status` (read-only)
  - `list_flows` / `get_flow` (read-only; the assistant may propose flows but cannot save, enable, or run them)
- **Approval model:** Every destructive or external action requires explicit confirmation. The AI never silently spawns processes, writes outside the workspace, or changes browser policy. A clear "Allow once / Allow for this session / Deny" prompt with the exact operation.
- **Streaming UI:** Compact assistant panel docked to the right of the IDE or opened as a command-palette overlay. Messages stream token-by-token. Tool calls appear as inline cards with status (pending, approved, running, failed). Hairline-separated message blocks, no gradient chat bubbles.
- **Conversation storage:** Local SQLite. Export as JSON. Session-only mode available (see Section 10.7). No cloud sync, no telemetry.
- **Model metadata:** Fetch provider model lists when possible. For OpenRouter, cache the model catalog and show context length, modality, and tool support. For local providers, query `/api/tags` or equivalent.

**Architecture note:** Rust module `src-tauri/src/ai/` (`provider.rs`, `openrouter.rs`, `local.rs`, `stream.rs`, `tools.rs`). Frontend feature folder `src/features/assistant/`.

### 8. Additional multi-functional tools

Small, high-leverage utilities that reinforce Intrepid as a daily-driver tool.

- **Clipboard history (local only):** A lightweight clipboard ring accessible from the command bar (`Ctrl+Shift+V`). Stores the last N text snippets in SQLite. Pin snippets. Clear all in one action.
- **Snippet manager:** Reusable text snippets with names and optional variables. Available from the command bar and from the AI tool registry.
- **Quick notes:** A scratchpad tied to a workspace or the global command bar. Markdown files stored in the app data directory. Monaco in markdown mode is sufficient.
- **Color picker / design tokens viewer:** A utility panel showing current design tokens (colors, spacing, radii, type scale) with copy actions for CSS, JSON, or a Tailwind variable.
- **Process inspector (read-only):** Show running processes that match the browser-policy watchlist, plus PTY child processes. Allow killing a browser process from the Guard-mode detail panel. No general process killer.
- **Command history:** Every command-palette action, terminal command, AI tool call, and flow run is logged locally with a timestamp. Searchable. Audit trail, not telemetry.

**Architecture note:** Each tool gets a small Rust command module and a feature folder: `src/features/tools/` with subfolders `clipboard`, `snippets`, `notes`, `tokens`, `processes`, `history`.

### 9. Productivity Catalog (open-source alternatives + AI coding templates)

A unified, searchable catalog browser docked in the IDE and accessible from the command bar. It answers two recurring developer questions in one place: *"What open-source tool replaces this paid product?"* and *"What Claude Code component should I install for this task?"*

Two sources feed the catalog, both treated as read-only external providers behind a single Rust trait. No telemetry, no scraping, no account required.

#### Source A — OpenSourceAlternative.to

A curated directory of 500+ open-source projects positioned as alternatives to proprietary software, with category, license, GitHub stars, and repository links.

**Integration model:** Query the directory for alternatives relevant to the active workspace or to a user-typed query, then surface results as a structured list inside the catalog panel. Because the site does not publish a stable public JSON API, the Rust provider must use one of three safe strategies, in order of preference:

1. **User-supplied feed (default):** Let the user paste a JSON export or a URL to a self-hosted mirror. Parse it locally. Fully open, no scraping.
2. **Read-only HTML adapter (optional):** Narrow, versioned HTML parser against public search and category pages, isolated behind the `CatalogProvider` trait. A layout change produces a clear "provider unavailable" message, not a crash.
3. **No scraping fallback:** If neither is configured, show a short empty state with a link to the directory and a plain explanation: "OpenSourceAlternative.to has no public API. Add a JSON feed in Settings → Catalog, or open the site."

Each result carries: name, description, proprietary alternative it replaces, license, category, GitHub stars (if present), repository URL, and an "open in terminal" action that `cd`s into a cloned repo or opens the site in Brave (respecting the browser policy and HTTPS guard).

#### Source B — aitmpl.com (Claude Code Templates)

An open-source catalog of roughly 2,000 ready-to-use Claude Code components — agents, slash commands, skills, hooks, MCP server configurations, settings, loops, and mods — each a plain file with its source on GitHub and a one-command installer. It publishes a **static JSON catalog API with no key and no rate limit beyond normal CDN caching**, versioned under `/api/v1/`, with additive-only stability guarantees.

**Integration model:** Primary structured source. The Rust provider polls `https://www.aitmpl.com/api/v1/version.json`, compares the `sha256` field, and fetches `catalog.json` (or a per-type file such as `catalog/agents.json`) only when the hash changes. Cache locally in SQLite so the panel opens instantly and works offline after the first sync.

**Catalog UI:**

- A filter row for component type (`agents`, `commands`, `skills`, `mcps`, `settings`, `hooks`, `loops`, `mods`) and category.
- A dense result list with name, type, short description, download count, and author. Rows use the same 13px sans and monospace metadata pattern as the app library.
- Selecting a row opens a detail pane with the full file content (fetched from `component-content/{type}/{category}/{name}.json`), the exact `npx claude-code-templates@latest` install command, and a license badge.
- **Security gate:** Hooks, MCP servers, and mods execute code with local permissions. For these types, the install button is disabled until the user has scrolled through the component content and checked an explicit "I have reviewed this component" box. The install command is shown in a monospace block and must be run via the terminal with a single click — never executed silently.

#### Cross-source behavior

- **One search box, two providers.** Typing "postgres GUI" queries OpenSourceAlternative.to for alternatives to paid DB tools and aitmpl for MCP servers or agents tagged `postgres`. Results are grouped under two muted section headers: `Open source alternatives` and `AI coding templates`.
- **Context-aware suggestions.** When the active workspace contains a `package.json`, `Cargo.toml`, or `pyproject.toml`, the catalog can surface relevant templates on open. Suggestions are labeled "Suggested for this workspace" and are never auto-installed.
- **Terminal hand-off.** Every install or clone action produces a terminal command. The terminal panel receives the command as a pre-filled line, focused and ready to run. The user presses Enter; Intrepid does not execute catalog-sourced commands automatically.
- **HTTPS guard (Section 10.4):** Every URL produced by the catalog passes through the `HttpsGuard` validator before it reaches the terminal or Brave.
- **Offline-first.** The aitmpl catalog is cached and fully browsable offline. OpenSourceAlternative.to results are cached per query with a short TTL and degrade to a clear empty state when offline.

**Architecture note:** Rust module `src-tauri/src/catalog/` with `provider.rs` (the `CatalogProvider` trait: `search`, `get_detail`, `sync`), `aitmpl.rs`, `osa.rs`, `cache.rs`. Frontend feature folder `src/features/catalog/`. Both providers' DTOs go through **tauri-specta**. The catalog never writes files or spawns processes directly — it only produces commands for the terminal, and all paths and URLs are validated against the provider's declared `source` / `repo` fields before display.

### 10. Brave-derived utilities

Selected Brave browser capabilities applied inside Intrepid. This does not fork or bundle Brave; it reuses Brave's open-source Rust libraries and replicates Brave's behavioral patterns. The Brave source is at `github.com/brave/brave-browser`.

#### 10.1 Free WireGuard VPN client ("Brave Firewall + VPN" equivalent, free and local)

Brave's VPN is a WireGuard-based system-level service with a Windows COM/CLI interface for starting and stopping connections. Intrepid's goal is not to run Brave's paid VPN backend, but to provide the **client infrastructure** for free VPN protocols using the same technical foundations.

- **WireGuard client (default):** Use the `wireguard-rs` crate or embed `boringtun` (Cloudflare's userspace WireGuard implementation). Free, auditable VPN client without a subscription layer.
- **Configuration model:** A VPN profile is a local file or a user-supplied WireGuard `.conf`. No accounts, no sign-up. Profiles stored in SQLite; the private key never leaves the machine except inside the OS credential vault.
- **Free server sources:** Intrepid ships with a **profile importer**, not a fleet of servers. Users can:
  - Paste a WireGuard config from a free public node list (volunteer-run pools covering ~70 countries).
  - Import a config from a self-hosted WireGuard server.
  - Use a companion local proxy mode: `wireproxy` exposes a local SOCKS5 proxy that Intrepid's Brave-app-mode YouTube window and IDE can use without a system-wide tunnel.
- **Rust module:** `src-tauri/src/vpn/` with `wireguard.rs` (tunnel lifecycle), `profile.rs` (config parsing and validation), `proxy.rs` (wireproxy integration), `commands.rs` (Tauri commands: `vpn_connect`, `vpn_disconnect`, `vpn_status`, `vpn_import_profile`).
- **Security:** The VPN private key is stored in the OS credential vault via the `keyring` crate, not in SQLite. Tunnel state is exposed as a read-only status chip next to the browser-policy indicator ("VPN · connected · ams-1"). No kill switch is claimed unless the user enables a system firewall rule explicitly.
- **UI:** A VPN panel in Settings with three tabs: `Profiles` (imported configs, active profile), `Status` (tunnel state, endpoint, handshake time, bytes transferred), and `Routing` (system-wide vs. proxy-only for Intrepid apps).

#### 10.2 Ad-free YouTube playback (Brave Shields + `adblock-rust` proxy)

Brave's ad blocking is powered by `adblock-rust`, a high-performance Rust engine supporting Adblock Plus syntax (EasyList, EasyPrivacy), cosmetic filtering, and uBlock Origin syntax extensions.

- **Two layers inside the app-mode profile:**
  1. Brave's built-in Shields are enabled by default in the dedicated `--user-data-dir` profile.
  2. A local SOCKS5 proxy runs inside Intrepid, backed by `adblock-rust`. The Brave player launches with `--proxy-server=socks5://127.0.0.1:<port>`, and Intrepid filters proxied requests and rewrites responses for cosmetic rules.
- **Filter lists:** Ship EasyList and EasyPrivacy (downloaded on first run, cached locally). Users can add custom filter lists in Settings → Player → Filters, matching Brave's "Custom filter lists" feature.
- **YouTube-specific cosmetic filters:** A small curated list of player-element filters (skip-button acceleration, ad-slot removal) applied through response rewriting. Same approach Brave uses for per-site shield settings.
- **Rust module:** `src-tauri/src/youtube/adblock/` with `engine.rs` (adblock-rust wrapper), `proxy.rs` (SOCKS5 proxy with filter hooks), `filters.rs` (list management), `commands.rs`. The existing `youtube/` module keeps the window-tracking and "now playing" logic.
- **No Premium bypass claim:** Filters requests and cosmetic elements the way Brave does. Does not forge Premium credentials or reverse-engineer YouTube's paid tier. UI label: "Ad-free playback · Brave Shields + Intrepid filters."
- **UI:** The "Now playing" strip gains a small filter-status segment: `Filters · 2 lists · 148 rules`. Clicking it opens a compact panel showing blocked request count, matched cosmetic rules, and a toggle per filter list. No large embedded video panel.

#### 10.3 Per-app link routing (Shields-style policy)

Brave Shields controls ad blocking, script blocking, and cookies per site with global defaults and per-site overrides. Intrepid already routes links to Brave in Soft and Guard modes. Extend with a **per-source rule model**:

- Each app in the library has a **link policy**: `open in Brave` (default), `open in Brave app-mode` (for media apps), or `block external links`.
- The policy is stored in the app's SQLite record. The Rust `policy` module evaluates the rule before spawning Brave.
- This mirrors Brave's per-site shield settings, applied to the launcher's context.

#### 10.4 HTTPS-only enforcement (`HttpsGuard`)

Brave upgrades HTTP connections to HTTPS by default and offers a strict mode that blocks insecure connections. Intrepid applies the same rule to URLs produced by the terminal and catalog:

- Every URL from the **Productivity Catalog** and from **AI assistant tool calls** passes through `HttpsGuard`.
- `http://` URLs are rewritten to `https://` with a one-line notice: "Upgraded to HTTPS." If the HTTPS endpoint fails, the link is blocked with a clear message, not silently downgraded.
- Implemented as a Rust function in `src-tauri/src/policy/https_guard.rs`, called before any URL is written to the terminal or passed to Brave.

#### 10.5 Fingerprinting noise for IDE previews (Farbling pattern)

Brave randomizes browser APIs and adds noise to high-entropy surfaces (Canvas, AudioContext, GPU strings) to prevent fingerprinting. Intrepid does not embed a browser, but the IDE's **markdown preview** and any future **web-link preview** can apply the same principle:

- When rendering external content inside a sandboxed webview, inject a small script that adds per-session noise to `navigator` properties and canvas `toDataURL` output.
- Optional and off by default. The setting is labeled "Fingerprinting noise for preview" with a note that it may break some previews. Direct port of the Farbling pattern.

#### 10.6 Tor-assisted private sessions

Brave offers a private window with Tor that routes traffic through the Tor network as a proxy; the UI says plainly that it does not implement Tor Browser's full privacy protections. Intrepid offers the same honest feature:

- A **"Private session"** option when launching the YouTube player or opening a catalog link in Brave. The Brave process starts with `--incognito` and, optionally, routes through a local Tor SOCKS5 proxy (`--proxy-server=socks5://127.0.0.1:9050`).
- UI label: "Private · Tor routing." Includes Brave's own caveat: "Tor routing is a proxy. It does not include Tor Browser's full protections." No claim of anonymity beyond what the proxy provides.
- Tor is an optional dependency: if no local Tor daemon is running, the option is disabled with a link to install Tor.

#### 10.7 Session-only storage ("Forget me when I close this site" pattern)

Brave includes a setting that automatically forgets sites when they close, along with cookie controls and storage tools. Intrepid adopts the same retention model for local state:

- A "Session-only" toggle for assistant conversations: when enabled, the conversation is held in memory and deleted when the IDE workspace closes. Default is persistent local storage (SQLite), with an explicit "Forget on close" option.
- The catalog query cache uses a short TTL and a "Clear cache on exit" toggle in Settings.

### 11. Intrepid Flows — local automation engine

A local-first, event-driven automation engine that turns Intrepid from a launcher into a programmable command center. Flows are plain files, versionable in git, inspectable by the AI assistant, and executable only with explicit user approval. No cloud, no telemetry, no hidden daemons.

#### 11.1 Core concepts

- **Flow:** A named automation with one **trigger** and an ordered list of **actions**.
- **Trigger types:**
  - `hotkey` — a global keyboard shortcut.
  - `schedule` — cron-style or interval-based.
  - `app_event` — an app is launched, closed, or focused (from the launcher's process watcher).
  - `file_event` — a file in a watched workspace is created, changed, or deleted (reuses the IDE's `notify` watcher).
  - `command` — the user runs a named command from the command bar.
  - `ai_event` — the assistant emits a structured event (e.g., "tool call failed," "task completed").
  - `webhook` — a local-only HTTP endpoint on `127.0.0.1` with a per-flow token.
- **Action types:**
  - `launch_app` — launch a library app by id.
  - `run_terminal` — send a command to a specific terminal session (never executed silently; the flow must declare `requiresApproval: true` unless the command is in the user's allow-list).
  - `write_file` / `append_file` — write to a path inside a registered workspace only.
  - `open_url` — open a URL in Brave, passing through `HttpsGuard` and the browser policy.
  - `notify` — send a native OS notification.
  - `ai_prompt` — send a prompt to the assistant with a tool scope; the response can feed the next action via variables.
  - `catalog_install` — produce a terminal command from the Productivity Catalog, still requiring the user to press Enter.
  - `delay` — wait N milliseconds, capped.
  - `set_variable` — store a value in the flow's local context.
- **Variable interpolation:** Actions can reference `{{trigger.app_name}}`, `{{trigger.file_path}}`, `{{steps.0.output}}`, and environment variables scoped to the flow. No shell string concatenation; interpolation is resolved by the Rust engine and passed as structured arguments.
- **Flow file format:** TOML or YAML, stored in `~/.config/intrepid/flows/<name>.flow`. A flow is a plain file with `name`, `description`, `enabled`, `trigger`, and `actions`. Versionable, diffable, and readable by the AI assistant without special tooling.

#### 11.2 Execution model and security

Security is the hardest part of any automation engine. Intrepid Flows adopts a **capability-based, approval-gated** model.

- **No hidden execution.** A flow runs in a dedicated Tokio task with a bounded concurrency limit (default: one flow per trigger type at a time). Every action that spawns a process or writes a file emits an `AutomationEvent` to the UI before execution.
- **Approval gates:**
  - `run_terminal` and `write_file` require either an entry in the user's **flow allow-list** (exact command or path prefix) or a per-run approval prompt.
  - `ai_prompt` actions cannot call tools that modify the filesystem or spawn processes unless the flow's manifest explicitly lists those tools and the user has approved the flow once. The assistant's normal tool-approval model still applies on top.
  - `webhook` triggers are bound to `127.0.0.1` only, require a per-flow bearer token stored in the OS credential vault, and are disabled by default.
- **Sandboxing:** Actions run through the same Rust command layer as the manual UI. There is no direct `std::process::Command` escape hatch exposed to flow files. Paths are validated against the set of registered workspaces; commands are spawned with an explicit argument vector, never a shell string.
- **Dry-run mode:** Every flow can be run in "dry-run" mode from the flow editor. Actions are validated and logged but not executed. This is the default for new flows until the user enables them.
- **Kill switch:** A global "Pause all flows" toggle in the tray and in Settings → Flows. Individual flows can be disabled per-flow. A flow that throws three consecutive errors is auto-disabled and the user is notified with the exact error.
- **Audit log:** Every trigger and action result is written to the existing command-history table with `source = "flow"`, the flow name, and the step index. Searchable. No telemetry.

**Rust module:** `src-tauri/src/flows/`

- `model.rs` — `Flow`, `Trigger`, `Action`, `FlowContext` types; serde and `tauri-specta` derives.
- `engine.rs` — the scheduler, trigger dispatcher, and action executor.
- `triggers/` — `hotkey.rs`, `schedule.rs`, `app_event.rs`, `file_event.rs`, `command.rs`, `ai_event.rs`, `webhook.rs`.
- `actions/` — `launch.rs`, `terminal.rs`, `fs.rs`, `url.rs`, `notify.rs`, `ai.rs`, `catalog.rs`, `delay.rs`, `variable.rs`.
- `store.rs` — load/save flow files from `~/.config/intrepid/flows/`, watch for changes with `notify`, and validate on load.
- `commands.rs` — Tauri commands: `list_flows`, `get_flow`, `save_flow`, `delete_flow`, `run_flow`, `dry_run_flow`, `pause_all_flows`, `resume_all_flows`, `get_flow_log`.

#### 11.3 Flow editor UI

A **visual builder** that is still text-first, consistent with the IDE's design tokens.

- **List view:** A dense table of flows with name, trigger type, enabled toggle, last run status, and last run time (monospace timestamps). Status uses `--success` / `--danger` dots, not badges.
- **Editor view:** Two panes.
  - **Left:** The flow definition in Monaco, using a TOML schema with validation and inline diagnostics. The same Monaco theme and design tokens as the IDE.
  - **Right:** A read-only **flow summary** rendered as a vertical timeline of steps: trigger → action → action → … Each step shows its type, a one-line summary, and an approval badge if it requires confirmation. This is generated from the Monaco content on save, not a separate drag-and-drop canvas. Drag-and-drop builders tend to become visual noise; the timeline is calmer and easier to review.
- **Test panel:** A "Run dry" button that executes validation and shows the resolved context and the exact commands/paths that would be used, without executing them.
- **Empty state:** "No flows yet. Create one from a template or write a flow file in ~/.config/intrepid/flows." A short list of templates is offered (see Section 11.5). Templates are read-only until the user saves a copy.
- **Interaction:** Creating a flow from the command bar: `flow new`, `flow run <name>`, `flow edit <name>`, `flow pause`, `flow resume`.

**Frontend feature folder:** `src/features/flows/` with `FlowList`, `FlowEditor`, `FlowTimeline`, `FlowTestPanel`, `FlowTemplates`, and `FlowStatusChip` (a quiet chip in the status bar showing active flow count and a pause toggle).

#### 11.4 Integration with existing features

Flows are not a silo. They reuse and extend the rest of Intrepid:

- **App library:** `launch_app` actions reference app ids from the SQLite library. Per-app link policy still applies when a flow opens a URL.
- **IDE:** `file_event` triggers reuse the IDE's `notify` watcher. `write_file` actions are scoped to registered workspaces. The IDE's workspace search is available to flow validation (e.g., "only run if `package.json` exists").
- **Terminal:** `run_terminal` actions target a named terminal session. The terminal panel shows the command as a pre-filled line when the flow requires approval, matching the catalog's terminal hand-off pattern.
- **AI assistant:** `ai_event` triggers let flows react to assistant events. `ai_prompt` actions call the same provider layer with a restricted tool scope. The assistant can also **read flows** through a new read-only tool `list_flows` / `get_flow`, and can propose a flow in chat (as a code block) that the user saves manually. The assistant cannot create or enable a flow without the user saving the file.
- **Catalog:** `catalog_install` actions produce the same terminal command as the manual catalog, and still require the user to press Enter.
- **Brave policy:** `open_url` passes through `HttpsGuard` and the active browser policy mode.
- **Command history:** Every flow run is logged alongside manual commands, giving a single audit trail.

#### 11.5 Example flows (shipped as templates)

These demonstrate the range without prescribing a workflow:

```toml
# save-and-typecheck.flow
name = "Save and typecheck"
description = "Run tsc --noEmit when a .ts file changes in the active workspace"
enabled = true

[trigger]
type = "file_event"
workspace = "current"
pattern = "**/*.ts"
event = "modified"
debounce_ms = 800

[[actions]]
type = "run_terminal"
session = "workspace"
command = ["npx", "tsc", "--noEmit"]
requires_approval = false   # allow-listed because it is a read-only check
# morning-work.flow
name = "Morning work"
description = "Every weekday at 9:00, launch the Work group and open the catalog"
enabled = true

[trigger]
type = "schedule"
cron = "0 9 * * 1-5"

[[actions]]
type = "launch_app"
app_id = "<work-group-first-app>"

[[actions]]
type = "open_url"
url = "https://github.com/notifications"

[[actions]]
type = "notify"
title = "Intrepid"
body = "Work group launched. Catalog ready."
# ai-done-log.flow
name = "Log completed AI tasks"
description = "When the assistant marks a task done, append it to tasks.md"
enabled = false

[trigger]
type = "ai_event"
event = "task_completed"

[[actions]]
type = "append_file"
path = "{{workspace.root}}/tasks.md"
content = "- [x] {{trigger.task_summary}} ({{trigger.timestamp}})"
These are templates, not defaults. New flows start disabled and in dry-run mode.
---
Architecture
src-tauri/: Rust. Modules:

discovery, launcher, policy (browser enforcement + https_guard), youtube (+ adblock/), storage, tray

ide/ (files, workspace, search, git, lsp)

terminal/ (pty_manager, commands, events)

ai/ (provider, openrouter, local, stream, tools)

tools/ (clipboard, snippets, notes, tokens, processes, history)

catalog/ (provider, aitmpl, osa, cache)

vpn/ (wireguard, profile, proxy, commands)

flows/ (model, engine, triggers/, actions/, store, commands)

src/: frontend, organized by feature:

features/library, features/search, features/policy, features/player, features/settings

features/ide, features/terminal, features/assistant, features/tools, features/catalog, features/vpn, features/flows

Shared ui/ primitives folder.

Keep OS-specific code behind a trait (PlatformProvider) with a Windows implementation now and stubs for others, to make cross-platform/mobile work clean.

Strong typing end to end. Generate TS types from Rust with tauri-specta (recommended over ts-rs because it is fully integrated with Tauri v2 commands) or ts-rs.

Handle errors explicitly: no silent failures. User-facing messages say what happened and what to do.

Security: minimal Tauri capabilities/permissions. No remote content in the main webview. Validate every path and argument passed to process spawns. For AI tool calls: every filesystem write and process spawn must be validated against an allow-list and require user approval.

Security note: The IDE, terminal, catalog, VPN, and flows increase the attack surface. Run the IDE's file operations through a path validator that rejects traversal outside the active workspace. Run the terminal with the minimum environment variables needed. Do not expose a generic "run any command" endpoint to the frontend or the AI without approval. The catalog produces commands only; it never executes them. VPN keys live in the OS credential vault, not in SQLite. Flow files are treated as code and are never auto-enabled on import.

Deliverables
Project scaffold with the structure above.

Working app library, search, launch, and per-app link policy.

Browser policy in Soft and Guard modes (Strict stubbed with a clear TODO and rollback design).

YouTube app-mode player with Brave Shields + adblock-rust local proxy, "now playing" strip, filter-status UI.

Working IDE: Monaco editor, file explorer, workspace persistence, full-text search, markdown preview with optional fingerprinting noise.

Working terminal: PTY-backed xterm.js with multiple sessions and batched I/O.

AI assistant: local provider, OpenRouter provider, streaming, tool calling with approval model, session-only storage.

Tool suite: clipboard history, snippets, quick notes, token viewer, process inspector, command history.

Productivity Catalog: aitmpl.com sync + OpenSourceAlternative.to feed integration, search, detail panes, security gate, terminal hand-off, HTTPS guard on all outbound URLs.

Brave-derived utilities: free WireGuard VPN client with keyring-backed keys, per-app link routing, HttpsGuard, fingerprinting noise, Tor-assisted private sessions, session-only storage.

Intrepid Flows: flow model, engine, triggers, actions, editor UI, approval gates, dry-run mode, pause-all kill switch, templates, audit log integration.

README with setup, build, architecture notes, threat model for AI tool permissions and catalog-sourced commands, and honesty notes for VPN, YouTube ad blocking, Tor, and flow execution.

Milestones
Work in milestones. After each milestone, stop and summarize what works and what is next.

Milestone 1 — Shell and library. Tauri scaffold, design tokens, SQLite, app discovery, search, launch, tray, single instance. Per-app link policy schema reserved for 7c.

Milestone 2 — Policy and player. Brave detection, Soft and Guard modes, YouTube app-mode player (basic), "now playing" strip.

Milestone 3 — IDE. Monaco, file explorer, workspace model, search, git status.

Milestone 4 — Terminal. portable-pty + xterm.js, PTY commands, multiple sessions, terminal panel.

Milestone 5 — AI. Provider abstraction, local Ollama, OpenRouter streaming, tool registry, approval UI.

Milestone 6 — Tools and polish.

6a — Core tools: clipboard, snippets, notes, tokens, process inspector, command history; performance pass; cross-platform stubs.

6b — Productivity Catalog: CatalogProvider trait, aitmpl sync/search/detail with security review gate, OpenSourceAlternative.to feed parser, context-aware suggestions, terminal hand-off, offline behavior.

Milestone 7 — Brave-derived utilities. Optional layer, can ship in parallel after Milestone 2. Sub-milestones:

7a — VPN: WireGuard / boringtun client, profile import, keyring key storage, status chip. Can ship after Milestone 2.

7b — YouTube ad blocking: adblock-rust SOCKS5 proxy, filter-list management, filter-status UI, YouTube cosmetic filters. Depends on Milestone 2.

7c — Per-app link routing and HttpsGuard validator. Depends on Milestone 1 and Milestone 6b.

7d — Tor-assisted private sessions, fingerprinting noise for previews, session-only storage. Depends on Milestone 5 and Milestone 6.

Milestone 8 — Intrepid Flows. After Milestone 6b, in parallel with or after Milestone 7. Sub-milestones:

8a — Flow model, store, validation, Tauri commands, list view, dry-run engine. No triggers or actions execute yet. Depends on Milestone 1.

8b — Triggers: hotkey, command, schedule. Actions: launch_app, open_url, notify, delay, set_variable. Depends on 8a, Milestone 1, and Milestone 2.

8c — File and app event triggers; terminal, filesystem, and AI actions with approval gates; flow editor timeline. Depends on 8b, Milestone 3, 4, 5.

8d — Webhook trigger, templates, audit-log integration, pause-all kill switch, auto-disable on repeated errors. Depends on 8c and Milestone 6.

Ship 7a and 7c first (no dependency on AI or catalog milestones, immediate value). 7b follows the player milestone. 7d is a polish layer. Ship 8a and 8b as a usable "simple automations" layer; 8c is where flows become powerful and where the security review must be strictest; 8d is polish and hardening.

UI/UX DESIGN DIRECTION
Goal: calm, precise, premium, and unmistakably hand-designed. It should feel like a well-made native tool (think Linear, Raycast, Arc, Things 3), not a generated template.

Hard "no" list
No purple-to-blue or pink gradients, no gradient text, no glowing neon borders.

No glassmorphism blobs, floating orbs, or decorative blurred shapes.

No emoji used as icons or section decoration.

No generic card grids where every card has the same shadow, radius, and icon-in-a-circle.

No oversized hero text, no "Welcome back!" marketing copy, no lorem-style filler.

No default Tailwind/shadcn look left untouched, and no Inter-on-white with blue buttons.

No excessive rounded corners and no heavy drop shadows.

No bounce/spring animations on everything.

Proposed design tokens (for review before implementation)
Palette — dark (default)

Token Value Use
--ink-900 #0F0F10 App background
--ink-850 #121214 Sidebar / rail
--ink-800 #17171A Raised surface, panels
--ink-750 #1D1D21 Hover surface
--ink-700 #242429 Active surface
--line-subtle #26262B Hairline borders
--line-strong #34343A Focused borders
--text-primary #ECEAE6 Primary text
--text-secondary #9A9892 Secondary text
--text-muted #6B6964 Metadata, counts
--accent #C46A3A Ember orange — primary accent
--accent-soft #C46A3A22 Accent tint for focus rings, active traces
--danger #B5483C Destructive actions
--success #5E8C61 Policy status, VPN status, flow success
Palette — light

Token Value
--ink-900 #F6F5F2
--ink-850 #F1EFEA
--ink-800 #EAE7E1
--ink-750 #E2DED6
--line-subtle #D9D5CD
--line-strong #C4BFB5
--text-primary #1C1B18
--text-secondary #5C5952
--text-muted #8A857C
--accent #A94F24
--accent-soft #A94F2418
Accent choice rationale: Ember orange is warm, distinctive, and does not appear in the default Tailwind/shadcn blue or purple range. It reads as deliberate and slightly analog, fitting the "well-made tool" direction. Used sparingly: focus rings, active-group trace, and primary buttons only.

Type scale

Token Size / line height Use
--text-xs 12 / 16 Metadata, counts, captions
--text-sm 13 / 18 Secondary UI, labels
--text-base 15 / 22 Primary UI, body
--text-lg 18 / 24 Section titles
--text-xl 24 / 30 View titles, not hero text
Fonts

UI sans: Geist or Instrument Sans — distinctive but readable, not Inter. Ship locally as .woff2.

Mono: Geist Mono or JetBrains Mono — for paths, shortcuts, counts, terminal, code. Ship locally.

Weights: 400, 500. Avoid 600+ except small uppercase labels. Slight negative letter-spacing (-0.01em to -0.02em) on 18px and 24px sizes.

Spacing (4px grid)

--space-1 4px, --space-2 8px, --space-3 12px, --space-4 16px, --space-5 20px, --space-6 24px, --space-8 32px, --space-10 40px, --space-12 48px.

Radii

--radius-sm 6px (buttons, inputs), --radius-md 8px (panels, menus), --radius-lg 10px (modals, large surfaces). App icons keep their native shape with a 4px mask only if needed. No pills except status chips.

Depth and borders

Depth comes from surface tone shifts (--ink-900 → --ink-800), not shadows.

1px hairline borders using --line-subtle. Focused elements use --line-strong plus a 2px accent-soft ring.

No outer glow. Inner highlight on raised panels: inset 0 1px 0 #FFFFFF08 (dark) / inset 0 1px 0 #FFFFFF80 (light).

Motion

Hover/focus: 120ms ease-out (cubic-bezier(0.2, 0, 0, 1)).

Panel open/close: 200–240ms ease-out. Animate opacity and transform only.

Respect prefers-reduced-motion: reduce: disable all non-essential animation.

No spring physics. Subtle press-down (scale(0.985), 80ms) on buttons.

Icons

Lucide or Phosphor, 1.5px stroke, consistent size scale (14 / 16 / 18 / 20). App icons displayed as-is, slightly rounded, no colored backing circles. Do not use emoji as icons.

Signature element
A thin ember-orange vertical trace (2px wide, 16–24px tall) that marks the active group in the left rail and the active workspace tab in the IDE. The only place the accent color appears persistently. Everything else is neutral until interaction. A small monospace wordmark — intrepid in Geist Mono 13px, letter-spaced 0.02em — sits in the titlebar left, next to the window controls.

Layout
Command bar first: A centered search/command palette is the hero. Keyboard-driven: arrows, Enter, Tab to switch groups, / to focus, Ctrl+K for actions. Switches between library, IDE, terminal, assistant, catalog, VPN, and flows views.

Left rail: Groups with counts in monospace, then a bottom section for tools (IDE, Terminal, Assistant, Catalog, VPN, Flows, Settings). The active group is marked by the signature accent trace.

Library view: Toggle between dense list and icon grid. Group headers small, uppercase, muted, with item counts in monospace.

IDE view: File explorer left, Monaco center, assistant panel right (collapsible). Terminal bottom, toggled with Ctrl+`. File tabs use 13px sans; dirty files show a small accent dot, not an emoji.

Terminal: Full-width bottom panel, monospace 13px, same surface tone as the editor (--ink-850), with a hairline top border. No rounded corners inside the panel.

Catalog: Opens as a modal panel or right-docked pane. Filter row at the top, dense two-column list (source groups), detail pane on selection. Provider status badges (aitmpl, OSA) use muted monospace labels, not colored pills.

Flows: List view as a dense table (name, trigger, enabled, last run). Editor as a two-pane split: Monaco on the left, step timeline on the right. Status dots use --success / --danger. No drag-and-drop canvas.

Browser policy indicator: A quiet status chip in the bottom-right corner ("Brave only · Guard") that expands to details. Not a loud banner. Uses --text-muted and a small --success dot.

VPN indicator: Sits next to the browser-policy chip. "VPN · connected · ams-1" with a --success dot when active, --text-muted when disconnected. Clicking opens the VPN panel.

Flows indicator: A quiet chip in the status bar showing active flow count with a pause toggle. Muted unless a flow is running or has recently failed.

Player: A compact "Now playing" strip above the status bar, with URL input and a filter-status segment (Filters · 2 lists · 148 rules). No big embedded video panel.

Assistant: Messages separated by hairlines, not bubbles. User messages use --text-primary; assistant messages use --text-secondary with monospace for code. Tool calls appear as inline cards with a 1px border and a status label.

Empty states: Short, useful, plain human voice: "No apps in this group yet. Drag one here or press N." "No workspace open. Pick a folder to start." "Terminal closed. Press Ctrl+`." "No catalog sources configured. Add a feed in Settings → Catalog." "No VPN profile imported. Add a WireGuard config to connect." "No flows yet. Create one from a template or write a flow file in ~/.config/intrepid/flows."

Craft details
Fully keyboard accessible with visible focus states, WCAG AA contrast.

Consistent copywriting: sentence case, concise, no exclamation marks.

Custom window chrome (Tauri decorations: false) with a slim titlebar and native-feeling controls. Drag region on the titlebar only.

Scrollbars: thin, --line-subtle thumb, no track.

Selection color: --accent-soft in both themes.

Signature motion: When the command bar opens, the active group's accent trace animates from 16px to 24px in 120ms. When the terminal is focused, its top hairline shifts to --accent-soft. When a catalog item is selected, its detail pane fades in over 160ms. When the VPN connects, the VPN chip's dot pulses once (200ms) then rests. When a flow runs, its row in the flow list shows a 1px accent progress line that drains left-to-right over the run duration. These are the only decorative motion moments.

Security and honesty notes (must appear in the README)
VPN: Intrepid's VPN client uses open WireGuard implementations. It does not include a VPN server fleet and does not claim to replace a paid VPN service. Free public nodes are volunteer-run and vary in speed and reliability; the UI states this. No kill switch is claimed unless the user enables a system firewall rule explicitly.

YouTube: Ad blocking is implemented through adblock-rust and Brave's own Shields, not by forging YouTube Premium. The feature is described as ad-free playback, not a Premium bypass.

Tor: Tor routing is a proxy, not Tor Browser. The UI repeats Brave's own caveat that it does not implement Tor Browser's full privacy protections.

Fingerprinting noise: The preview-noise feature is opt-in and may break site functionality. It is a port of Brave's Farbling pattern, not a guarantee of anonymity.

AI tool calls: Every filesystem write, process spawn, and outbound URL is validated against an allow-list and requires user approval. The AI never silently changes browser policy or VPN state.

Catalog: The catalog produces commands only. It never executes catalog-sourced code, and installs of hooks, MCP servers, and mods require explicit review before the install command is shown.

Flows: A flow is code. A flow can run terminal commands, write files, and call the AI. Treat a flow file with the same care as a shell script. Intrepid never executes a flow automatically on first import; the user must enable it explicitly. run_terminal and write_file actions are blocked unless the flow declares them and the user has either allow-listed the exact command/path or approves the run. Webhook triggers bind to 127.0.0.1 only, require a per-flow token, and are off by default. The AI cannot save, enable, or run a flow without the user acting in the UI. Flows run inside the Intrepid process; closing Intrepid stops all flows. There is no separate background service.

Strict browser policy: Opt-in only, requires admin, always writes a restore script before applying system changes, and ships a documented one-click rollback and emergency-disable method.

Before building, review these tokens and the rationale. After approval, implement the UI from these tokens only — no hard-coded colors, spacing, or font sizes outside the token set.
