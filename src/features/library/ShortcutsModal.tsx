import { X } from "lucide-react";
import { Button } from "@/ui/Button";

interface ShortcutsModalProps {
  open: boolean;
  hotkey: string;
  onClose: () => void;
}

const SHORTCUTS: Array<{ keys: string; description: string }> = [
  { keys: "/", description: "Focus command bar" },
  { keys: "Ctrl+K", description: "Open quick actions for selected app" },
  { keys: "Ctrl+I", description: "Open Automated AI Desktop Helper" },
  { keys: "Ctrl+J", description: "Toggle Quick Notes scratchpad" },
  { keys: "Ctrl+Shift+P", description: "Open Process Manager" },
  { keys: "N", description: "Add new application or Brave web link" },
  { keys: "Tab / Shift+Tab", description: "Cycle through groups" },
  { keys: "Arrow keys", description: "Navigate applications" },
  { keys: "Enter", description: "Launch selected app or run command" },
  { keys: ">", description: "Run launcher, timer, password, UUID, or system commands" },
  { keys: "?", description: "Search Brave directly from command bar" },
  { keys: "timer 5m", description: "Start countdown focus timer (s / m / h)" },
  { keys: "b64 / len", description: "Inline Base64, URL encode/decode, or text length" },
  { keys: "F1", description: "Open this shortcuts reference" },
  { keys: "Esc", description: "Close modal or clear search" },
];

export function ShortcutsModal({ open, hotkey, onClose }: ShortcutsModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-label="Keyboard shortcuts"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "var(--bg-scrim)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 60,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "420px",
          background: "var(--bg-surface)",
          border: "var(--border-width) solid var(--border-default)",
          borderRadius: "var(--radius-md)",
          padding: "var(--space-6)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-4)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-md)", fontWeight: "var(--weight-semibold)" }}>
            Keyboard shortcuts
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close shortcuts">
            <X size={16} strokeWidth={1.5} />
          </Button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
          <ShortcutRow keys={hotkey} description="Toggle Intrepid window globally" />
          {SHORTCUTS.map((s) => (
            <ShortcutRow key={s.keys} keys={s.keys} description={s.description} />
          ))}
        </div>
      </div>
    </div>
  );
}

function ShortcutRow({ keys, description }: { keys: string; description: string }) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "var(--space-3)",
        padding: "var(--space-1) 0",
        borderBottom: "var(--border-width) solid var(--border-subtle)",
      }}
    >
      <span style={{ fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
        {description}
      </span>
      <kbd
        className="mono"
        style={{
          fontSize: "var(--text-2xs)",
          color: "var(--text-primary)",
          padding: "2px var(--space-2)",
          borderRadius: "var(--radius-xs)",
          border: "var(--border-width) solid var(--border-default)",
          background: "var(--bg-raised)",
          whiteSpace: "nowrap",
        }}
      >
        {keys}
      </kbd>
    </div>
  );
}
