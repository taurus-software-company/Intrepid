# PROJECT: Intrepid — The Second Plan (Agent Skill Packaging)

The main project plan describes **what to build**. This second plan describes
**how to package that plan as a discoverable, loadable agent skill** that an
agentic IDE (Claude Code, Cursor, Codex, etc.) can find, activate on the right
tasks, and route into without loading the entire plan into context.

This is the complete, copy-pasteable skill directory. Every section below is a
real, standalone file to be created inside `intrepid-project/`.

## Table of contents

1. Directory layout
2. `SKILL.md`
3. `references/architecture.md`
4. `references/features-core.md`
5. `references/features-ide-terminal-ai.md`
6. `references/features-catalog.md`
7. `references/features-brave-utilities.md`
8. `references/features-flows.md`
9. `references/design-tokens.md`
10. `references/security-model.md`
11. `references/milestones.md`
12. `references/readiness-checklist.md`
13. `scripts/validate-tokens.mjs`
14. `scripts/check-milestone-deps.py`
15. `assets/flow-templates/save-and-typecheck.flow`
16. `assets/flow-templates/morning-work.flow`
17. `assets/flow-templates/ai-done-log.flow`
18. Validation loop

---

## 1. Directory layout

```text
intrepid-project/
├── SKILL.md
├── references/
│   ├── architecture.md
│   ├── features-core.md
│   ├── features-ide-terminal-ai.md
│   ├── features-catalog.md
│   ├── features-brave-utilities.md
│   ├── features-flows.md
│   ├── design-tokens.md
│   ├── security-model.md
│   ├── milestones.md
│   └── readiness-checklist.md
├── scripts/
│   ├── validate-tokens.mjs
│   └── check-milestone-deps.py
└── assets/
    └── flow-templates/
        ├── save-and-typecheck.flow
        ├── morning-work.flow
        └── ai-done-log.flow
```

Create this structure, then copy each file below into its path.

---

## 2. `SKILL.md`

````markdown
---
name: intrepid-project
description: >
  Plans, scaffolds, and implements the Intrepid local-first desktop launcher
  (Tauri v2 + Rust + React), including its built-in IDE, terminal, AI assistant,
  Productivity Catalog, Brave-derived VPN/Shields utilities, and Intrepid Flows
  automation engine. Use when the user asks to design, scaffold, implement,
  review, or milestone-plan any part of Intrepid, or when enforcing its design
  tokens, browser policy, security invariants, or module boundaries.
license: MIT
compatibility: >
  Requires Node 20+, Rust stable, Tauri CLI v2, and a Windows host for
  Milestones 1–2. macOS and Linux are stubs until PlatformProvider is extended.
metadata:
  version: "1.0.0"
  project: intrepid
  stack: "tauri-v2, rust, react, vite, typescript"
  milestones: "1-8"
allowed-tools: Read, Grep, Glob, Edit, Write, Bash
---

# Intrepid

Intrepid is a local-first Tauri desktop command center. This skill enforces its
shared architecture, design tokens, security model, and milestone sequencing,
and routes to detailed specs for each feature area.

## Invariants (never violate)

- **Tokens only.** No hard-coded colors, spacing, font sizes, or radii. Every
  value comes from `references/design-tokens.md`. Read that file before writing
  any UI code.
- **No silent execution.** Any filesystem write, process spawn, AI tool call,
  or flow action requires explicit user approval unless it is allow-listed.
  See `references/security-model.md`.
- **Validate every path and argument.** No shell string concatenation. Spawn
  PTYs and processes with an explicit argument vector.
- **Local-first.** No telemetry, no cloud sync, no required account. The only
  optional network calls are OpenRouter (user-supplied key) and catalog feeds
  (user-supplied or aitmpl's public JSON).
- **One milestone at a time.** Stop after each milestone, summarize what works,
  and wait for confirmation before starting the next.

## Milestone gate

The canonical milestone list, dependencies, and "definition of done" live in
`references/milestones.md`. Read it before starting work.

The current milestone is tracked in `metadata.milestones` above and must be
updated when a milestone completes. Do not start milestone N+1 until milestone
N has been summarized and confirmed by the user.

## Routing table

| When the task is about… | Load first |
|---|---|
| Overall module boundaries, PlatformProvider, tauri-specta | `references/architecture.md` |
| App library, search, Brave policy, YouTube player | `references/features-core.md` |
| Monaco, file explorer, xterm.js, portable-pty, AI providers | `references/features-ide-terminal-ai.md` |
| aitmpl.com, OpenSourceAlternative.to, catalog security gate | `references/features-catalog.md` |
| VPN, adblock-rust proxy, HttpsGuard, Tor, fingerprint noise | `references/features-brave-utilities.md` |
| Intrepid Flows: triggers, actions, approval gates, templates | `references/features-flows.md` |
| Any UI, color, type, spacing, radius, motion decision | `references/design-tokens.md` |
| Approval model, threat model, what the AI may not do | `references/security-model.md` |
| Milestone order, dependencies, "definition of done" | `references/milestones.md` |
| Final review before calling a feature done | `references/readiness-checklist.md` |

## Common failure modes

- **Inventing tokens.** If you write `#3b82f6` or `16px` instead of a
  `var(--…)` token, stop and read `references/design-tokens.md`.
- **Skipping the approval gate.** If an AI tool call or flow action writes a
  file or spawns a process without an `Allow once / session / deny` prompt,
  the implementation is wrong. See `references/security-model.md`.
- **Building Strict browser policy without a restore script.** Strict mode is
  opt-in, requires admin, and must always write a rollback before applying
  anything. If the restore step is missing, the feature is not done.
- **Claiming Premium bypass.** The YouTube player filters ads via
  `adblock-rust` and Brave Shields. It does not forge Premium credentials.
  The UI copy must reflect that.
- **Adding a catalog provider that executes code.** The catalog produces
  terminal commands. It never runs them. See `features-catalog.md`.
- **Loading the whole plan into context.** Use the routing table. If a
  reference file is over ~8,000 tokens, split it before reading it in full.

## Before declaring UI work done

Run `node scripts/validate-tokens.mjs src/`. If it fails, fix the violations.
Do not suppress the script and do not add exceptions to it without updating
`references/design-tokens.md` first.

## Before declaring a milestone complete

Run `python scripts/check-milestone-deps.py --current <N>` and read
`references/readiness-checklist.md`. Then summarize what works and what is
next, and wait for confirmation before starting the next milestone.
3. references/architecture.md
markdown
Copy
Download
# Intrepid — Architecture

## Stack

- **Tauri v2** shell, `decorations: false`, custom titlebar.
- **Rust** backend in `src-tauri/`, async with Tokio where appropriate.
- **React + TypeScript + Vite** frontend in `src/`, feature-folder organized.
- **SQLite** via `rusqlite` or `tauri-plugin-sql` for all persistent local state.
- **tauri-specta** for generating TypeScript types from Rust command signatures.

## `src-tauri/` modules

| Module | Purpose |
|---|---|
| `discovery` | Scan Start Menu shortcuts, registry uninstall entries, Program Files. |
| `launcher` | Launch apps, cache icons, rank by recency and frequency. |
| `policy` | Browser-only enforcement: Soft / Guard / Strict. `https_guard.rs` lives here. |
| `youtube` | App-mode window tracking, now-playing state, `adblock/` submodule. |
| `storage` | SQLite schema, migrations, command history. |
| `tray` | System tray icon, menu, single-instance lock. |
| `ide/` | `files.rs`, `workspace.rs`, `search.rs`, `git.rs`, `lsp.rs`. |
| `terminal/` | `pty_manager.rs` (portable-pty), `commands.rs`, `events.rs`. |
| `ai/` | `provider.rs`, `openrouter.rs`, `local.rs`, `stream.rs`, `tools.rs`. |
| `tools/` | `clipboard.rs`, `snippets.rs`, `notes.rs`, `tokens.rs`, `processes.rs`, `history.rs`. |
| `catalog/` | `provider.rs` (CatalogProvider trait), `aitmpl.rs`, `osa.rs`, `cache.rs`. |
| `vpn/` | `wireguard.rs`, `profile.rs`, `proxy.rs`, `commands.rs`. |
| `flows/` | `model.rs`, `engine.rs`, `triggers/`, `actions/`, `store.rs`, `commands.rs`. |

## `src/` feature folders

```text
src/
├── features/
│   ├── library/
│   ├── search/
│   ├── policy/
│   ├── player/
│   ├── settings/
│   ├── ide/
│   ├── terminal/
│   ├── assistant/
│   ├── tools/
│   ├── catalog/
│   ├── vpn/
│   └── flows/
├── ui/           # Shared primitives: Button, Input, Menu, Chip, etc.
└── styles/       # tokens.css, base.css
Platform abstraction
All OS-specific code sits behind a PlatformProvider trait:

rust
Copy
Download
pub trait PlatformProvider: Send + Sync {
    fn discover_apps(&self) -> Result<Vec<DiscoveredApp>, DiscoveryError>;
    fn is_browser_process(&self, name: &str) -> bool;
    fn brave_install_path(&self) -> Option<PathBuf>;
    fn launch_app_mode(&self, url: &str, profile: &Path) -> Result<Child, LaunchError>;
    // ...
}
WindowsProvider is the first implementation.

MacProvider and LinuxProvider are stubs that return Err(Unsupported).

Tauri commands take State<dyn PlatformProvider> so the mobile build can swap it.

Error handling
No silent failures.

Every command returns Result<T, E> where E implements serde::Serialize
and carries a user-facing message, a machine-facing kind, and an optional
suggestion.

The frontend renders the message and suggestion, not the raw error.

Panics are caught at the command boundary and converted to an error type.

Security boundaries
The IDE, terminal, catalog, VPN, and flows expand the attack surface. Rules:

Path validation. Every file operation goes through
validate_path(path, allowed_roots). Traversal outside registered
workspaces is rejected.

Process spawn validation. Every child process is spawned with an explicit
Command::new(program).args(&[...]) vector. No shell string concatenation,
ever.

Tauri capabilities. Declare the minimum permissions in
src-tauri/capabilities/*.json. Do not use "permissions": ["*"].

No remote content in the main webview. External content (markdown
preview, web-link preview) is rendered inside a sandboxed webview with its
own capability set.

AI and flows share the command layer. They do not get a bypass. If a
command would prompt the manual user, it must prompt the AI or flow.

Typed events
Long-lived processes (PTY, VPN tunnel, flow runs, adblock proxy) emit events via
Tauri's Channel API or app.emit. Event payloads are typed with
tauri-specta and consumed in the frontend with a useTauriEvent hook. Do not
send untyped JSON.

text
Copy
Download

---

## 4. `references/features-core.md`

```markdown
# Intrepid — Core features (library, policy, player, settings)

## 1. App library and launcher

- **Discovery:** scan Start Menu `.lnk` files, registry uninstall entries, and
  Program Files. Extract name, icon, target path. Deduplicate by target path.
- **Groups:** user-created collections. Drag apps between groups. Pin favorites.
  Reorder. Persist group and order in SQLite.
- **Search:** fuzzy search opened by a global hotkey (default `Alt+Space`,
  configurable). Results ranked by recency and frequency.
- **Manual add / hide / rename / custom icon.** Picking an `.exe` or folder is a
  native dialog. Hidden apps are excluded from library and search results but
  remain in the database so the user can unhide them.
- **Persistence:** SQLite. No cloud, no telemetry. `export_config` /
  `import_config` Tauri commands dump and restore the whole DB as JSON.
- **Performance:** icons cached on disk as PNG. Grid lazy-loads in pages of 50.
  Launch is fire-and-forget; the UI never blocks on process startup.
- **Per-app link policy** (see `features-brave-utilities.md`, section 10.3):
  `open_in_brave` (default), `open_in_brave_app_mode`, `block_external`.

Schema sketch:

```sql
CREATE TABLE apps (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  target_path TEXT NOT NULL UNIQUE,
  icon_path TEXT,
  group_id TEXT,
  pinned INTEGER NOT NULL DEFAULT 0,
  hidden INTEGER NOT NULL DEFAULT 0,
  link_policy TEXT NOT NULL DEFAULT 'open_in_brave',
  launch_count INTEGER NOT NULL DEFAULT 0,
  last_launched_at INTEGER
);
2. Brave-only enforcement
Three modes in Settings → Browser Policy:

Soft. Hide other browsers from the library and route links opened from
Intrepid to Brave. No process watching.

Guard (default). A lightweight Rust background watcher detects browser
processes (chrome, msedge, firefox, opera, vivaldi, tor, duckduckgo, arc, …)
and closes them. Optionally relaunch the requested URL in Brave. The watchlist
is editable in Settings. Default watchlist ships with a curated set of
process names, not a hard-coded list.

Strict (opt-in, requires admin). Apply system-level restrictions via
Image File Execution Options redirect or AppLocker/SRP rules. Requires an
explicit warning dialog and confirmation. Always write a restore script
before applying anything. One-click rollback. Documented emergency-disable
method in the README.

Brave detection: query the registry for Brave's install path, then fall back to
common paths (%LOCALAPPDATA%\BraveSoftware\Brave-Browser\Application\brave.exe).
If not found, show onboarding instead of failing.

"Set Brave as default browser" opens Windows Settings to the default apps page
with a short instruction. Intrepid does not script registry changes for this.

Emergency disable: a brave-policy-disable.ps1 script in the app data folder
that removes all Intrepid-applied restrictions and relaunches Intrepid with the
policy module disabled.

3. YouTube player (basic window)
Launch: brave.exe --app=https://www.youtube.com --user-data-dir=<dedicated>.

Track the child process by PID. Reopening focuses the existing window instead
of spawning a duplicate.

"Play this URL" accepts a paste field or the global search bar. URLs are
validated against youtube.com and youtu.be hosts only.

Configurable flags: profile path, window size, shields on/off.

The ad-blocking proxy and cosmetic filter rules that make playback ad-free
live in features-brave-utilities.md (section 10.2). This file only covers
the window lifecycle.

4. Settings and system
Launch on startup (optional). Registered via Tauri's autostart plugin.

Minimize to tray. Tray menu: Open Intrepid, Pause flows, VPN status, Quit.

Single-instance lock. Second launch focuses the existing window.

Import/export config as JSON.

Light / dark / auto theme. Accent picker constrained to a curated palette
(see design-tokens.md).

AI provider settings: local endpoint, OpenRouter key, custom base URL, model
picker, default tool-permission policy.

IDE settings: font family, tab size, word wrap, default workspace folder,
terminal shell path.

Terminal settings: font, cursor style, scrollback lines.

Catalog settings: source configuration (feed URL, mirror URL), sync interval,
per-type install policy.

VPN settings: profile import, active profile, routing mode, keyring storage.

Player filters: filter list management, per-list toggle, blocked counter.

Privacy settings: fingerprinting noise (off by default), Tor proxy path,
session-only storage toggle.

Flows settings: allow-list of commands and path prefixes, pause-all toggle,
auto-disable threshold.

text
Copy
Download

---

## 5. `references/features-ide-terminal-ai.md`

```markdown
# Intrepid — IDE, terminal, AI assistant

## 5. Built-in coding IDE

- **Editor:** Monaco via `@monaco-editor/react` (or direct Monaco). Multi-cursor,
  find/replace, command palette, bracket matching.
- **File explorer:** Rust commands `list_directory`, `read_file`, `write_file`,
  `rename`, `delete`, `create_file`, `create_directory`. Lazy-load directory
  contents. Use the `notify` crate for watching open folders. Debounce refreshes
  to 200ms.
- **Workspace model:** a workspace is a folder bound to an IDE session. Persist
  open files, cursor positions, and layout in SQLite. Multiple workspaces open
  side by side.
- **Search:** full-text search across the workspace with cancellation. Results
  grouped by file. Exposed as Monaco markers where appropriate.
- **Git surface (minimal):** branch name, changed files, inline diffs. Read-only.
  No commits, no pushes. Open a terminal for git operations.
- **LSP (milestone 4+):** one language server per workspace, per language.
  Spawned as a child process, bridged via JSON-RPC. Do not spawn per-file.
- **Theming:** the Intrepid Monaco theme is generated from CSS variables so the
  editor tracks light/dark/auto and the accent color automatically. See
  `design-tokens.md`.
- **Markdown preview:** sandboxed webview. Optional per-session noise on
  `navigator` and canvas (see `features-brave-utilities.md`, section 10.5).

Path validation: every file command calls `validate_path(path, workspace.root)`.
Traversal outside the workspace root is rejected with a user-facing message.

## 6. Integrated terminal

- **Renderer:** `@xterm/xterm` v6+ with WebGL renderer and DOM fallback. Addons:
  `fit`, `search`, `web-links`, `ligatures`.
- **Backend PTY:** `portable-pty` in Rust. On Windows it uses ConPTY. On Unix it
  uses pseudoterminals. Spawn shells lazily on first tab focus.
- **Commands:** `spawn_terminal`, `write_terminal`, `resize_terminal`,
  `kill_terminal`. Output streams to the frontend via Tauri `Channel`. Batch
  input and output (16ms coalescing) to reduce IPC chatter.
- **Shell selection:** `pwsh` or `cmd` on Windows, `$SHELL` on Unix. Configurable
  override in settings.
- **Sessions:** each workspace gets one terminal by default. Additional tabs and
  split panes in milestone 4. Track PTY generation IDs so stale output after a
  respawn is ignored.
- **Security:** explicit program + argument vector, never a shell string.
  Minimal environment variables. Capability scoped to terminal commands only.
- **UI:** bottom panel in the IDE. `` Ctrl+` `` toggles. Monospace font from
  design tokens. Same surface tone as the editor. Scrollback preserved when
  switching tabs.

## 7. AI assistant

### Provider strategy

1. **Local (default).** Ollama at `http://127.0.0.1:11434`, or any OpenAI-
   compatible endpoint (llama.cpp, vLLM, LM Studio). No API key. No data leaves
   the machine.
2. **OpenRouter (optional).** `https://openrouter.ai/api/v1` with a user-
   supplied key. Curated free models: `qwen/qwen3-coder:free`,
   `minimax/minimax-m2.5:free`, `meta-llama/llama-3.3-70b-instruct:free`,
   `openrouter/free` meta-router. Model picker, not a single hard-coded model.
3. **Custom endpoint.** Any OpenAI-compatible base URL and key.

### SDK

Use `openrouter_api` / `openrouter-rs` in Rust, or a thin `reqwest` SSE client.
Streaming updates the UI incrementally. Streaming must not block the main
thread; use a Tokio task per request.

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

Every destructive or external action requires explicit confirmation. The prompt
shows the exact operation, its target path or command, and offers
`Allow once / Allow for this session / Deny`. Silence is never consent.

### Streaming UI

Compact panel docked to the right of the IDE, or opened as a command-palette
overlay. Messages stream token-by-token. Tool calls are inline cards with a
status label. Hairline-separated blocks, no chat bubbles.

### Storage

Local SQLite. Export as JSON. Session-only mode available (see
`features-brave-utilities.md`, section 10.7). No cloud sync, no telemetry.

### Model metadata

Fetch provider model lists on connection. For OpenRouter, cache context length,
modality, and tool support. For local providers, query `/api/tags` or equivalent.
6. references/features-catalog.md
markdown
Copy
Download
# Intrepid — Productivity Catalog

A unified, searchable catalog browser docked in the IDE and reachable from the
command bar. Two read-only external providers behind a single Rust trait.

## Source A — OpenSourceAlternative.to

A curated directory of 500+ open-source alternatives to proprietary software.

**No stable public JSON API.** Strategies, in order of preference:

1. **User-supplied feed (default):** user pastes a JSON export or a URL to a
   self-hosted mirror. Parsed locally. Fully open, no scraping.
2. **Read-only HTML adapter (optional):** narrow, versioned HTML parser against
   public search and category pages. Isolated behind the `CatalogProvider`
   trait. A layout change produces a clear "provider unavailable" message, not
   a crash.
3. **No scraping fallback:** a short empty state with a link to the directory
   and an explanation.

Each result carries: name, description, proprietary alternative, license,
category, GitHub stars (if present), repository URL, and an "open in terminal"
action that opens Brave or `cd`s into a cloned repo.

## Source B — aitmpl.com (Claude Code Templates)

An open-source catalog of ~2,000 Claude Code components (agents, commands,
skills, hooks, MCP servers, settings, loops, mods). Publishes a **static JSON
API** under `/api/v1/`, no key, no rate limit beyond CDN caching.

**Sync model:**

1. Poll `https://www.aitmpl.com/api/v1/version.json`.
2. Compare the `sha256` field with the cached value.
3. If it changed, fetch `catalog.json` (or per-type files like
   `catalog/agents.json`) and update the SQLite cache.
4. Cache is browsable offline after first sync.

**Detail pane:** fetches `component-content/{type}/{category}/{name}.json`,
shows the full file content, the exact
`npx claude-code-templates@latest` install command, and a license badge.

**Security gate:** hooks, MCP servers, and mods execute code with local
permissions. For these types, the install button is disabled until the user
scrolls through the component content and checks "I have reviewed this
component." The install command is shown in a monospace block and must be run
via the terminal with a single click — **never executed silently.**

## Cross-source behavior

- **One search box, two providers.** Results grouped under two muted section
  headers: "Open source alternatives" and "AI coding templates."
- **Context-aware suggestions.** When the workspace has `package.json`,
  `Cargo.toml`, or `pyproject.toml`, the catalog surfaces relevant templates on
  open. Labeled "Suggested for this workspace." Never auto-installed.
- **Terminal hand-off.** Every install or clone action produces a terminal
  command. The terminal receives it as a pre-filled line, focused and ready.
  The user presses Enter.
- **HTTPS guard** (see `features-brave-utilities.md`, section 10.4): every URL
  from the catalog passes through `HttpsGuard` before it reaches the terminal
  or Brave.
- **Offline-first.** aitmpl cached and browsable offline. OSA cached per query
  with a short TTL and degrades to a clear empty state.

## Rust module

`src-tauri/src/catalog/`:

- `provider.rs` — `CatalogProvider` trait: `search(query, filters) ->
  Vec<CatalogItem>`, `get_detail(id) -> CatalogItemDetail`, `sync() -> SyncResult`.
- `aitmpl.rs` — static JSON API client, `sha256` polling, SQLite cache.
- `osa.rs` — feed parser + optional HTML adapter.
- `cache.rs` — cache tables and TTL logic.

## Rules

- The catalog produces commands. It never executes them.
- All paths and URLs are validated against the provider's declared `source` /
  `repo` fields before display.
- DTOs go through `tauri-specta` so the TS types track the Rust structs.
7. references/features-brave-utilities.md
markdown
Copy
Download
# Intrepid — Brave-derived utilities

Selected Brave capabilities applied inside Intrepid. Intrepid does not fork or
bundle Brave; it reuses Brave's open-source Rust libraries and replicates
Brave's behavioral patterns. Brave source: `github.com/brave/brave-browser`.

## 10.1 Free WireGuard VPN client

Brave's VPN is a WireGuard-based system service. Intrepid provides the **client
infrastructure** for free WireGuard protocols, not a paid VPN backend.

- **Client:** `wireguard-rs` or `boringtun` (Cloudflare userspace WireGuard).
- **Profiles:** local file or user-supplied `.conf`. No accounts. Profiles in
  SQLite; private key in the OS credential vault via the `keyring` crate.
- **Server sources:** Intrepid ships a **profile importer**, not a fleet of
  servers. Users paste a config from a free public node list, import a
  self-hosted config, or use `wireproxy` for a local SOCKS5 proxy that routes
  Brave-app-mode YouTube and IDE traffic without a system-wide tunnel.
- **Module:** `src-tauri/src/vpn/` (`wireguard.rs`, `profile.rs`, `proxy.rs`,
  `commands.rs`).
- **Commands:** `vpn_connect`, `vpn_disconnect`, `vpn_status`,
  `vpn_import_profile`.
- **UI:** a VPN panel in Settings with three tabs: Profiles, Status, Routing.
  A quiet status chip next to the browser-policy chip: "VPN · connected · ams-1".
- **Honesty:** no kill switch is claimed unless the user enables a system
  firewall rule explicitly. Free public nodes vary in speed and reliability;
  the UI states this.

## 10.2 Ad-free YouTube playback

Brave's ad blocking is powered by `adblock-rust`, a Rust engine supporting
Adblock Plus syntax (EasyList, EasyPrivacy), cosmetic filtering, and uBO
extensions.

- **Two layers:**
  1. Brave's built-in Shields are enabled by default in the dedicated
     `--user-data-dir` profile.
  2. A local SOCKS5 proxy backed by `adblock-rust` runs inside Intrepid. Brave
     launches with `--proxy-server=socks5://127.0.0.1:<port>`. Intrepid filters
     proxied requests and rewrites responses for cosmetic rules.
- **Filter lists:** EasyList and EasyPrivacy by default (downloaded on first
  run, cached locally). Custom lists in Settings → Player → Filters.
- **YouTube cosmetic filters:** a small curated list of player-element filters
  (skip-button acceleration, ad-slot removal) applied through response
  rewriting.
- **Module:** `src-tauri/src/youtube/adblock/` (`engine.rs`, `proxy.rs`,
  `filters.rs`, `commands.rs`).
- **Honesty:** filters requests and cosmetic elements the way Brave does. Does
  **not** forge Premium credentials. UI label: "Ad-free playback · Brave
  Shields + Intrepid filters."
- **UI:** the "Now playing" strip gains a filter-status segment: `Filters · 2
  lists · 148 rules`. Clicking it opens a compact panel showing blocked count,
  matched cosmetic rules, and per-list toggles.

## 10.3 Per-app link routing (Shields-style policy)

Each app has a `link_policy` column: `open_in_brave` (default),
`open_in_brave_app_mode`, `block_external`. The `policy` module evaluates the
rule before spawning Brave. Mirrors Brave's per-site shield settings applied to
the launcher context.

## 10.4 HTTPS-only enforcement (`HttpsGuard`)

Every URL from the catalog and from AI tool calls passes through `HttpsGuard`
before it reaches the terminal or Brave. `http://` is rewritten to `https://`
with a one-line notice. If HTTPS fails, the link is blocked with a clear
message — never silently downgraded. Implemented in
`src-tauri/src/policy/https_guard.rs`.

## 10.5 Fingerprinting noise for IDE previews

Brave randomizes browser APIs and adds noise to high-entropy surfaces. The IDE's
markdown preview and future web-link preview can apply the same principle:
inject a small script that adds per-session noise to `navigator` properties and
canvas `toDataURL` output. Optional and off by default. Labeled "Fingerprinting
noise for preview" with a note that it may break some previews. Direct port of
the Farbling pattern.

## 10.6 Tor-assisted private sessions

Private session option when launching the YouTube player or opening a catalog
link in Brave. The Brave process starts with `--incognito` and, optionally,
routes through a local Tor SOCKS5 proxy (`--proxy-server=socks5://127.0.0.1:9050`).
UI label: "Private · Tor routing." Carries Brave's own caveat: "Tor routing is
a proxy. It does not include Tor Browser's full protections." No claim of
anonymity beyond what the proxy provides. If no local Tor daemon is running,
the option is disabled with a link to install Tor.

## 10.7 Session-only storage

Brave's "forget me when I close this site" pattern applied to local state.

- A "Session-only" toggle for assistant conversations: when enabled, the
  conversation is held in memory and deleted when the workspace closes. Default
  is persistent local storage, with an explicit "Forget on close" option.
- Catalog query cache uses a short TTL and a "Clear cache on exit" toggle in
  Settings.
8. references/features-flows.md
markdown
Copy
Download
# Intrepid — Intrepid Flows (local automation engine)

A local-first, event-driven automation engine. Flows are plain files,
versionable in git, inspectable by the AI assistant, and executable only with
explicit user approval. No cloud, no telemetry, no hidden daemons.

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
  - `run_terminal` — send a command to a specific terminal session. Requires
    `requires_approval: true` unless in the allow-list.
  - `write_file` / `append_file` — inside a registered workspace only.
  - `open_url` — through `HttpsGuard` and the browser policy.
  - `notify` — native OS notification.
  - `ai_prompt` — call the assistant with a restricted tool scope.
  - `catalog_install` — produce the catalog's terminal command, still awaiting
    the user's Enter.
  - `delay` — wait N ms, capped.
  - `set_variable` — store a value in the flow context.
- **Variable interpolation:** `{{trigger.app_name}}`, `{{trigger.file_path}}`,
  `{{steps.0.output}}`. Resolved by the Rust engine and passed as structured
  arguments — never as shell strings.
- **File format:** TOML or YAML in `~/.config/intrepid/flows/<name>.flow`.
  Fields: `name`, `description`, `enabled`, `trigger`, `actions`.

## 11.2 Execution model and security

- **No hidden execution.** Each flow runs in a Tokio task with a bounded
  concurrency limit (default: one flow per trigger type). Every process spawn
  or file write emits an `AutomationEvent` to the UI before execution.
- **Approval gates:**
  - `run_terminal` and `write_file` require either an allow-list entry (exact
    command or path prefix) or a per-run approval prompt.
  - `ai_prompt` actions cannot call write or spawn tools unless the flow
    manifest lists them and the user has approved the flow once. The
    assistant's normal tool approval still applies on top.
  - `webhook` triggers bind to `127.0.0.1` only, require a per-flow bearer
    token in the OS credential vault, and are off by default.
- **Sandboxing:** actions run through the same Rust command layer as the manual
  UI. No direct `std::process::Command` escape hatch. Paths validated against
  registered workspaces.
- **Dry-run mode:** every flow can be dry-run from the editor. Actions are
  validated and logged, not executed. Default for new flows.
- **Kill switch:** global "Pause all flows" toggle in the tray and in Settings.
  Per-flow disable. Auto-disable after three consecutive errors, with a
  notification carrying the exact error.
- **Audit log:** every trigger and action result goes to the command-history
  table with `source = "flow"`, flow name, and step index.

## 11.3 Flow editor UI

- **List view:** dense table (name, trigger, enabled, last run status, last run
  time in monospace). Status uses `--success` / `--danger` dots, not badges.
- **Editor view:** two panes.
  - **Left:** Monaco editing the TOML with schema validation and diagnostics.
  - **Right:** read-only timeline of steps generated from the Monaco content on
    save. Each step shows type, one-line summary, and an approval badge if
    confirmation is required. No drag-and-drop canvas.
- **Test panel:** "Run dry" button that validates and shows the resolved
  context, exact commands, and target paths, without executing.
- **Empty state:** "No flows yet. Create one from a template or write a flow
  file in `~/.config/intrepid/flows`." Templates are read-only until saved.
- **Command bar:** `flow new`, `flow run <name>`, `flow edit <name>`,
  `flow pause`, `flow resume`.

Frontend folder: `src/features/flows/` with `FlowList`, `FlowEditor`,
`FlowTimeline`, `FlowTestPanel`, `FlowTemplates`, `FlowStatusChip`.

## 11.4 Integration

- **Library:** `launch_app` references app ids. Link policy applies to
  `open_url`.
- **IDE:** `file_event` reuses the `notify` watcher. `write_file` scoped to
  registered workspaces.
- **Terminal:** `run_terminal` targets a named session, pre-fills the command
  on approval, matching the catalog's terminal hand-off pattern.
- **AI:** `ai_event` triggers react to assistant events. `ai_prompt` uses a
  restricted tool scope. The assistant can read flows via `list_flows` /
  `get_flow` and propose a new flow in chat, but cannot save, enable, or run it.
- **Catalog:** `catalog_install` produces the same command as the manual
  catalog.
- **Browser policy:** `open_url` passes through `HttpsGuard` and the active
  mode.
- **Command history:** every flow run is logged alongside manual commands.

## 11.5 Templates

Templates live in `assets/flow-templates/` (in the skill directory). Copy one
into `~/.config/intrepid/flows/` and edit. New flows start disabled and in
dry-run mode. Do not paste templates into this reference file.

## Rust module

`src-tauri/src/flows/`:

- `model.rs` — `Flow`, `Trigger`, `Action`, `FlowContext`. serde and
  `tauri-specta` derives.
- `engine.rs` — scheduler, trigger dispatcher, action executor.
- `triggers/` — `hotkey.rs`, `schedule.rs`, `app_event.rs`, `file_event.rs`,
  `command.rs`, `ai_event.rs`, `webhook.rs`.
- `actions/` — `launch.rs`, `terminal.rs`, `fs.rs`, `url.rs`, `notify.rs`,
  `ai.rs`, `catalog.rs`, `delay.rs`, `variable.rs`.
- `store.rs` — load/save/watch flow files.
- `commands.rs` — `list_flows`, `get_flow`, `save_flow`, `delete_flow`,
  `run_flow`, `dry_run_flow`, `pause_all_flows`, `resume_all_flows`,
  `get_flow_log`.
9. references/design-tokens.md
markdown
Copy
Download
# Intrepid — Design tokens

Every UI value in Intrepid comes from this file. No hard-coded colors, spacing,
font sizes, or radii anywhere else. If you need a new token, add it here first,
then use it.

## Palette — dark (default)

| Token | Value | Use |
|---|---|---|
| `--ink-900` | `#0F0F10` | App background |
| `--ink-850` | `#121214` | Sidebar / rail |
| `--ink-800` | `#17171A` | Raised surface, panels |
| `--ink-750` | `#1D1D21` | Hover surface |
| `--ink-700` | `#242429` | Active surface |
| `--line-subtle` | `#26262B` | Hairline borders |
| `--line-strong` | `#34343A` | Focused borders |
| `--text-primary` | `#ECEAE6` | Primary text |
| `--text-secondary` | `#9A9892` | Secondary text |
| `--text-muted` | `#6B6964` | Metadata, counts |
| `--accent` | `#C46A3A` | Ember orange — primary accent |
| `--accent-soft` | `#C46A3A22` | Accent tint for focus rings, active traces |
| `--danger` | `#B5483C` | Destructive actions |
| `--success` | `#5E8C61` | Policy status, VPN status, flow success |

## Palette — light

| Token | Value |
|---|---|
| `--ink-900` | `#F6F5F2` |
| `--ink-850` | `#F1EFEA` |
| `--ink-800` | `#EAE7E1` |
| `--ink-750` | `#E2DED6` |
| `--line-subtle` | `#D9D5CD` |
| `--line-strong` | `#C4BFB5` |
| `--text-primary` | `#1C1B18` |
| `--text-secondary` | `#5C5952` |
| `--text-muted` | `#8A857C` |
| `--accent` | `#A94F24` |
| `--accent-soft` | `#A94F2418` |

**Accent rationale:** Ember orange is warm, distinctive, and does not appear in
the default Tailwind/shadcn blue or purple range. Used sparingly: focus rings,
active-group trace, and primary buttons only.

## Type scale

| Token | Size / line height | Use |
|---|---|---|
| `--text-xs` | 12 / 16 | Metadata, counts, captions |
| `--text-sm` | 13 / 18 | Secondary UI, labels |
| `--text-base` | 15 / 22 | Primary UI, body |
| `--text-lg` | 18 / 24 | Section titles |
| `--text-xl` | 24 / 30 | View titles, not hero text |

## Fonts

- **UI sans:** Geist or Instrument Sans. Ship locally as `.woff2`. Not Inter.
- **Mono:** Geist Mono or JetBrains Mono. Ship locally.
- **Weights:** 400, 500. Avoid 600+ except small uppercase labels.
- **Letter-spacing:** `-0.01em` to `-0.02em` on 18px and 24px sizes.

## Spacing (4px grid)

`--space-1` 4px, `--space-2` 8px, `--space-3` 12px, `--space-4` 16px,
`--space-5` 20px, `--space-6` 24px, `--space-8` 32px, `--space-10` 40px,
`--space-12` 48px.

## Radii

- `--radius-sm` 6px — buttons, inputs.
- `--radius-md` 8px — panels, menus.
- `--radius-lg` 10px — modals, large surfaces.

App icons keep native shape with a 4px mask only if needed. No pills except
status chips.

## Depth and borders

- Depth from surface tone shifts, not shadows.
- 1px hairline borders via `--line-subtle`.
- Focused elements: `--line-strong` plus a 2px `--accent-soft` ring.
- Inner highlight on raised panels: `inset 0 1px 0 #FFFFFF08` (dark) /
  `inset 0 1px 0 #FFFFFF80` (light).

## Motion

- Hover / focus: 120ms `cubic-bezier(0.2, 0, 0, 1)`.
- Panel open / close: 200–240ms ease-out. Animate opacity and transform only.
- Respect `prefers-reduced-motion: reduce` — disable all non-essential motion.
- No spring physics. Subtle press-down `scale(0.985)` (80ms) on buttons.

## Icons

Lucide or Phosphor, 1.5px stroke, sizes 14 / 16 / 18 / 20. App icons as-is,
slightly rounded, no colored backing circles. No emoji as icons.

## Hard "no" list

- No purple-to-blue or pink gradients, no gradient text, no glowing neon borders.
- No glassmorphism blobs, orbs, or blurred decorative shapes.
- No emoji as icons or section decoration.
- No generic card grids with identical shadows, radii, and icon-in-a-circle.
- No oversized hero text, no "Welcome back!" copy, no lorem filler.
- No default Tailwind/shadcn look. No Inter on white with blue buttons.
- No excessive rounded corners, no heavy drop shadows.
- No bounce / spring animations on everything.

## Signature element

A thin ember-orange vertical trace (2px wide, 16–24px tall) marking the active
group in the left rail and the active workspace tab in the IDE. The only place
accent persists. A small monospace wordmark — `intrepid` in Geist Mono 13px,
letter-spaced `0.02em` — sits in the titlebar left, next to the window controls.

## Signature motion moments (only these)

- Command bar open: the active group's accent trace animates 16→24px over 120ms.
- Terminal focus: the terminal's top hairline shifts to `--accent-soft`.
- Catalog selection: detail pane fades in over 160ms.
- VPN connect: the VPN chip's dot pulses once (200ms) then rests.
- Flow run: the flow row shows a 1px accent progress line draining over the run.

## Monaco theme

The Intrepid Monaco theme is generated from the same CSS variables so the
editor tracks light/dark/auto and the accent automatically. Do not ship a
hard-coded Monaco theme JSON.
10. references/security-model.md
markdown
Copy
Download
# Intrepid — Security model

## General rules

- **No silent execution.** Every filesystem write, process spawn, AI tool call,
  or flow action requires explicit user approval unless it is allow-listed.
- **Validate every path and argument.** `validate_path(path, allowed_roots)`
  rejects traversal outside registered workspaces. `Command::new(program)
  .args(&[...])` — never a shell string.
- **Minimal Tauri capabilities.** Declare the exact permissions needed in
  `src-tauri/capabilities/*.json`. No `"permissions": ["*"]`.
- **No remote content in the main webview.** External content renders in a
  sandboxed webview with its own capability set.
- **Local-first.** No telemetry, no cloud sync, no required account. The only
  optional network calls are OpenRouter (user key) and catalog feeds.

## AI tool approval model

- Prompt shows the exact operation, target path or command, and offers
  `Allow once / Allow for this session / Deny`. Silence is never consent.
- The AI never silently changes browser policy, VPN state, or writes outside
  the active workspace.
- A tool call that fails approval returns an error the assistant can respond
  to; it is not retried silently.

## Catalog gate

- The catalog produces commands. It never executes them.
- Hooks, MCP servers, and mods require scrolling through the component content
  and checking "I have reviewed this component" before the install command is
  shown.
- All URLs pass through `HttpsGuard`. All paths are validated against the
  provider's declared `source` / `repo` fields.

## VPN key storage

- WireGuard private keys live in the OS credential vault via the `keyring`
  crate. They are never stored in SQLite, logs, or export files.
- No kill switch is claimed unless the user enables a system firewall rule
  explicitly.

## Strict browser policy

- Opt-in. Requires admin.
- Always writes a restore script (`brave-policy-restore.ps1`) to the app data
  folder before applying anything.
- One-click rollback in Settings.
- Documented emergency-disable method in the README.

## Flow execution

- A flow is code. Treat a flow file like a shell script.
- Never execute a flow automatically on first import. The user must enable it.
- `run_terminal` and `write_file` are blocked unless the flow declares them and
  the user either allow-lists the exact command/path or approves the run.
- Webhook triggers bind to `127.0.0.1` only, require a per-flow token, and are
  off by default.
- The AI cannot save, enable, or run a flow without the user acting in the UI.
- Flows run inside the Intrepid process. Closing Intrepid stops all flows.
  There is no separate background service.
- Auto-disable after three consecutive errors. Notify with the exact error.

## Honesty notes (must appear in the README)

- **VPN:** no server fleet, does not replace a paid VPN service, free public
  nodes vary in speed and reliability, no kill switch unless the user opts in.
- **YouTube:** ad blocking is `adblock-rust` + Brave Shields, not a Premium
  bypass. Do not forge credentials.
- **Tor:** Tor routing is a proxy, not Tor Browser. Repeat Brave's own caveat.
- **Fingerprinting noise:** opt-in and may break site functionality. A port of
  the Farbling pattern, not a guarantee of anonymity.
- **AI tool calls:** every write, spawn, and URL requires approval and passes
  through validation.
- **Catalog:** produces commands only. Installs of hooks, MCP servers, and mods
  require explicit review.
- **Flows:** a flow is code. Never auto-enabled on import. `run_terminal` and
  `write_file` are gated. Webhooks are local-only and off by default.
- **Strict browser policy:** opt-in, requires admin, always writes a restore
  script, ships a one-click rollback and documented emergency disable.
11. references/milestones.md
markdown
Copy
Download
# Intrepid — Milestones

Work in milestones. After each milestone, stop and summarize what works and
what is next. Wait for confirmation before starting the next.

## Table

| # | Name | Definition of done | Depends on |
|---|---|---|---|
| 1 | Shell and library | Tauri scaffold, design tokens, SQLite, app discovery, search, launch, tray, single instance. Per-app link policy schema reserved. | — |
| 2 | Policy and player | Brave detection, Soft and Guard modes, YouTube app-mode player (basic), now-playing strip. | 1 |
| 3 | IDE | Monaco, file explorer, workspace model, search, git status. | 1 |
| 4 | Terminal | portable-pty + xterm.js, PTY commands, multiple sessions, terminal panel. | 1 |
| 5 | AI | Provider abstraction, local Ollama, OpenRouter streaming, tool registry, approval UI. | 3, 4 |
| 6a | Core tools | Clipboard, snippets, notes, tokens, process inspector, command history. Performance pass. Cross-platform stubs. | 1 |
| 6b | Productivity Catalog | `CatalogProvider` trait, aitmpl sync/search/detail with security gate, OSA feed parser, context-aware suggestions, terminal hand-off, offline. | 1, 6a |
| 7a | VPN | WireGuard / boringtun client, profile import, keyring key storage, status chip. | 2 |
| 7b | YouTube ad blocking | `adblock-rust` SOCKS5 proxy, filter-list management, filter-status UI, YouTube cosmetic filters. | 2 |
| 7c | Per-app link routing + HttpsGuard | Link policy evaluation, `HttpsGuard` validator. | 1, 6b |
| 7d | Tor, fingerprint noise, session-only | Private sessions, markdown preview noise, session-only assistant storage. | 5, 6a |
| 8a | Flows — model + store | Flow model, store, validation, Tauri commands, list view, dry-run engine. No triggers or actions execute yet. | 1 |
| 8b | Flows — simple triggers | hotkey, command, schedule. Actions: launch_app, open_url, notify, delay, set_variable. | 8a, 1, 2 |
| 8c | Flows — events + gated actions | file_event, app_event, ai_event. Terminal, filesystem, and AI actions with approval gates. Editor timeline. | 8b, 3, 4, 5 |
| 8d | Flows — polish | Webhook trigger, templates, audit-log integration, pause-all kill switch, auto-disable. | 8c, 6a |

## Shipping order

- Ship 7a and 7c first — no dependency on AI or catalog, immediate value.
- 7b follows Milestone 2.
- 7d is a polish layer.
- Ship 8a and 8b as a usable "simple automations" layer. 8c is where flows
  become powerful and where the security review must be strictest. 8d is polish
  and hardening.

## Per-milestone protocol

1. Read this file and the relevant `features-*.md` reference.
2. Implement the milestone scope only. Do not start N+1.
3. Run `python scripts/check-milestone-deps.py --current <N>`.
4. Run `node scripts/validate-tokens.mjs src/` for any UI work.
5. Read `references/readiness-checklist.md`.
6. Summarize what works, what is stubbed, and what is next.
7. Wait for confirmation before starting the next milestone.
12. references/readiness-checklist.md
markdown
Copy
Download
# Intrepid — Readiness checklist

Run through this before declaring a milestone or feature complete.

## Universal

- [ ] The scope matches `references/milestones.md` for this milestone. No scope
      creep into N+1.
- [ ] Every Tauri command returns `Result<T, E>` with a user-facing `message`,
      `kind`, and optional `suggestion`. No `unwrap()` on user input.
- [ ] Every filesystem path goes through `validate_path(path, allowed_roots)`.
- [ ] Every process spawn uses an explicit argument vector. No shell strings.
- [ ] `tauri-specta` regenerated. TS types match the Rust signatures.
- [ ] No telemetry. No cloud sync. No required account.
- [ ] No `"permissions": ["*"]` in `src-tauri/capabilities/`.

## UI-specific

- [ ] `node scripts/validate-tokens.mjs src/` passes.
- [ ] Light, dark, and auto themes both look correct.
- [ ] WCAG AA contrast on all text and interactive elements.
- [ ] Every interactive element has a visible focus state.
- [ ] `prefers-reduced-motion: reduce` disables non-essential motion.
- [ ] Command bar shortcuts work: `/`, `Ctrl+K`, arrows, `Enter`, `Tab`.
- [ ] Empty states are short, useful, and plain-voiced.

## Feature-specific

### App library
- [ ] Icons are cached on disk and reused.
- [ ] Grid lazy-loads; launch does not block the UI.

### Browser policy
- [ ] Guard mode reads the watchlist from SQLite, not from a hard-coded list.
- [ ] Strict mode writes `brave-policy-restore.ps1` before applying anything.
- [ ] Emergency disable is documented in the README.

### YouTube player
- [ ] The dedicated `--user-data-dir` is used. No shared profile.
- [ ] Reopening an existing window focuses it instead of spawning a duplicate.
- [ ] UI copy says "Ad-free playback · Brave Shields + Intrepid filters." Not
      "Premium bypass."

### IDE
- [ ] File operations are scoped to the workspace root.
- [ ] Monaco theme is generated from CSS variables, not hard-coded.
- [ ] Markdown preview is sandboxed with its own capability set.

### Terminal
- [ ] PTY generation IDs guard against stale output after respawn.
- [ ] I/O is batched (16ms coalescing). No per-keystroke IPC.
- [ ] Terminal capability is scoped to the four PTY commands.

### AI assistant
- [ ] Every tool call renders an approval prompt (`Allow once / session / deny`)
      unless the tool is in the allow-list.
- [ ] Streaming updates incrementally. No blocking main thread.
- [ ] Conversation storage is local-only; export and session-only mode work.

### Catalog
- [ ] Hooks, MCP servers, and mods require the "I have reviewed this component"
      gate before the install command is shown.
- [ ] aitmpl catalog works offline after first sync.
- [ ] Every outbound URL passes through `HttpsGuard`.

### VPN
- [ ] Private key lives in the OS credential vault. Nothing in SQLite.
- [ ] Export/import skips key material.
- [ ] UI states that public nodes vary; no kill switch claim unless opted in.

### Flows
- [ ] New flows start disabled and in dry-run mode.
- [ ] `run_terminal` and `write_file` require an allow-list entry or approval.
- [ ] Auto-disable after three consecutive errors with a notification.
- [ ] Pause-all kill switch works from both tray and Settings.
- [ ] Webhooks are off by default, bound to `127.0.0.1`, require a token.
- [ ] The AI can read flows but cannot save, enable, or run them.

## Documentation

- [ ] README lists setup, build, architecture, and the honesty notes from
      `references/security-model.md`.
- [ ] Threat model section names every approval gate and every known limitation.
- [ ] Emergency disable procedure for Strict browser policy is documented.
13. scripts/validate-tokens.mjs
javascript
Copy
Download
#!/usr/bin/env node
// scripts/validate-tokens.mjs
//
// Fails if it finds hard-coded hex colors, raw pixel font sizes, or raw pixel
// border radii in the frontend source outside of the token definition files.
//
// Usage:
//   node scripts/validate-tokens.mjs src/
//   node scripts/validate-tokens.mjs src/ --json
//
// Exit codes:
//   0 — no violations
//   1 — violations found
//   2 — argument or filesystem error

import { readdir, readFile, stat } from 'node:fs/promises';
import { join, extname, relative } from 'node:path';

const args = process.argv.slice(2);
const ROOT = args.find((a) => !a.startsWith('--')) || 'src';
const JSON_OUT = args.includes('--json');

// Files allowed to define raw token values. Everything else must use var(--…).
const TOKEN_FILES = new Set([
  'src/styles/tokens.css',
  'src/styles/tokens.ts',
  'src/ui/tokens.css',
  'src/ui/tokens.ts',
  'src/features/tools/tokens.ts',
]);

const EXTENSIONS = new Set(['.tsx', '.ts', '.css', '.jsx', '.js']);

const SKIP_DIRS = new Set([
  'node_modules', 'dist', '.vite', 'coverage', '.next', '.turbo',
]);

const RULES = [
  {
    name: 'hex-color',
    pattern: /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g,
    message:
      'Hard-coded hex color. Use a var(--…) token from references/design-tokens.md.',
  },
  {
    name: 'raw-font-size',
    pattern: /font-size\s*:\s*\d+(?:\.\d+)?px/g,
    message:
      'Hard-coded pixel font size. Use var(--text-…) from the type scale.',
  },
  {
    name: 'raw-radius',
    pattern: /border-radius\s*:\s*\d+(?:\.\d+)?px/g,
    message:
      'Hard-coded border radius. Use var(--radius-…) from the token set.',
  },
  {
    name: 'raw-color',
    pattern: /\b(?:color|background|background-color|border-color|outline-color)\s*:\s*(?!var\(|inherit|transparent|currentColor|none)[a-zA-Z]+/g,
    message:
      'Named color used instead of a token. Use var(--…) from the palette.',
  },
];

function isSkipped(path) {
  const parts = path.split(/[\\/]/);
  return parts.some((p) => SKIP_DIRS.has(p));
}

async function walk(dir, results = []) {
  const entries = await readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (isSkipped(full)) continue;
    if (entry.isDirectory()) {
      await walk(full, results);
    } else if (EXTENSIONS.has(extname(entry.name))) {
      results.push(full);
    }
  }
  return results;
}

function scanFile(contents) {
  const violations = [];
  const lines = contents.split('\n');
  lines.forEach((line, i) => {
    for (const rule of RULES) {
      rule.pattern.lastIndex = 0;
      let match;
      while ((match = rule.pattern.exec(line)) !== null) {
        violations.push({
          rule: rule.name,
          line: i + 1,
          column: match.index + 1,
          snippet: line.trim().slice(0, 120),
          message: rule.message,
        });
      }
    }
  });
  return violations;
}

async function main() {
  let rootStat;
  try {
    rootStat = await stat(ROOT);
  } catch {
    console.error(`error: cannot stat root "${ROOT}"`);
    process.exit(2);
  }
  if (!rootStat.isDirectory()) {
    console.error(`error: "${ROOT}" is not a directory`);
    process.exit(2);
  }

  const files = await walk(ROOT);
  const all = [];

  for (const file of files) {
    const rel = relative(process.cwd(), file).replace(/\\/g, '/');
    if (TOKEN_FILES.has(rel)) continue;
    const contents = await readFile(file, 'utf8');
    const violations = scanFile(contents);
    for (const v of violations) {
      all.push({ file: rel, ...v });
    }
  }

  if (JSON_OUT) {
    console.log(JSON.stringify(all, null, 2));
  } else if (all.length === 0) {
    console.log(`ok: no token violations in ${files.length} files`);
  } else {
    for (const v of all) {
      console.error(`${v.file}:${v.line}:${v.column} [${v.rule}] ${v.message}`);
      console.error(`  ${v.snippet}`);
    }
    console.error(`\n${all.length} violation(s) in ${files.length} files`);
  }

  process.exit(all.length === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(2);
});
14. scripts/check-milestone-deps.py
python
Copy
Download
#!/usr/bin/env python3
"""scripts/check-milestone-deps.py

Parses references/milestones.md and validates that every declared dependency
for the requested milestone is marked complete in SKILL.md metadata.

Usage:
    python scripts/check-milestone-deps.py --current 6b
    python scripts/check-milestone-deps.py --current 8c --skill-path ./intrepid-project

Exit codes:
    0 — all dependencies satisfied (or milestone has none)
    1 — a dependency is missing or still open
    2 — parse error or bad argument
"""

from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

MILESTONES_TABLE_RE = re.compile(
    r"^\|\s*(\d+[a-z]?)\s*\|\s*([^|]+?)\s*\|\s*[^|]*\|\s*([^|]+?)\s*\|",
    re.MULTILINE,
)
FRONTMATTER_RE = re.compile(r"^---\n(.*?)\n---", re.DOTALL)
METADATA_MILESTONES_RE = re.compile(r"milestones\s*:\s*\"?([^\n\"]+)\"?")
MILESTONE_TOKEN_RE = re.compile(r"\d+[a-z]?")


def parse_milestones_table(text: str) -> dict[str, list[str]]:
    """Return {milestone_id: [dep, dep, ...]}."""
    deps: dict[str, list[str]] = {}
    for match in MILESTONES_TABLE_RE.finditer(text):
        milestone_id = match.group(1).strip()
        depends_on_raw = match.group(3).strip()
        if depends_on_raw in {"—", "-", "", "n/a"}:
            deps[milestone_id] = []
            continue
        dep_ids = MILESTONE_TOKEN_RE.findall(depends_on_raw)
        deps[milestone_id] = dep_ids
    return deps


def parse_frontmatter_completed(skill_md: str) -> set[str]:
    """Return the set of milestones the frontmatter says are done.

    Convention: metadata.milestones lists the *current* milestone and everything
    before it. For example "1-6a" means milestones 1, 2, 3, 4, 5, 6a are done.
    """
    fm = FRONTMATTER_RE.search(skill_md)
    if not fm:
        raise SystemExit("error: no frontmatter in SKILL.md")
    body = fm.group(1)
    match = METADATA_MILESTONES_RE.search(body)
    if not match:
        return set()
    raw = match.group(1).strip()
    return expand_range(raw)


def expand_range(raw: str) -> set[str]:
    """Expand '1-6a' or '1,2,3' or '8a-8d' into a set of milestone ids."""
    completed: set[str] = set()
    for part in re.split(r"\s*,\s*", raw):
        if "-" in part:
            start, end = part.split("-", 1)
            completed.update(expand_span(start.strip(), end.strip()))
        elif part.strip():
            completed.add(part.strip())
    return completed


def expand_span(start: str, end: str) -> list[str]:
    """Expand a span like '1'..'6a' or '8a'..'8d'."""
    start_num, start_letter = split_id(start)
    end_num, end_letter = split_id(end)
    result: list[str] = []
    num = start_num
    letter = start_letter
    while True:
        current = f"{num}{letter}" if letter else str(num)
        result.append(current)
        if num == end_num and (
            letter == end_letter or (not letter and not end_letter)
        ):
            break
        if letter and end_letter:
            if letter < end_letter:
                letter = chr(ord(letter) + 1)
            else:
                num += 1
                letter = "a" if end_letter else ""
        else:
            num += 1
            letter = ""
    return result


def split_id(mid: str) -> tuple[int, str]:
    match = re.match(r"(\d+)([a-z]?)$", mid)
    if not match:
        raise SystemExit(f"error: bad milestone id '{mid}'")
    return int(match.group(1)), match.group(2)


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--current", required=True, help="Milestone to check, e.g. 6b")
    parser.add_argument(
        "--skill-path",
        default=".",
        help="Directory containing SKILL.md and references/ (default: current dir)",
    )
    args = parser.parse_args()

    skill_dir = Path(args.skill_path)
    try:
        milestones_md = (skill_dir / "references" / "milestones.md").read_text(
            encoding="utf-8"
        )
        skill_md = (skill_dir / "SKILL.md").read_text(encoding="utf-8")
    except FileNotFoundError as err:
        print(f"error: {err}", file=sys.stderr)
        return 2

    deps = parse_milestones_table(milestones_md)
    current = args.current.strip()

    if current not in deps:
        print(f"error: milestone '{current}' not in milestones table", file=sys.stderr)
        return 2

    completed = parse_frontmatter_completed(skill_md)
    required = deps[current]

    missing = [d for d in required if d not in completed]
    if missing:
        print(
            f"blocked: milestone {current} requires {required}, "
            f"missing: {missing}",
            file=sys.stderr,
        )
        return 1

    print(f"ok: milestone {current} dependencies satisfied ({required or 'none'})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
15. assets/flow-templates/save-and-typecheck.flow
toml
Copy
Download
name = "Save and typecheck"
description = "Run tsc --noEmit when a .ts file changes in the active workspace"
enabled = false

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
requires_approval = false
16. assets/flow-templates/morning-work.flow
toml
Copy
Download
name = "Morning work"
description = "Every weekday at 9:00, launch the Work group and open the catalog"
enabled = false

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
17. assets/flow-templates/ai-done-log.flow
toml
Copy
Download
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
18. Validation loop
Before shipping the skill, run four checks.

Check 1 — Lint the skill directory
bash
Copy
Download
# If you have skills-ref or a compatible linter:
skills-ref validate ./intrepid-project
Frontmatter, naming rules, and directory match must all pass.

Check 2 — Activation test
For each query, record whether the skill should trigger and which reference
file should load first. If the skill does not trigger on a "yes" row, the
description is too weak — add the missing terms to the frontmatter description.

Query Should trigger? First reference
"Scaffold the Tauri project and implement Milestone 1" Yes milestones.md then architecture.md
"Design the VPN status chip" Yes design-tokens.md then features-brave-utilities.md
"Write a React component for the settings page" No (generic React) —
"Implement the adblock SOCKS5 proxy for the YouTube player" Yes features-brave-utilities.md
"Review the flow approval model for security holes" Yes security-model.md then features-flows.md
"Add dark mode to this button" No (generic UI) —
"Plan Milestone 8c" Yes milestones.md then features-flows.md
Check 3 — Stranger read
Temporarily remove all reference files. Read SKILL.md on its own. Can you
answer these three questions from the body alone?

What is the project?

What must never be violated?

Where do I look next?

If any answer is "no," the routing table or invariants section is incomplete.

Check 4 — Scripts run
bash
Copy
Download
node scripts/validate-tokens.mjs src/ --json | head
python scripts/check-milestone-deps.py --current 6b
Both must return exit code 0 on a clean project (or 1 with a clear list on a
dirty one). Neither may crash.

