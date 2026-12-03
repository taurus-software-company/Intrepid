import { open as openFileDialog } from "@tauri-apps/plugin-dialog";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { Button } from "@/ui/Button";
import { Chip } from "@/ui/Chip";
import type { PolicyMode, PolicyStatus } from "@/types/ipc";

interface PolicyChipProps {
  status: PolicyStatus | null;
  onChangeMode: (mode: PolicyMode) => void;
  onPausePolicy: () => void;
  onSetBraveDefault: () => void;
  onPickBravePath: (path: string) => void;
  onOpenSettings: () => void;
}

const MODE_LABELS: Record<PolicyStatus["mode"], string> = {
  soft: "Soft",
  guard: "Guard",
  strict: "Strict",
};

export function PolicyChip({
  status,
  onChangeMode,
  onPausePolicy,
  onSetBraveDefault,
  onPickBravePath,
  onOpenSettings,
}: PolicyChipProps) {
  const [expanded, setExpanded] = useState(false);

  if (!status) {
    return <Chip tone="neutral">Brave only · Loading</Chip>;
  }

  const tone = !status.braveInstalled
    ? "warning"
    : status.mode === "guard" || status.mode === "strict"
      ? "success"
      : "neutral";

  const handleBrowseBrave = async () => {
    const selected = await openFileDialog({
      multiple: false,
      filters: [{ name: "Brave Browser", extensions: ["exe"] }],
    });
    if (typeof selected === "string") {
      onPickBravePath(selected);
    }
  };

  return (
    <div style={{ position: "relative" }}>
      <Chip tone={tone} onClick={() => setExpanded((v) => !v)}>
        Brave only · {MODE_LABELS[status.mode]}
      </Chip>

      {expanded && (
        <>
          <div
            onClick={() => setExpanded(false)}
            style={{ position: "fixed", inset: 0, zIndex: 40 }}
          />
          <div
            role="dialog"
            aria-label="Browser policy details"
            style={{
              position: "absolute",
              top: "calc(100% + var(--space-2))",
              right: 0,
              width: "300px",
              background: "var(--bg-surface)",
              border: "var(--border-width) solid var(--border-default)",
              borderRadius: "var(--radius-md)",
              padding: "var(--space-4)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--space-3)",
              zIndex: 45,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
              {status.braveInstalled ? (
                <ShieldCheck size={15} strokeWidth={1.5} style={{ color: "var(--status-success)" }} />
              ) : (
                <ShieldAlert size={15} strokeWidth={1.5} style={{ color: "var(--status-warning)" }} />
              )}
              <span style={{ fontWeight: "var(--weight-medium)", fontSize: "var(--text-sm)" }}>
                {status.braveInstalled ? "Brave ready" : "Brave not detected"}
              </span>
            </div>

            {!status.braveInstalled ? (
              <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
                <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
                  Install Brave Browser or locate brave.exe to enable link routing and YouTube app mode.
                </p>
                <Button variant="surface" size="sm" onClick={() => void handleBrowseBrave()}>
                  Locate brave.exe
                </Button>
              </div>
            ) : (
              <div className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                {status.mode === "strict"
                  ? `Strict IFEO active · ${status.terminatedCount} blocked`
                  : status.mode === "guard"
                    ? `Watcher active · ${status.terminatedCount} blocked`
                    : "Soft mode · routing links to Brave"}
              </div>
            )}

            {status.recentBlocks && status.recentBlocks.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "2px",
                  padding: "var(--space-2)",
                  borderRadius: "var(--radius-sm)",
                  background: "var(--bg-app)",
                  border: "var(--border-width) solid var(--border-subtle)",
                  maxHeight: "96px",
                  overflowY: "auto",
                }}
              >
                <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                  Recent blocks
                </span>
                {status.recentBlocks.slice(0, 5).map((ev, i) => (
                  <div
                    key={`${ev.processName}-${ev.timestamp}-${i}`}
                    className="mono"
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      fontSize: "var(--text-2xs)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <span>{ev.processName}</span>
                    <span style={{ color: "var(--text-tertiary)" }}>
                      {new Date(ev.timestamp * 1000).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div style={{ display: "flex", gap: "var(--space-2)" }}>
              {(["soft", "guard", "strict"] as PolicyMode[]).map((mode) => (
                <Button
                  key={mode}
                  variant={status.mode === mode ? "accent" : "surface"}
                  size="sm"
                  onClick={() => onChangeMode(mode)}
                >
                  {MODE_LABELS[mode]}
                </Button>
              ))}
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--space-2)",
                paddingTop: "var(--space-2)",
                borderTop: "var(--border-width) solid var(--border-subtle)",
              }}
            >
              <Button variant="surface" size="sm" onClick={onSetBraveDefault}>
                Set Brave as default browser
              </Button>
              {status.mode !== "soft" && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onPausePolicy();
                    setExpanded(false);
                  }}
                >
                  Emergency pause policy
                </Button>
              )}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setExpanded(false);
                  onOpenSettings();
                }}
              >
                Policy settings
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
