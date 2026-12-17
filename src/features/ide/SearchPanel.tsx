import { File, Search, X, ChevronRight } from "lucide-react";
import { useState, useCallback } from "react";
import { api } from "@/lib/ipc";
import type { FileSearchResult, SearchMatch } from "@/types/ipc";
import { Button } from "@/ui/Button";

interface SearchPanelProps {
  workspaceRoot: string;
  onResultClick: (path: string, line: number) => void;
  onClose: () => void;
}

export function SearchPanel({ workspaceRoot, onResultClick, onClose }: SearchPanelProps) {
const search = useCallback(async () => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    try {
      const res = await api.ide.searchWorkspace({
        root: workspaceRoot,
        query,
        maxFiles: 100,
      });
      setResults(res);
    } catch (err) {
      console.error("Search failed:", err);
    } finally {
      setLoading(false);
    }
  }, [workspaceRoot, query]);

  const togglePath = (path: string) => {
    setExpandedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <div style={{ padding: "var(--space-2)", borderBottom: "var(--border-width) solid var(--line-subtle)" }}>
        <div style={{ display: "flex", gap: "var(--space-2)", marginBottom: "var(--space-2)" }}>
          <Search size={14} strokeWidth={1.5} style={{ color: "var(--text-muted)", marginTop: "4px" }} />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && search()}
            placeholder="Search workspace..."
            style={{
              flex: 1,
              padding: "var(--space-1) var(--space-2)",
              borderRadius: "var(--radius-sm)",
              border: "var(--border-width) solid var(--line-subtle)",
              background: "var(--ink-800)",
              color: "var(--text-primary)",
              fontSize: "var(--text-sm)",
              outline: "none",
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              style={{
                padding: "var(--space-1)",
                borderRadius: "var(--radius-sm)",
                border: "var(--border-width) solid var(--line-subtle)",
                background: "var(--ink-800)",
                color: "var(--text-secondary)",
                cursor: "pointer",
              }}
            >
              <X size={14} strokeWidth={1.5} />
            </button>
          )}
        </div>
        <button
          onClick={search}
          disabled={loading || !query.trim()}
          style={{
            padding: "var(--space-1) var(--space-3)",
            borderRadius: "var(--radius-sm)",
            border: "var(--border-width) solid transparent",
            background: "var(--accent-default)",
            color: "var(--text-on-accent)",
            cursor: "pointer",
            opacity: "1",
          }}
        >
          {loading ? "Searching..." : "Search"}
        </button>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "var(--space-2)" }}>
        {loading && (
          <div style={{ padding: "var(--space-4)", color: "var(--text-muted)", fontSize: "var(--text-xs)", textAlign: "center" }}>
            Searching...
          </div>
        )}
        {!loading && results.length === 0 && query && (
          <div style={{ padding: "var(--space-4)", color: "var(--text-muted)", fontSize: "var(--text-xs)", textAlign: "center" }}>
            No results for "{query}"
          </div>
        )}
        {!loading && results.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
            {results.map((result) => (
              <div key={result.path} style={{ border: "var(--border-width) solid var(--line-subtle)", borderRadius: "var(--radius-sm)", background: "var(--ink-800)" }}>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--space-2)",
                    padding: "var(--space-2) var(--space-3)",
                    cursor: "pointer",
                    background: "var(--ink-750)",
                    borderRadius: "var(--radius-sm) var(--radius-sm) 0 0",
                  }}
                  onClick={() => togglePath(result.path)}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: "var(--text-secondary)" }}>
                    <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
                    <polyline points="13 2 13 9 20 9" />
                  </svg>
                  <span style={{ fontFamily: "var(--font-mono)", fontSize: "var(--text-sm)", color: "var(--text-primary)" }}>
                    {result.relativePath}
                  </span>
                  <span style={{ fontSize: "var(--text-2xs)", color: "var(--text-muted)", marginLeft: "auto" }}>
                    {result.matches.length} match{result.matches.length !== 1 ? "es" : ""}
                  </span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" style={{ color: "var(--text-muted)", transition: "transform var(--motion-fast) var(--ease-out)", transform: "rotate(0deg)" }}>
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<FileSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedPaths, setExpandedPaths] = useState<Set<string>>(new Set());