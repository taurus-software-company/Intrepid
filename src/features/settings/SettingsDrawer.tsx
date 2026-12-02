import { X } from "lucide-react";
import { Button } from "@/ui/Button";
import type { AccentColor, AppSettings, PolicyMode, PolicyStatus, ThemeMode } from "@/types/ipc";

interface SettingsDrawerProps {
  open: boolean;
  settings: AppSettings | null;
  policyStatus: PolicyStatus | null;
  onClose: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onChangePolicyMode: (mode: PolicyMode) => void;
}

export function SettingsDrawer({
  open,
  settings,
  policyStatus,
  onClose,
  onUpdateSettings,
  onChangePolicyMode,
}: SettingsDrawerProps) {
  if (!open || !settings) return null;

  const setTheme = (theme: ThemeMode) => onUpdateSettings({ ...settings, theme });
  const setAccent = (accent: AccentColor) => onUpdateSettings({ ...settings, accent });

  return (
    <div
      role="dialog"
      aria-label="Settings"
      style={{
        position: "fixed",
        inset: 0,
        background: "var(--bg-scrim)",
        display: "flex",
        justifyContent: "flex-end",
        zIndex: 50,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "380px",
          height: "100%",
          background: "var(--bg-surface)",
          borderLeft: "var(--border-width) solid var(--border-default)",
          padding: "var(--space-6)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-6)",
          overflowY: "auto",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <h2 style={{ margin: 0, fontSize: "var(--text-lg)", fontWeight: "var(--weight-semibold)" }}>
            Settings
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close settings">
            <X size={16} strokeWidth={1.5} />
          </Button>
        </div>

        <section style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
          <span className="mono" style={{ fontSize: "var(--text-xs)", color: "var(--text-tertiary)" }}>
            Browser Policy
          </span>
          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            {(["soft", "guard", "strict"] as PolicyMode[]).map((mode) => (
              <Button
                key={mode}
                variant={policyStatus?.mode === mode ? "accent" : "surface"}
                size="sm"
                onClick={() => onChangePolicyMode(mode)}
              >
                {mode[0].toUpperCase() + mode.slice(1)}
              </Button>
            ))}
          </div>
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
            {policyStatus?.braveInstalled
              ? `Brave detected at ${policyStatus.bravePath}`
              : "Brave was not found. Install Brave to enable routing and enforcement."}
          </p>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: "var(--space-3)" }}>
          <span className="mono" style={{ fontSize: "var(--text-xs)", color: "var(--text-tertiary)" }}>
            Appearance
          </span>
          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            {(["dark", "light", "auto"] as ThemeMode[]).map((theme) => (
              <Button
                key={theme}
                variant={settings.theme === theme ? "accent" : "surface"}
                size="sm"
                onClick={() => setTheme(theme)}
              >
                {theme[0].toUpperCase() + theme.slice(1)}
              </Button>
            ))}
          </div>
          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            {(["ember", "moss", "steel"] as AccentColor[]).map((accent) => (
              <Button
                key={accent}
                variant={settings.accent === accent ? "accent" : "surface"}
                size="sm"
                onClick={() => setAccent(accent)}
              >
                {accent[0].toUpperCase() + accent.slice(1)}
              </Button>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
