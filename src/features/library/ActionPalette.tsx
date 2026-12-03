import { EyeOff, FolderOpen, Pencil, Pin, PinOff, Play, Shield, Trash2, X } from "lucide-react";
import { Button } from "@/ui/Button";
import type { AppEntry, AppGroup } from "@/types/ipc";

interface ActionPaletteProps {
  app: AppEntry | null;
  groups: AppGroup[];
  onClose: () => void;
  onLaunch: (appId: string) => void;
  onLaunchAdmin: (appId: string) => void;
  onTogglePin: (app: AppEntry) => void;
  onMoveGroup: (appId: string, groupId: string) => void;
  onEdit: (app: AppEntry) => void;
  onHide: (appId: string) => void;
  onReveal: (path: string) => void;
  onDelete: (appId: string) => void;
}

export function ActionPalette({
  app,
  groups,
  onClose,
  onLaunch,
  onLaunchAdmin,
  onTogglePin,
  onMoveGroup,
  onEdit,
  onHide,
  onReveal,
  onDelete,
}: ActionPaletteProps) {
  if (!app) return null;

  return (
    <div
      role="dialog"
      aria-label={`Actions for ${app.name}`}
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "var(--bg-scrim)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        zIndex: 60,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "360px",
          background: "var(--bg-surface)",
          border: "var(--border-width) solid var(--border-default)",
          borderRadius: "var(--radius-md)",
          padding: "var(--space-4)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-3)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: "var(--space-2)",
            borderBottom: "var(--border-width) solid var(--border-subtle)",
          }}
        >
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: "var(--weight-medium)", color: "var(--text-primary)" }}>
              {app.name}
            </div>
            <div
              className="mono"
              style={{
                fontSize: "var(--text-2xs)",
                color: "var(--text-tertiary)",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {app.executablePath}
            </div>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close actions">
            <X size={14} strokeWidth={1.5} />
          </Button>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
          <ActionRow
            icon={<Play size={14} strokeWidth={1.5} />}
            label="Launch application"
            onClick={() => {
              onLaunch(app.id);
              onClose();
            }}
          />
          <ActionRow
            icon={<Shield size={14} strokeWidth={1.5} />}
            label="Run as administrator"
            onClick={() => {
              onLaunchAdmin(app.id);
              onClose();
            }}
          />
          <ActionRow
            icon={app.pinned ? <PinOff size={14} strokeWidth={1.5} /> : <Pin size={14} strokeWidth={1.5} />}
            label={app.pinned ? "Unpin from top" : "Pin to top"}
            onClick={() => {
              onTogglePin(app);
              onClose();
            }}
          />
          <ActionRow
            icon={<Pencil size={14} strokeWidth={1.5} />}
            label="Rename or customize"
            onClick={() => {
              onClose();
              onEdit(app);
            }}
          />
          <ActionRow
            icon={<FolderOpen size={14} strokeWidth={1.5} />}
            label="Reveal in Explorer"
            onClick={() => {
              onReveal(app.executablePath);
              onClose();
            }}
          />
          <ActionRow
            icon={<EyeOff size={14} strokeWidth={1.5} />}
            label="Hide from library"
            onClick={() => {
              onHide(app.id);
              onClose();
            }}
          />
          {app.source === "manual" && (
            <ActionRow
              icon={<Trash2 size={14} strokeWidth={1.5} />}
              label="Remove manual app"
              danger
              onClick={() => {
                onDelete(app.id);
                onClose();
              }}
            />
          )}
        </div>

        <div
          style={{
            paddingTop: "var(--space-2)",
            borderTop: "var(--border-width) solid var(--border-subtle)",
            display: "flex",
            flexDirection: "column",
            gap: "var(--space-2)",
          }}
        >
          <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
            Move to group
          </span>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
            {groups.map((g) => (
              <Button
                key={g.id}
                variant={app.groupId === g.id ? "accent" : "surface"}
                size="sm"
                onClick={() => {
                  onMoveGroup(app.id, g.id);
                  onClose();
                }}
              >
                {g.name}
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ActionRow({
  icon,
  label,
  danger = false,
  onClick,
}: {
  icon: React.ReactNode;
  label: string;
  danger?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--space-3)",
        height: "var(--size-row-compact)",
        padding: "0 var(--space-3)",
        borderRadius: "var(--radius-sm)",
        color: danger ? "var(--status-danger)" : "var(--text-primary)",
        textAlign: "left",
      }}
    >
      {icon}
      <span style={{ fontSize: "var(--text-sm)" }}>{label}</span>
    </button>
  );
}
