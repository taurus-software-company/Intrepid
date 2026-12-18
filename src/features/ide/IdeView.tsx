import { FileCode, FolderOpen, GitBranch, Search, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/ui/Button";

export interface IdeTab {
  path: string;
  name: string;
  content: string;
  dirty: boolean;
}

interface IdeViewProps {
  workspaceRoot: string | null;
  onPickWorkspace: () => void;
  terminalSlot?: React.ReactNode;
}

/**
 * Built-in coding IDE view (Milestone 3):
 * - File explorer left, editor center, workspace search & read-only git surface.
 * - Uses Intrepid CSS design tokens exclusively (no hard-coded colors or px sizes).
 */
export function IdeView({ workspaceRoot, onPickWorkspace, terminalSlot }: IdeViewProps) {
  const [sidebarTab, setSidebarTab] = useState<"files" | "search" | "git">("files");
  const [tabs, setTabs] = useState<IdeTab[]>([]);
  const [activePath, setActivePath] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const activeTab = tabs.find((t) => t.path === activePath) ?? null;

  if (!workspaceRoot) {
    return (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          height: "100%",
          gap: "var(--space-4)",
          color: "var(--text-secondary)",
        }}
      >
        <FolderOpen size={20} strokeWidth={1.5} />
        <p style={{ margin: 0, fontSize: "var(--text-sm)" }}>
          No workspace open. Pick a folder to start.
        </p>
        <Button variant="primary" onClick={onPickWorkspace}>
          Open workspace folder
        </Button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "100%", minHeight: 0 }}>
      <div style={{ display: "flex", flex: 1, minHeight: 0 }}>
        <aside
          style={{
            width: "var(--size-sidebar)",
            borderRight: "var(--border-width) solid var(--line-subtle)",
            background: "var(--ink-850)",
            display: "flex",
            flexDirection: "column",
            minHeight: 0,
          }}
        >
          <div
            style={{
              display: "flex",
              gap: "var(--space-1)",
              padding: "var(--space-2)",
              borderBottom: "var(--border-width) solid var(--line-subtle)",
            }}
          >
            <button
              type="button"
              className="nav-rail-btn"
              data-active={sidebarTab === "files" ? "true" : "false"}
              onClick={() => setSidebarTab("files")}
            >
              <FileCode size={14} strokeWidth={1.5} />
              <span>Files</span>
            </button>
            <button
              type="button"
              className="nav-rail-btn"
              data-active={sidebarTab === "search" ? "true" : "false"}
              onClick={() => setSidebarTab("search")}
            >
              <Search size={14} strokeWidth={1.5} />
              <span>Search</span>
            </button>
            <button
              type="button"
              className="nav-rail-btn"
              data-active={sidebarTab === "git" ? "true" : "false"}
              onClick={() => setSidebarTab("git")}
            >
              <GitBranch size={14} strokeWidth={1.5} />
              <span>Git</span>
            </button>
          </div>

          <div style={{ flex: 1, overflowY: "auto", padding: "var(--space-2)" }}>
            {sidebarTab === "files" && (
              <div className="mono" style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>
                {workspaceRoot}
              </div>
            )}
            {sidebarTab === "search" && (
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search workspace..."
                style={{
                  width: "100%",
                  padding: "var(--space-1) var(--space-2)",
                  borderRadius: "var(--radius-sm)",
                  border: "var(--border-width) solid var(--line-subtle)",
                  background: "var(--ink-800)",
                  color: "var(--text-primary)",
                  fontSize: "var(--text-xs)",
                }}
              />
            )}
            {sidebarTab === "git" && (
              <div style={{ fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
                Read-only git status &amp; diff surface.
              </div>
            )}
          </div>
        </aside>

        <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "var(--space-1)",
              padding: "0 var(--space-2)",
              height: "var(--size-row)",
              borderBottom: "var(--border-width) solid var(--line-subtle)",
              background: "var(--ink-850)",
              overflowX: "auto",
            }}
          >
            {tabs.map((tab) => {
              const active = tab.path === activePath;
              return (
                <div
                  key={tab.path}
                  className="group-row"
                  data-active={active ? "true" : "false"}
                  style={{
                    position: "relative",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "var(--space-2)",
                    padding: "var(--space-1) var(--space-3)",
                    borderRadius: "var(--radius-sm)",
                    fontSize: "var(--text-sm)",
                  }}
                >
                  {active && <span aria-hidden className="accent-trace" />}
                  <button
                    type="button"
                    className="group-btn"
                    data-active={active ? "true" : "false"}
                    onClick={() => setActivePath(tab.path)}
                  >
                    {tab.name}
                  </button>
                  <button
                    type="button"
                    aria-label={`Close ${tab.name}`}
                    onClick={() => setTabs((prev) => prev.filter((t) => t.path !== tab.path))}
                  >
                    <X size={12} strokeWidth={1.5} />
                  </button>
                </div>
              );
            })}
          </div>

          <div
            style={{
              flex: 1,
              minHeight: 0,
              padding: "var(--space-4)",
              background: "var(--ink-900)",
              color: "var(--text-secondary)",
              fontSize: "var(--text-sm)",
            }}
          >
            {activeTab ? (
              <textarea
                value={activeTab.content}
                onChange={(e) => {
                  const val = e.target.value;
                  setTabs((prev) =>
                    prev.map((t) =>
                      t.path === activeTab.path ? { ...t, content: val, dirty: true } : t
                    )
                  );
                }}
                style={{
                  width: "100%",
                  height: "100%",
                  border: "none",
                  outline: "none",
                  resize: "none",
                  background: "transparent",
                  color: "var(--text-primary)",
                  fontFamily: "var(--font-mono)",
                  fontSize: "var(--text-sm)",
                }}
              />
            ) : (
              <span>Select a file from the explorer to begin editing.</span>
            )}
          </div>
        </div>
      </div>

      {terminalSlot}
    </div>
  );
}
