import { Minus, Square, X } from "lucide-react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import type { ReactNode } from "react";

interface TitlebarProps {
  rightSlot?: ReactNode;
}

export function Titlebar({ rightSlot }: TitlebarProps) {
  const minimize = () => {
    void getCurrentWindow().minimize();
  };
  const toggleMaximize = () => {
    void getCurrentWindow().toggleMaximize();
  };
  const close = () => {
    void getCurrentWindow().close();
  };

  return (
    <header
      data-tauri-drag-region
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        height: "var(--size-titlebar)",
        padding: "0 var(--space-3) 0 var(--space-4)",
        background: "var(--bg-sidebar)",
        borderBottom: "var(--border-width) solid var(--border-subtle)",
        flexShrink: 0,
      }}
    >
      <div
        data-tauri-drag-region
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-3)",
        }}
      >
        <span
          className="mono"
          style={{
            fontSize: "var(--text-xs)",
            fontWeight: "var(--weight-semibold)",
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "var(--text-primary)",
          }}
        >
          intrepid
        </span>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
        {rightSlot}
        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-1)" }}>
          <WindowButton label="Minimize" onClick={minimize}>
            <Minus size={14} strokeWidth={1.5} />
          </WindowButton>
          <WindowButton label="Maximize" onClick={toggleMaximize}>
            <Square size={12} strokeWidth={1.5} />
          </WindowButton>
          <WindowButton label="Close" onClick={close}>
            <X size={14} strokeWidth={1.5} />
          </WindowButton>
        </div>
      </div>
    </header>
  );
}

function WindowButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        width: "28px",
        height: "24px",
        borderRadius: "var(--radius-xs)",
        color: "var(--text-secondary)",
      }}
    >
      {children}
    </button>
  );
}
