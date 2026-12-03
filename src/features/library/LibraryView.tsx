import { LayoutGrid, List, MoreHorizontal, Pin, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/ui/Button";
import type { AppEntry, AppGroup, ViewMode } from "@/types/ipc";

interface GroupSidebarProps {
  groups: AppGroup[];
  activeGroupId: string;
  counts: Record<string, number>;
  onSelectGroup: (id: string) => void;
  onCreateGroup: (name: string) => Promise<void>;
  onDeleteGroup: (id: string) => Promise<void>;
  onDropAppToGroup: (appId: string, groupId: string) => void;
  onOpenSettings: () => void;
}

export function GroupSidebar({
  groups,
  activeGroupId,
  counts,
  onSelectGroup,
  onCreateGroup,
  onDeleteGroup,
  onDropAppToGroup,
  onOpenSettings,
}: GroupSidebarProps) {
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState("");
  const [dragOverId, setDragOverId] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    await onCreateGroup(trimmed);
    setNewName("");
    setCreating(false);
  };

  return (
    <aside
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: "var(--bg-sidebar)",
        borderRight: "var(--border-width) solid var(--border-subtle)",
        padding: "var(--space-4) var(--space-3)",
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "var(--space-2) var(--space-3)",
          }}
        >
          <span
            className="mono"
            style={{
              fontSize: "var(--text-2xs)",
              letterSpacing: "0.06em",
              textTransform: "uppercase",
              color: "var(--text-tertiary)",
            }}
          >
            Groups
          </span>
          <button
            type="button"
            aria-label="New group"
            onClick={() => setCreating((v) => !v)}
            style={{
              color: "var(--text-tertiary)",
              display: "flex",
              alignItems: "center",
              padding: "2px",
              borderRadius: "var(--radius-xs)",
            }}
          >
            <Plus size={13} strokeWidth={1.5} />
          </button>
        </div>

        {creating && (
          <form onSubmit={handleCreate} style={{ padding: "0 var(--space-2) var(--space-2)" }}>
            <input
              autoFocus
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setCreating(false);
                  setNewName("");
                }
              }}
              placeholder="Group name..."
              style={{
                width: "100%",
                height: "28px",
                padding: "0 var(--space-2)",
                borderRadius: "var(--radius-sm)",
                border: "var(--border-width) solid var(--border-default)",
                background: "var(--bg-surface)",
                fontSize: "var(--text-xs)",
                color: "var(--text-primary)",
                outline: "none",
              }}
            />
          </form>
        )}

        {groups.map((group) => {
          const active = group.id === activeGroupId;
          const isDropTarget = dragOverId === group.id;
          const isBuiltIn = group.id === "all";
          return (
            <div
              key={group.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverId(group.id);
              }}
              onDragLeave={() => setDragOverId(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverId(null);
                const appId = e.dataTransfer.getData("text/plain");
                if (appId) onDropAppToGroup(appId, group.id);
              }}
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                gap: "var(--space-1)",
                borderRadius: "var(--radius-sm)",
                outline: isDropTarget ? "1px solid var(--accent-default)" : "none",
                background: active ? "var(--bg-selected)" : "transparent",
                transition: "background-color var(--motion-fast) var(--ease-out)",
              }}
            >
              {active && (
                <span
                  aria-hidden
                  style={{
                    position: "absolute",
                    left: 0,
                    top: "6px",
                    bottom: "6px",
                    width: "2px",
                    borderRadius: "var(--radius-full)",
                    background: "var(--accent-default)",
                  }}
                />
              )}
              <button
                type="button"
                onClick={() => onSelectGroup(group.id)}
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  height: "var(--size-row-compact)",
                  padding: "0 var(--space-3)",
                  color: active ? "var(--text-primary)" : "var(--text-secondary)",
                  fontWeight: active ? "var(--weight-medium)" : "var(--weight-regular)",
                  textAlign: "left",
                }}
              >
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {group.name}
                </span>
                <span
                  className="mono"
                  style={{ fontSize: "var(--text-xs)", color: "var(--text-tertiary)" }}
                >
                  {counts[group.id] ?? 0}
                </span>
              </button>
              {!isBuiltIn && group.id.startsWith("grp-") && (
                <button
                  type="button"
                  aria-label={`Delete ${group.name}`}
                  onClick={() => void onDeleteGroup(group.id)}
                  style={{
                    padding: "4px",
                    marginRight: "var(--space-1)",
                    color: "var(--text-tertiary)",
                    opacity: 0.7,
                  }}
                >
                  <Trash2 size={11} strokeWidth={1.5} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      <Button variant="ghost" size="sm" onClick={onOpenSettings} style={{ justifyContent: "flex-start" }}>
        Settings
      </Button>
    </aside>
  );
}

interface LibraryViewProps {
  apps: AppEntry[];
  recentApps: AppEntry[];
  viewMode: ViewMode;
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
  onViewModeChange: (mode: ViewMode) => void;
  onLaunch: (appId: string) => void;
  onOpenActions: (app: AppEntry) => void;
  onAddApp: () => void;
  onRescan: () => void;
  scanning: boolean;
}

export function LibraryView({
  apps,
  recentApps,
  viewMode,
  selectedIndex,
  onSelectIndex,
  onViewModeChange,
  onLaunch,
  onOpenActions,
  onAddApp,
  onRescan,
  scanning,
}: LibraryViewProps) {
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
      {recentApps.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
          <span
            className="mono"
            style={{
              fontSize: "var(--text-xs)",
              textTransform: "uppercase",
              letterSpacing: "0.06em",
              color: "var(--text-tertiary)",
            }}
          >
            Recent · {recentApps.length}
          </span>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(168px, 1fr))",
              gap: "var(--space-2)",
            }}
          >
            {recentApps.map((app) => (
              <button
                key={`recent-${app.id}`}
                type="button"
                onClick={() => onLaunch(app.id)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-3)",
                  height: "var(--size-row)",
                  padding: "0 var(--space-3)",
                  borderRadius: "var(--radius-sm)",
                  border: "var(--border-width) solid var(--border-subtle)",
                  background: "var(--bg-surface)",
                  textAlign: "left",
                }}
              >
                <AppIcon app={app} compact />
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                    fontSize: "var(--text-sm)",
                    fontWeight: "var(--weight-medium)",
                    color: "var(--text-primary)",
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {app.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span
          className="mono"
          style={{
            fontSize: "var(--text-xs)",
            textTransform: "uppercase",
            letterSpacing: "0.06em",
            color: "var(--text-tertiary)",
          }}
        >
          Applications · {apps.length}
        </span>

        <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
          <Button variant="ghost" size="sm" onClick={onAddApp}>
            <Plus size={14} strokeWidth={1.5} />
            Add
          </Button>
          <Button variant="ghost" size="sm" onClick={onRescan} disabled={scanning}>
            <RefreshCw size={14} strokeWidth={1.5} />
            {scanning ? "Scanning" : "Rescan"}
          </Button>
          <Button
            variant={viewMode === "grid" ? "surface" : "ghost"}
            size="sm"
            aria-label="Grid view"
            onClick={() => onViewModeChange("grid")}
          >
            <LayoutGrid size={14} strokeWidth={1.5} />
          </Button>
          <Button
            variant={viewMode === "list" ? "surface" : "ghost"}
            size="sm"
            aria-label="List view"
            onClick={() => onViewModeChange("list")}
          >
            <List size={14} strokeWidth={1.5} />
          </Button>
        </div>
      </div>

      {apps.length === 0 ? (
        <div
          style={{
            padding: "var(--space-8)",
            borderRadius: "var(--radius-md)",
            border: "var(--border-width) solid var(--border-subtle)",
            background: "var(--bg-surface)",
            color: "var(--text-secondary)",
          }}
        >
          No apps in this group yet. Drag one here, run a rescan, or press N to add one.
        </div>
      ) : viewMode === "grid" ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(148px, 1fr))",
            gap: "var(--space-3)",
          }}
        >
          {apps.map((app, index) => {
            const selected = index === selectedIndex;
            return (
              <div
                key={app.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", app.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onSelectIndex(index);
                  onOpenActions(app);
                }}
                style={{
                  position: "relative",
                  display: "flex",
                  flexDirection: "column",
                  borderRadius: "var(--radius-md)",
                  border: `var(--border-width) solid ${
                    selected ? "var(--accent-default)" : "var(--border-subtle)"
                  }`,
                  background: selected ? "var(--bg-raised)" : "var(--bg-surface)",
                  transition:
                    "background-color var(--motion-fast) var(--ease-out), border-color var(--motion-fast) var(--ease-out)",
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectIndex(index);
                    onLaunch(app.id);
                  }}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                    gap: "var(--space-3)",
                    padding: "var(--space-4)",
                    textAlign: "left",
                    width: "100%",
                  }}
                >
                  <AppIcon app={app} />
                  <div style={{ width: "100%", overflow: "hidden" }}>
                    <div
                      style={{
                        fontWeight: "var(--weight-medium)",
                        color: "var(--text-primary)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {app.name}
                    </div>
                    <div
                      className="mono"
                      style={{
                        fontSize: "var(--text-2xs)",
                        color: "var(--text-tertiary)",
                        marginTop: "var(--space-1)",
                      }}
                    >
                      {app.source}
                    </div>
                  </div>
                </button>
                <div
                  style={{
                    position: "absolute",
                    top: "var(--space-2)",
                    right: "var(--space-2)",
                    display: "flex",
                    alignItems: "center",
                    gap: "var(--space-1)",
                  }}
                >
                  {app.pinned && (
                    <Pin size={12} strokeWidth={1.5} style={{ color: "var(--accent-text)" }} />
                  )}
                  <button
                    type="button"
                    aria-label={`Actions for ${app.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectIndex(index);
                      onOpenActions(app);
                    }}
                    style={{
                      padding: "2px",
                      borderRadius: "var(--radius-xs)",
                      color: "var(--text-tertiary)",
                    }}
                  >
                    <MoreHorizontal size={13} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
          {apps.map((app, index) => {
            const selected = index === selectedIndex;
            return (
              <div
                key={app.id}
                draggable
                onDragStart={(e) => e.dataTransfer.setData("text/plain", app.id)}
                onContextMenu={(e) => {
                  e.preventDefault();
                  onSelectIndex(index);
                  onOpenActions(app);
                }}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "var(--space-2)",
                  borderRadius: "var(--radius-sm)",
                  background: selected ? "var(--bg-selected)" : "transparent",
                  border: `var(--border-width) solid ${
                    selected ? "var(--border-default)" : "transparent"
                  }`,
                }}
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectIndex(index);
                    onLaunch(app.id);
                  }}
                  style={{
                    flex: 1,
                    display: "grid",
                    gridTemplateColumns: "28px 180px 1fr auto",
                    alignItems: "center",
                    gap: "var(--space-3)",
                    height: "var(--size-row)",
                    padding: "0 var(--space-3)",
                    textAlign: "left",
                    minWidth: 0,
                  }}
                >
                  <AppIcon app={app} compact />
                  <span
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "var(--space-2)",
                      fontWeight: "var(--weight-medium)",
                      color: "var(--text-primary)",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {app.pinned && (
                      <Pin size={11} strokeWidth={1.5} style={{ color: "var(--accent-text)", flexShrink: 0 }} />
                    )}
                    <span style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{app.name}</span>
                  </span>
                  <span
                    className="mono"
                    style={{
                      fontSize: "var(--text-xs)",
                      color: "var(--text-tertiary)",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {app.executablePath}
                  </span>
                  <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                    {app.launchCount}
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Actions for ${app.name}`}
                  onClick={() => {
                    onSelectIndex(index);
                    onOpenActions(app);
                  }}
                  style={{
                    padding: "var(--space-2)",
                    color: "var(--text-tertiary)",
                  }}
                >
                  <MoreHorizontal size={14} strokeWidth={1.5} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function AppIcon({ app, compact = false }: { app: AppEntry; compact?: boolean }) {
  const size = compact ? "22px" : "var(--size-app-icon)";
  if (app.iconDataUrl) {
    return (
      <img
        src={app.iconDataUrl}
        alt=""
        style={{
          width: size,
          height: size,
          borderRadius: "var(--radius-sm)",
          objectFit: "contain",
        }}
      />
    );
  }

  return (
    <div
      className="mono"
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        width: size,
        height: size,
        borderRadius: "var(--radius-sm)",
        border: "var(--border-width) solid var(--border-subtle)",
        background: "var(--bg-raised)",
        color: "var(--text-secondary)",
        fontSize: compact ? "var(--text-2xs)" : "var(--text-sm)",
        fontWeight: "var(--weight-medium)",
      }}
    >
      {app.name.slice(0, 2).toUpperCase()}
    </div>
  );
}
