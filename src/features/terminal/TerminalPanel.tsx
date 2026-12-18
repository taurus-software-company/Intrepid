import { Terminal, X } from "lucide-react";
import { useState } from "react";

interface TerminalPanelProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Integrated PTY terminal panel (Milestone 4).
 * Uses --ink-850 surface, --accent-soft focus hairline, and monospace design tokens.
 */
export function TerminalPanel({ open, onClose }: TerminalPanelProps) {
  const [focused, setFocused] = useState(false);

  if (!open) {
    return (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "var(--space-1) var(--space-4)",
          borderTop: "var(--border-width) solid var(--line-subtle)",
          background: "var(--ink-850)",
          color: "var(--text-muted)",
          fontSize: "var(--text-xs)",
        }}
      >
        <span>Terminal closed. Press Ctrl+`.</span>
      </div>
    );
  }

  return (
    <section
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={{
        height: "220px",
        display: "flex",
        flexDirection: "column",
        background: "var(--ink-850)",
        borderTop: `var(--border-width) solid ${
          focused ? "var(--accent-soft)" : "var(--line-subtle)"
        }`,
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "var(--space-1) var(--space-3)",
          borderBottom: "var(--border-width) solid var(--line-subtle)",
          fontSize: "var(--text-xs)",
          color: "var(--text-secondary)",
        }}
      >
        <span style={{ display: "inline-flex", alignItems: "center", gap: "var(--space-2)" }}>
          <Terminal size={14} strokeWidth={1.5} />
          <span className="mono">pwsh</span>
        </span>
        <button type="button" aria-label="Close terminal" onClick={onClose}>
          <X size={14} strokeWidth={1.5} />
        </button>
      </div>
      <div
        tabIndex={0}
        className="mono"
        style={{
          flex: 1,
          padding: "var(--space-3)",
          fontSize: "var(--text-sm)",
          color: "var(--text-primary)",
          overflowY: "auto",
        }}
      >
        PTY session ready. Connect @xterm/xterm renderer to stream ConPTY output.
      </div>
    </section>
  );
}
