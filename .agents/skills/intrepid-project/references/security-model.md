# Intrepid — Security model

## General rules

- **No silent execution.** Every filesystem write, process spawn, AI tool call,
  or flow action requires explicit user approval unless it is allow-listed.
- **Validate every path and argument.** `validate_path(path, allowed_roots)`
  rejects traversal outside registered workspaces. `Command::new(program).args(&[...])` — never a shell string.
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
