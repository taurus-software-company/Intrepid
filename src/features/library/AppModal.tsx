import { open as openFileDialog } from "@tauri-apps/plugin-dialog";
import { FolderOpen, Image, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/ui/Button";
import type { AddAppPayload, AppEntry, AppGroup, UpdateAppPayload } from "@/types/ipc";

interface AppModalProps {
  open: boolean;
  editingApp: AppEntry | null;
  groups: AppGroup[];
  defaultGroupId: string;
  onClose: () => void;
  onAdd: (payload: AddAppPayload) => Promise<void>;
  onUpdate: (payload: UpdateAppPayload) => Promise<void>;
}

export function AppModal({
  open,
  editingApp,
  groups,
  defaultGroupId,
  onClose,
  onAdd,
  onUpdate,
}: AppModalProps) {
  const [name, setName] = useState("");
  const [executablePath, setExecutablePath] = useState("");
  const [args, setArgs] = useState("");
  const [groupId, setGroupId] = useState("all");
  const [iconDataUrl, setIconDataUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingApp) {
      setName(editingApp.name);
      setExecutablePath(editingApp.executablePath);
      setArgs(editingApp.arguments ?? "");
      setGroupId(editingApp.groupId);
      setIconDataUrl(editingApp.iconDataUrl);
    } else {
      setName("");
      setExecutablePath("");
      setArgs("");
      setGroupId(defaultGroupId || "all");
      setIconDataUrl(null);
    }
  }, [open, editingApp, defaultGroupId]);

  if (!open) return null;

  const handleBrowseExe = async () => {
    const selected = await openFileDialog({
      multiple: false,
      filters: [{ name: "Executables", extensions: ["exe", "bat", "cmd", "lnk"] }],
    });
    if (typeof selected === "string") {
      setExecutablePath(selected);
      if (!name.trim()) {
        const base = selected.split(/[\\/]/).pop() ?? "";
        setName(base.replace(/\.[^.]+$/, ""));
      }
    }
  };

  const handlePickIcon = async () => {
    const selected = await openFileDialog({
      multiple: false,
      filters: [{ name: "Images", extensions: ["png", "jpg", "jpeg", "webp", "ico", "svg"] }],
    });
    if (typeof selected === "string") {
      // Read via fetch on asset protocol or file input fallback
      try {
        const res = await fetch(`asset://localhost/${encodeURIComponent(selected)}`);
        if (res.ok) {
          const blob = await res.blob();
          const reader = new FileReader();
          reader.onload = () => {
            if (typeof reader.result === "string") setIconDataUrl(reader.result);
          };
          reader.readAsDataURL(blob);
          return;
        }
      } catch {
        // Fallback handled below
      }
    }
  };

  const handleFileIconInput = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setIconDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || (!editingApp && !executablePath.trim())) return;
    setSaving(true);
    try {
      if (editingApp) {
        await onUpdate({
          id: editingApp.id,
          name: name.trim(),
          arguments: args.trim(),
          groupId,
          iconDataUrl: iconDataUrl ?? "",
        });
      } else {
        await onAdd({
          name: name.trim(),
          executablePath: executablePath.trim(),
          arguments: args.trim() ? args.trim() : null,
          groupId,
          iconDataUrl,
        });
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-label={editingApp ? "Edit application" : "Add application"}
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
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "440px",
          background: "var(--bg-surface)",
          border: "var(--border-width) solid var(--border-default)",
          borderRadius: "var(--radius-md)",
          padding: "var(--space-6)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-4)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-md)", fontWeight: "var(--weight-semibold)" }}>
            {editingApp ? "Edit application" : "Add application"}
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close modal">
            <X size={16} strokeWidth={1.5} />
          </Button>
        </div>

        <label style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
          <span className="mono" style={{ fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
            Name
          </span>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Application name"
            style={inputStyle}
          />
        </label>

        {!editingApp && (
          <label style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
            <span className="mono" style={{ fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
              Executable path or Brave URL
            </span>
            <div style={{ display: "flex", gap: "var(--space-2)" }}>
              <input
                type="text"
                required
                value={executablePath}
                onChange={(e) => setExecutablePath(e.target.value)}
                placeholder="C:\Program Files\...\app.exe or https://..."
                style={{ ...inputStyle, flex: 1 }}
              />
              <Button variant="surface" size="sm" onClick={handleBrowseExe}>
                <FolderOpen size={14} strokeWidth={1.5} />
                Browse
              </Button>
            </div>
          </label>
        )}

        <label style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
          <span className="mono" style={{ fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
            Arguments (optional)
          </span>
          <input
            type="text"
            value={args}
            onChange={(e) => setArgs(e.target.value)}
            placeholder="--flag value"
            style={inputStyle}
          />
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
          <span className="mono" style={{ fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
            Group
          </span>
          <select
            value={groupId}
            onChange={(e) => setGroupId(e.target.value)}
            style={inputStyle}
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
            {iconDataUrl ? (
              <img
                src={iconDataUrl}
                alt=""
                style={{ width: "28px", height: "28px", borderRadius: "var(--radius-sm)", objectFit: "contain" }}
              />
            ) : (
              <div
                style={{
                  width: "28px",
                  height: "28px",
                  borderRadius: "var(--radius-sm)",
                  border: "var(--border-width) solid var(--border-subtle)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "var(--text-tertiary)",
                }}
              >
                <Image size={14} strokeWidth={1.5} />
              </div>
            )}
            <label style={{ cursor: "pointer", fontSize: "var(--text-xs)", color: "var(--accent-text)" }}>
              Choose custom icon
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon"
                style={{ display: "none" }}
                onChange={(e) => handleFileIconInput(e.target.files?.[0])}
              />
            </label>
          </div>
          {iconDataUrl && (
            <Button variant="ghost" size="sm" onClick={() => setIconDataUrl(null)}>
              Reset icon
            </Button>
          )}
          {!iconDataUrl && (
            <Button variant="ghost" size="sm" onClick={handlePickIcon}>
              Pick file
            </Button>
          )}
        </div>

        <div style={{ display: "flex", justifyContent: "flex-end", gap: "var(--space-2)", marginTop: "var(--space-2)" }}>
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="accent" size="sm" type="submit" disabled={saving}>
            {saving ? "Saving" : editingApp ? "Save changes" : "Add application"}
          </Button>
        </div>
      </form>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  height: "32px",
  padding: "0 var(--space-3)",
  borderRadius: "var(--radius-sm)",
  border: "var(--border-width) solid var(--border-default)",
  background: "var(--bg-app)",
  fontSize: "var(--text-sm)",
  color: "var(--text-primary)",
  outline: "none",
};
