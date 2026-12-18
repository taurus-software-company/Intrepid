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

- [ ] `node .agents/skills/intrepid-project/scripts/validate-tokens.mjs src/` passes.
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
