import { RefreshCw, Skull, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/ipc";
import type { ProcessInfo } from "@/types/ipc";
import { Button } from "@/ui/Button";

interface ProcessManagerModalProps {
  open: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}

export function ProcessManagerModal({
  open,
  onClose,
  onToast,
  onError,
}: ProcessManagerModalProps) {
  const [processes, setProcesses] = useState<ProcessInfo[]>([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);

  const refresh = async () => {
    setLoading(true);
    try {
      setProcesses(await api.listProcesses());
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) void refresh();
  }, [open]);

  if (!open) return null;

  const handleKill = async (proc: ProcessInfo) => {
    try {
      await api.killProcess(proc.pid);
      setProcesses((prev) => prev.filter((p) => p.pid !== proc.pid));
      onToast(`Terminated ${proc.name} (${proc.pid})`);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const q = filter.trim().toLowerCase();
  const visible = processes.filter(
    (p) => !q || p.name.toLowerCase().includes(q) || String(p.pid).includes(q)
  );

  return (
    <div
      role="dialog"
      aria-label="Process manager"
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
          width: "560px",
          maxHeight: "78vh",
          background: "var(--bg-surface)",
          border: "var(--border-width) solid var(--border-default)",
          borderRadius: "var(--radius-md)",
          padding: "var(--space-5)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-3)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-md)", fontWeight: "var(--weight-semibold)" }}>
            Process manager · Top {processes.length} by memory
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close process manager">
            <X size={16} strokeWidth={1.5} />
          </Button>
        </div>

        <div style={{ display: "flex", gap: "var(--space-2)" }}>
          <input
            autoFocus
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter by process name or PID..."
            style={{
              flex: 1,
              height: "30px",
              padding: "0 var(--space-3)",
              borderRadius: "var(--radius-sm)",
              border: "var(--border-width) solid var(--border-default)",
              background: "var(--bg-app)",
              color: "var(--text-primary)",
              fontSize: "var(--text-xs)",
              outline: "none",
            }}
          />
          <Button variant="surface" size="sm" onClick={() => void refresh()} disabled={loading}>
            <RefreshCw size={13} strokeWidth={1.5} />
            {loading ? "Refreshing" : "Refresh"}
          </Button>
        </div>

        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
          {visible.map((proc) => (
            <div
              key={proc.pid}
              className="app-row"
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 72px 84px 72px auto",
                alignItems: "center",
                gap: "var(--space-2)",
                height: "32px",
                padding: "0 var(--space-2)",
                borderRadius: "var(--radius-sm)",
              }}
            >
              <span
                style={{
                  fontSize: "var(--text-xs)",
                  color: "var(--text-primary)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                }}
              >
                {proc.name}
              </span>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                PID {proc.pid}
              </span>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-secondary)", textAlign: "right" }}>
                {proc.memoryMb.toFixed(0)} MB
              </span>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)", textAlign: "right" }}>
                {proc.cpuPercent.toFixed(1)}%
              </span>
              <Button variant="ghost" size="sm" onClick={() => void handleKill(proc)} aria-label={`Kill ${proc.name}`}>
                <Skull size={12} strokeWidth={1.5} style={{ color: "var(--status-danger)" }} />
              </Button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
