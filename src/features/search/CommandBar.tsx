import { ArrowRightLeft, Calculator, Clock, FolderOpen, Globe, Search, Terminal, Type, X } from "lucide-react";
import { useEffect, useState, type RefObject } from "react";
import type { LauncherCommand } from "@/lib/commandParser";

interface CommandBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  onSubmitFirst: () => void;
  inputRef: RefObject<HTMLInputElement>;
  mathResult: string | null;
  conversionResult: string | null;
  colorResult: { display: string; hex: string } | null;
  utilityResult: { label: string; value: string } | null;
  timerSpec: { seconds: number; label: string } | null;
  onStartTimer: (seconds: number, label: string) => void;
  copiedResult: boolean;
  onCopyResult: () => void;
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
  conversionResult,
  colorResult,
  utilityResult,
  timerSpec,
  onStartTimer,
  copiedResult,
  onCopyResult,
  matchedCommands,
  onRunCommand,
  braveSearchQuery,
  onBraveSearch,
  localPath,
  onOpenPath,
}: CommandBarProps) {
  const [cmdIndex, setCmdIndex] = useState(0);

  useEffect(() => {
    setCmdIndex(0);
  }, [query]);

  const showDropdown =
    mathResult !== null ||
    conversionResult !== null ||
    colorResult !== null ||
    utilityResult !== null ||
    timerSpec !== null ||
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
            if (matchedCommands.length > 0 && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
              e.preventDefault();
              setCmdIndex((i) =>
                e.key === "ArrowDown"
                  ? (i + 1) % matchedCommands.length
                  : (i - 1 + matchedCommands.length) % matchedCommands.length
              );
              return;
            }
            if (e.key === "Enter") {
              e.preventDefault();
              if (matchedCommands.length > 0) {
                onRunCommand(matchedCommands[cmdIndex]?.id ?? matchedCommands[0].id);
              } else {
                onSubmitFirst();
              }
            }
          }}
          placeholder="Search apps, math, units (100 km to mi), >command, ?web, or URL..."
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
        {query.length > 0 && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => {
              onQueryChange("");
              inputRef.current?.focus();
            }}
            style={{
              display: "flex",
              alignItems: "center",
              padding: "2px",
              color: "var(--text-tertiary)",
              borderRadius: "var(--radius-xs)",
            }}
          >
            <X size={14} strokeWidth={1.5} />
          </button>
        )}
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
          {(mathResult !== null || conversionResult !== null || colorResult !== null || utilityResult !== null) && (
            <button
              type="button"
              className="cmd-item"
              onClick={onCopyResult}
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
              <span style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", minWidth: 0 }}>
                {colorResult !== null ? (
                  <span
                    aria-hidden
                    style={{
                      width: "14px",
                      height: "14px",
                      borderRadius: "var(--radius-xs)",
                      border: "var(--border-width) solid var(--border-default)",
                      background: colorResult.hex,
                      flexShrink: 0,
                    }}
                  />
                ) : utilityResult !== null ? (
                  <Type size={14} strokeWidth={1.5} style={{ color: "var(--accent-text)", flexShrink: 0 }} />
                ) : mathResult !== null ? (
                  <Calculator size={14} strokeWidth={1.5} style={{ color: "var(--accent-text)", flexShrink: 0 }} />
                ) : (
                  <ArrowRightLeft size={14} strokeWidth={1.5} style={{ color: "var(--accent-text)", flexShrink: 0 }} />
                )}
                <span
                  className="mono"
                  style={{
                    fontSize: "var(--text-md)",
                    fontWeight: "var(--weight-medium)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {utilityResult ? `${utilityResult.label}: ${utilityResult.value}` : `= ${mathResult ?? conversionResult ?? colorResult?.display}`}
                </span>
              </span>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)", flexShrink: 0 }}>
                {copiedResult ? "Copied" : "Enter to copy"}
              </span>
            </button>
          )}

          {timerSpec !== null && (
            <button
              type="button"
              className="cmd-item"
              onClick={() => onStartTimer(timerSpec.seconds, timerSpec.label)}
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
                <Clock size={14} strokeWidth={1.5} style={{ color: "var(--accent-text)" }} />
                <span style={{ fontSize: "var(--text-sm)", color: "var(--text-primary)" }}>
                  Start focus timer for {timerSpec.label}
                </span>
              </span>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                Enter
              </span>
            </button>
          )}

          {matchedCommands.map((cmd, idx) => {
            const active = idx === cmdIndex;
            return (
              <button
                key={cmd.id}
                type="button"
                className="cmd-item"
                onClick={() => onRunCommand(cmd.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "var(--space-2) var(--space-3)",
                  borderRadius: "var(--radius-sm)",
                  background: active ? "var(--bg-selected)" : "transparent",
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
            );
          })}

          {braveSearchQuery !== null && (
            <button
              type="button"
              className="cmd-item"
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
              className="cmd-item"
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
