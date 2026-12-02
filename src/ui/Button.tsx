import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "ghost" | "surface" | "accent" | "danger";
  size?: "sm" | "md";
  children: ReactNode;
}

export function Button({
  variant = "surface",
  size = "md",
  style,
  children,
  ...rest
}: ButtonProps) {
  const height = size === "sm" ? "28px" : "32px";
  const padding = size === "sm" ? "0 var(--space-3)" : "0 var(--space-4)";

  const palette = {
    ghost: {
      background: "transparent",
      border: "var(--border-width) solid transparent",
      color: "var(--text-secondary)",
    },
    surface: {
      background: "var(--bg-surface)",
      border: "var(--border-width) solid var(--border-default)",
      color: "var(--text-primary)",
    },
    accent: {
      background: "var(--accent-default)",
      border: "var(--border-width) solid transparent",
      color: "var(--text-on-accent)",
    },
    danger: {
      background: "transparent",
      border: "var(--border-width) solid var(--status-danger)",
      color: "var(--status-danger)",
    },
  }[variant];

  return (
    <button
      {...rest}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "var(--space-2)",
        height,
        padding,
        borderRadius: "var(--radius-sm)",
        fontSize: "var(--text-sm)",
        fontWeight: "var(--weight-medium)",
        transition:
          "background-color var(--motion-fast) var(--ease-out), transform var(--motion-instant) var(--ease-out)",
        ...palette,
        ...style,
      }}
    >
      {children}
    </button>
  );
}
