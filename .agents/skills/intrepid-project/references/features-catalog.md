# Intrepid — Productivity Catalog

A unified, searchable catalog browser docked in the IDE and reachable from the command bar. Two read-only external providers behind a single Rust trait.

## Source A — OpenSourceAlternative.to

A curated directory of 500+ open-source alternatives to proprietary software.

**No stable public JSON API.** Strategies, in order of preference:

1. **User-supplied feed (default):** user pastes a JSON export or a URL to a self-hosted mirror. Parsed locally. Fully open, no scraping.
2. **Read-only HTML adapter (optional):** narrow, versioned HTML parser against public search and category pages. Isolated behind the `CatalogProvider` trait. A layout change produces a clear "provider unavailable" message, not a crash.
3. **No scraping fallback:** a short empty state with a link to the directory and an explanation.

Each result carries: name, description, proprietary alternative, license, category, GitHub stars (if present), repository URL, and an "open in terminal" action that opens Brave or `cd`s into a cloned repo.

## Source B — aitmpl.com (Claude Code Templates)

An open-source catalog of ~2,000 Claude Code components (agents, commands, skills, hooks, MCP servers, settings, loops, mods). Publishes a **static JSON API** under `/api/v1/`, no key, no rate limit beyond CDN caching.

**Sync model:**

1. Poll `https://www.aitmpl.com/api/v1/version.json`.
2. Compare the `sha256` field with the cached value.
3. If it changed, fetch `catalog.json` (or per-type files like `catalog/agents.json`) and update the SQLite cache.
4. Cache is browsable offline after first sync.

**Detail pane:** fetches `component-content/{type}/{category}/{name}.json`, shows the full file content, the exact `npx claude-code-templates@latest` install command, and a license badge.

**Security gate:** hooks, MCP servers, and mods execute code with local permissions. For these types, the install button is disabled until the user scrolls through the component content and checks "I have reviewed this component." The install command is shown in a monospace block and must be run via the terminal with a single click — **never executed silently.**

## Cross-source behavior

- **One search box, two providers.** Results grouped under two muted section headers: "Open source alternatives" and "AI coding templates."
- **Context-aware suggestions.** When the workspace has `package.json`, `Cargo.toml`, or `pyproject.toml`, the catalog surfaces relevant templates on open. Labeled "Suggested for this workspace." Never auto-installed.
- **Terminal hand-off.** Every install or clone action produces a terminal command. The terminal receives it as a pre-filled line, focused and ready. The user presses Enter.
- **HTTPS guard** (see `features-brave-utilities.md`, section 10.4): every URL from the catalog passes through `HttpsGuard` before it reaches the terminal or Brave.
- **Offline-first.** aitmpl cached and browsable offline. OSA cached per query with a short TTL and degrades to a clear empty state.

## Rust module

`src-tauri/src/catalog/`:

- `provider.rs` — `CatalogProvider` trait: `search(query, filters) -> Vec<CatalogItem>`, `get_detail(id) -> CatalogItemDetail`, `sync() -> SyncResult`.
- `aitmpl.rs` — static JSON API client, `sha256` polling, SQLite cache.
- `osa.rs` — feed parser + optional HTML adapter.
- `cache.rs` — cache tables and TTL logic.

## Rules

- The catalog produces commands. It never executes them.
- All paths and URLs are validated against the provider's declared `source` / `repo` fields before display.
- DTOs go through `tauri-specta` so the TS types track the Rust structs.
