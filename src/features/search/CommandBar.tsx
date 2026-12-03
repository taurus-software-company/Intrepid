import { Calculator, FolderOpen, Globe, Search, Terminal } from "lucide-react";
import type { RefObject } from "react";
import type { LauncherCommand } from "@/lib/commandParser";

interface CommandBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmitFirst: () => void;
  inputRef: RefObject<HTMLInputElement>;
  mathResult: string | null;
  copiedMath: boolean;
  onCopyMath: () => void;
  matchedCommands: LauncherCommand[];
  onRunCommand: (id: LauncherCommand["id"]) => void;
  braveSearchQuery: string | null;
  onBraveSearch: (q: string) => void;
  localPath: string | null;
  onOpenPath: (path: string) => void;
}

export function CommandBar({
  query,
  onQueryChange,
  onSubmitFirst,
  inputRef,
  mathResult,
  copiedMath,
  onCopyMath,
  matchedCommands,
  onRunCommand,
  braveSearchQuery,
  onBraveSearch,
  localPath,
  onOpenPath,
}: CommandBarProps) {
  const showDropdown =
    mathResult !== null ||
    matchedCommands.length > 0 ||
    braveSearchQuery !== null ||
    localPath !== null;

  return (
    <div style={{ position: "relative", width: "100%", maxWidth: "var(--size-command-bar)" }}>
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--space-3)",
          width: "100%",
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
          placeholder="Search apps, math (24*8), >command, ?web search, or URL..."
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

      {showDropdown && (
        <div
          style={{
            position: "absolute",
            top: "calc(100% + var(--space-2))",
            left: 0,
            right: 0,
            background: "var(--bg-surface)",
            border: "var(--border-width) solid var(--border-default)",
            borderRadius: "var(--radius-md)",
            padding: "var(--space-2)",
            display: "flex",
            flexDirection: "column",
            gap: "var(--space-1)",
            zIndex: 40,
          }}
        >
          {mathResult !== null && (
            <button
              type="button"
              onClick={onCopyMath}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "var(--space-2) var(--space-3)",
                borderRadius: "var(--radius-sm)",
                background: "var(--bg-raised)",
                textAlign: "left",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                <Calculator size={14} strokeWidth={1.5} style={{ color: "var(--accent-text)" }} />
                <span className="mono" style={{ fontSize: "var(--text-md)", fontWeight: "var(--weight-medium)" }}>
                  = {mathResult}
                </span>
              </span>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                {copiedMath ? "Copied" : "Enter to copy"}
              </span>
            </button>
          )}

          {matchedCommands.map((cmd) => (
            <button
              key={cmd.id}
              type="button"
              onClick={() => onRunCommand(cmd.id)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "var(--space-2) var(--space-3)",
                borderRadius: "var(--radius-sm)",
                textAlign: "left",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                <Terminal size={14} strokeWidth={1.5} style={{ color: "var(--accent-text)" }} />
                <span style={{ fontSize: "var(--text-sm)", color: "var(--text-primary)" }}>
                  {cmd.label}
                </span>
              </span>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                {cmd.hint}
              </span>
            </button>
          ))}

          {braveSearchQuery !== null && (
            <button
              type="button"
              onClick={() => onBraveSearch(braveSearchQuery)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "var(--space-2) var(--space-3)",
                borderRadius: "var(--radius-sm)",
                background: "var(--bg-raised)",
                textAlign: "left",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                <Globe size={14} strokeWidth={1.5} style={{ color: "var(--accent-text)" }} />
                <span style={{ fontSize: "var(--text-sm)", color: "var(--text-primary)" }}>
                  Search Brave for “{braveSearchQuery}”
                </span>
              </span>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                Enter
              </span>
            </button>
          )}

          {localPath !== null && (
            <button
              type="button"
              onClick={() => onOpenPath(localPath)}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "var(--space-2) var(--space-3)",
                borderRadius: "var(--radius-sm)",
                background: "var(--bg-raised)",
                textAlign: "left",
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                <FolderOpen size={14} strokeWidth={1.5} style={{ color: "var(--accent-text)" }} />
                <span style={{ fontSize: "var(--text-sm)", color: "var(--text-primary)" }}>
                  Open path in Explorer: {localPath}
                </span>
              </span>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                Enter
              </span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
