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
3. Run `py .agents/skills/intrepid-project/scripts/check-milestone-deps.py --current <N> --skill-path .agents/skills/intrepid-project`.
4. Run `node .agents/skills/intrepid-project/scripts/validate-tokens.mjs src/` for any UI work.
5. Read `references/readiness-checklist.md`.
6. Summarize what works, what is stubbed, and what is next.
7. Wait for confirmation before starting the next milestone.
