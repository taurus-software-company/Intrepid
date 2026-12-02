import { Search } from "lucide-react";
import type { RefObject } from "react";

interface CommandBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmitFirst: () => void;
  inputRef: RefObject<HTMLInputElement | null>;
}

export function CommandBar({
  query,
  onQueryChange,
  onSubmitFirst,
  inputRef,
}: CommandBarProps) {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--space-3)",
        width: "100%",
        maxWidth: "var(--size-command-bar)",
        height: "var(--size-row)",
        padding: "0 var(--space-4)",
        background: "var(--bg-surface)",
        border: "var(--border-width) solid var(--border-default)",
        borderRadius: "var(--radius-md)",
      }}
    >
      <Search size={16} strokeWidth={1.5} style={{ color: "var(--text-tertiary)", flexShrink: 0 }} />
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            onSubmitFirst();
          }
        }}
        placeholder="Search apps, paste a YouTube URL, or run a command..."
        style={{
          flex: 1,
          minWidth: 0,
          background: "transparent",
          border: "none",
          outline: "none",
          fontSize: "var(--text-md)",
          lineHeight: "var(--lh-md)",
          color: "var(--text-primary)",
        }}
      />
      <kbd
        className="mono"
        style={{
          fontSize: "var(--text-2xs)",
          color: "var(--text-tertiary)",
          padding: "2px var(--space-2)",
          borderRadius: "var(--radius-xs)",
          border: "var(--border-width) solid var(--border-subtle)",
          background: "var(--bg-raised)",
        }}
      >
        /
      </kbd>
    </div>
  );
}
