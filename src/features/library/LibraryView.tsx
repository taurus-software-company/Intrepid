import { LayoutGrid, List, RefreshCw } from "lucide-react";
import { Button } from "@/ui/Button";
import type { AppEntry, AppGroup, ViewMode } from "@/types/ipc";

interface GroupSidebarProps {
  groups: AppGroup[];
  activeGroupId: string;
  counts: Record<string, number>;
  onSelectGroup: (id: string) => void;
  onOpenSettings: () => void;
}

export function GroupSidebar({
  groups,
  activeGroupId,
  counts,
  onSelectGroup,
  onOpenSettings,
}: GroupSidebarProps) {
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
          className="mono"
          style={{
            padding: "var(--space-2) var(--space-3)",
            fontSize: "var(--text-2xs)",
            letterSpacing: "0.06em",
            textTransform: "uppercase",
            color: "var(--text-tertiary)",
          }}
        >
          Groups
        </div>

        {groups.map((group) => {
          const active = group.id === activeGroupId;
          return (
            <button
              key={group.id}
              type="button"
              onClick={() => onSelectGroup(group.id)}
              style={{
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                height: "var(--size-row-compact)",
                padding: "0 var(--space-3)",
                borderRadius: "var(--radius-sm)",
                background: active ? "var(--bg-selected)" : "transparent",
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                fontWeight: active ? "var(--weight-medium)" : "var(--weight-regular)",
                transition: "background-color var(--motion-fast) var(--ease-out)",
              }}
            >
              {/* Signature detail: thin accent line tracing the active group */}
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
              <span>{group.name}</span>
              <span
                className="mono"
                style={{ fontSize: "var(--text-xs)", color: "var(--text-tertiary)" }}
              >
                {counts[group.id] ?? 0}
              </span>
            </button>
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
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onLaunch: (appId: string) => void;
  onRescan: () => void;
  scanning: boolean;
}

export function LibraryView({
  apps,
  viewMode,
  onViewModeChange,
  onLaunch,
  onRescan,
  scanning,
}: LibraryViewProps) {
  return (
    <section style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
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
          No apps in this group yet. Run a rescan or press N to add one.
        </div>
      ) : viewMode === "grid" ? (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(148px, 1fr))",
            gap: "var(--space-3)",
          }}
        >
          {apps.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => onLaunch(app.id)}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-start",
                gap: "var(--space-3)",
                padding: "var(--space-4)",
                borderRadius: "var(--radius-md)",
                border: "var(--border-width) solid var(--border-subtle)",
                background: "var(--bg-surface)",
                textAlign: "left",
                transition:
                  "background-color var(--motion-fast) var(--ease-out), border-color var(--motion-fast) var(--ease-out)",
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
          ))}
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
          {apps.map((app) => (
            <button
              key={app.id}
              type="button"
              onClick={() => onLaunch(app.id)}
              style={{
                display: "grid",
                gridTemplateColumns: "28px 180px 1fr auto",
                alignItems: "center",
                gap: "var(--space-3)",
                height: "var(--size-row)",
                padding: "0 var(--space-3)",
                borderRadius: "var(--radius-sm)",
                textAlign: "left",
              }}
            >
              <AppIcon app={app} compact />
              <span style={{ fontWeight: "var(--weight-medium)", color: "var(--text-primary)" }}>
                {app.name}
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
          ))}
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
