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
  milestones: "0"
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

Run `node .agents/skills/intrepid-project/scripts/validate-tokens.mjs src/`. If it fails, fix the violations.
Do not suppress the script and do not add exceptions to it without updating
`references/design-tokens.md` first.

## Before declaring a milestone complete

Run `py .agents/skills/intrepid-project/scripts/check-milestone-deps.py --current <N> --skill-path .agents/skills/intrepid-project` and read
`references/readiness-checklist.md`. Then summarize what works and what is
next, and wait for confirmation before starting the next milestone.
