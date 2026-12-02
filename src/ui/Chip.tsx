import type { ReactNode } from "react";

interface ChipProps {
  tone?: "neutral" | "success" | "warning" | "danger";
  onClick?: () => void;
  children: ReactNode;
}

export function Chip({ tone = "neutral", onClick, children }: ChipProps) {
  const dotColor = {
    neutral: "var(--text-tertiary)",
    success: "var(--status-success)",
    warning: "var(--status-warning)",
    danger: "var(--status-danger)",
  }[tone];

  const Tag = onClick ? "button" : "span";

  return (
    <Tag
      type={onClick ? "button" : undefined}
      onClick={onClick}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: "var(--space-2)",
        height: "24px",
        padding: "0 var(--space-3)",
        borderRadius: "var(--radius-sm)",
        border: "var(--border-width) solid var(--border-subtle)",
        background: "var(--bg-surface)",
        color: "var(--text-secondary)",
        fontSize: "var(--text-xs)",
        fontWeight: "var(--weight-medium)",
        cursor: onClick ? "pointer" : "default",
        transition: "background-color var(--motion-fast) var(--ease-out)",
      }}
    >
      <span
        aria-hidden
        style={{
          width: "6px",
          height: "6px",
          borderRadius: "var(--radius-full)",
          background: dotColor,
        }}
      />
      {children}
    </Tag>
  );
}
