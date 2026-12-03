import { open as openFileDialog } from "@tauri-apps/plugin-dialog";
import { Download, Eye, FolderOpen, Plus, Upload, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/ui/Button";
import type {
  AccentColor,
  AppEntry,
  AppSettings,
  BootShellStatus,
  ConfigExport,
  PolicyMode,
  PolicyStatus,
  ThemeMode,
} from "@/types/ipc";

interface SettingsDrawerProps {
  open: boolean;
  settings: AppSettings | null;
  policyStatus: PolicyStatus | null;
  bootShellStatus: BootShellStatus | null;
  hiddenApps: AppEntry[];
  onClose: () => void;
  onUpdateSettings: (next: AppSettings) => void;
  onChangePolicyMode: (mode: PolicyMode) => void;
  onPausePolicy: () => void;
  onRollbackStrict: () => void;
  onSetBraveDefault: () => void;
  onToggleBootShell: (enabled: boolean) => void;
  onLaunchDesktop: () => void;
  onUnhideApp: (appId: string) => void;
  onExportConfig: () => Promise<ConfigExport>;
  onImportConfig: (config: ConfigExport) => Promise<void>;
}

const HOTKEY_PRESETS = ["Alt+Space", "Ctrl+Space", "Alt+Shift+Space", "Ctrl+Shift+Space"];

export function SettingsDrawer({
  open,
  settings,
  policyStatus,
  bootShellStatus,
  hiddenApps,
  onClose,
  onUpdateSettings,
  onChangePolicyMode,
  onPausePolicy,
  onRollbackStrict,
  onSetBraveDefault,
  onToggleBootShell,
  onLaunchDesktop,
  onUnhideApp,
  onExportConfig,
  onImportConfig,
}: SettingsDrawerProps) {
  const [newProcess, setNewProcess] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!open || !settings) return null;

  const setTheme = (theme: ThemeMode) => onUpdateSettings({ ...settings, theme });
  const setAccent = (accent: AccentColor) => onUpdateSettings({ ...settings, accent });

  const handleAddBlocked = () => {
    const cleaned = newProcess.trim().toLowerCase();
    if (!cleaned) return;
    const withExe = cleaned.endsWith(".exe") ? cleaned : `${cleaned}.exe`;
    if (!settings.blockedBrowsers.includes(withExe)) {
      onUpdateSettings({
        ...settings,
        blockedBrowsers: [...settings.blockedBrowsers, withExe],
      });
    }
    setNewProcess("");
  };

  const handleRemoveBlocked = (proc: string) => {
    onUpdateSettings({
      ...settings,
      blockedBrowsers: settings.blockedBrowsers.filter((b) => b !== proc),
    });
  };

  const handleBrowseBrave = async () => {
    const selected = await openFileDialog({
      multiple: false,
      filters: [{ name: "Brave Browser", extensions: ["exe"] }],
    });
    if (typeof selected === "string") {
      onUpdateSettings({ ...settings, customBravePath: selected });
    }
  };

  const handleBrowseProfile = async () => {
    const selected = await openFileDialog({ directory: true, multiple: false });
    if (typeof selected === "string") {
      onUpdateSettings({ ...settings, youtubeProfilePath: selected });
    }
  };

  const handleExport = async () => {
    const data = await onExportConfig();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "intrepid-config.json";
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage("Configuration exported.");
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ConfigExport;
      await onImportConfig(parsed);
      setStatusMessage("Configuration imported.");
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : "Failed to import JSON.");
    }
  };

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
          width: "420px",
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

        {statusMessage && (
          <div
            className="mono"
            style={{
              padding: "var(--space-2) var(--space-3)",
              borderRadius: "var(--radius-sm)",
              border: "var(--border-width) solid var(--border-default)",
              background: "var(--bg-raised)",
              fontSize: "var(--text-xs)",
              color: "var(--text-secondary)",
            }}
          >
            {statusMessage}
          </div>
        )}

        {/* Browser Policy */}
        <section style={sectionStyle}>
          <span className="mono" style={labelStyle}>
            Browser Policy
          </span>
          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            {(["soft", "guard", "strict"] as PolicyMode[]).map((mode) => (
              <Button
                key={mode}
                variant={policyStatus?.mode === mode ? "accent" : "surface"}
                size="sm"
                onClick={() => {
                  if (
                    mode === "strict" &&
                    policyStatus?.mode !== "strict" &&
                    !window.confirm(
                      "Strict mode applies system-wide Image File Execution Options (IFEO) blocks via UAC elevation. A rollback script is written first so you can undo at any time. Continue?"
                    )
                  ) {
                    return;
                  }
                  onChangePolicyMode(mode);
                }}
              >
                {mode[0].toUpperCase() + mode.slice(1)}
              </Button>
            ))}
          </div>
          {policyStatus?.mode === "strict" && (
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "var(--space-2)" }}>
              <span style={{ fontSize: "var(--text-xs)", color: "var(--status-warning)" }}>
                Strict IFEO rules active.
              </span>
              <Button variant="surface" size="sm" onClick={onRollbackStrict}>
                Rollback Strict
              </Button>
            </div>
          )}
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
            {policyStatus?.braveInstalled
              ? `Brave detected at ${policyStatus.bravePath}`
              : "Brave was not found. Locate brave.exe or install Brave to enable routing."}
          </p>
          <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
            <Button variant="surface" size="sm" onClick={() => void handleBrowseBrave()}>
              <FolderOpen size={13} strokeWidth={1.5} />
              Locate Brave
            </Button>
            <Button variant="surface" size="sm" onClick={onSetBraveDefault}>
              Set Brave as default
            </Button>
            {policyStatus?.mode === "strict" && (
              <Button variant="surface" size="sm" onClick={onRollbackStrict}>
                Rollback Strict rules
              </Button>
            )}
            {policyStatus?.mode !== "soft" && (
              <Button variant="ghost" size="sm" onClick={onPausePolicy}>
                Emergency pause
              </Button>
            )}
          </div>
          {policyStatus?.mode === "strict" && (
            <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--status-warning)" }}>
              Strict mode writes IFEO debugger blocks for listed browsers. Use Rollback Strict rules to restore registry entries.
            </span>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)", marginTop: "var(--space-2)" }}>
            <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
              Blocked browser processes (Guard mode)
            </span>
            <div style={{ display: "flex", gap: "var(--space-2)" }}>
              <input
                type="text"
                value={newProcess}
                onChange={(e) => setNewProcess(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddBlocked();
                  }
                }}
                placeholder="e.g. waterfox.exe"
                style={{ ...inputStyle, flex: 1 }}
              />
              <Button variant="surface" size="sm" onClick={handleAddBlocked}>
                <Plus size={13} strokeWidth={1.5} />
                Add
              </Button>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-1)" }}>
              {settings.blockedBrowsers.map((proc) => (
                <span
                  key={proc}
                  className="mono"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "var(--space-1)",
                    padding: "2px var(--space-2)",
                    borderRadius: "var(--radius-xs)",
                    border: "var(--border-width) solid var(--border-subtle)",
                    background: "var(--bg-raised)",
                    fontSize: "var(--text-2xs)",
                    color: "var(--text-secondary)",
                  }}
                >
                  {proc}
                  <button
                    type="button"
                    aria-label={`Remove ${proc}`}
                    onClick={() => handleRemoveBlocked(proc)}
                    style={{ color: "var(--text-tertiary)", display: "flex" }}
                  >
                    <X size={10} strokeWidth={1.5} />
                  </button>
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* YouTube Player */}
        <section style={sectionStyle}>
          <span className="mono" style={labelStyle}>
            YouTube Player
          </span>
          <div style={{ display: "flex", gap: "var(--space-2)", alignItems: "center" }}>
            <input
              type="text"
              value={settings.youtubeProfilePath}
              onChange={(e) =>
                onUpdateSettings({ ...settings, youtubeProfilePath: e.target.value })
              }
              placeholder="Dedicated Brave profile directory"
              style={{ ...inputStyle, flex: 1 }}
            />
            <Button variant="surface" size="sm" onClick={() => void handleBrowseProfile()}>
              <FolderOpen size={13} strokeWidth={1.5} />
            </Button>
          </div>
          <div style={{ display: "flex", gap: "var(--space-2)", alignItems: "center" }}>
            <label style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", flex: 1 }}>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                Width
              </span>
              <input
                type="number"
                min={480}
                max={3840}
                value={settings.youtubeWidth}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, youtubeWidth: Number(e.target.value) || 1200 })
                }
                style={{ ...inputStyle, width: "84px" }}
              />
            </label>
            <label style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", flex: 1 }}>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                Height
              </span>
              <input
                type="number"
                min={360}
                max={2160}
                value={settings.youtubeHeight}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, youtubeHeight: Number(e.target.value) || 760 })
                }
                style={{ ...inputStyle, width: "84px" }}
              />
            </label>
          </div>
          <ToggleRow
            label="Enable Brave Shields in YouTube window"
            checked={settings.youtubeShields}
            onChange={(youtubeShields) => onUpdateSettings({ ...settings, youtubeShields })}
          />
        </section>

        {/* System & Hotkey */}
        <section style={sectionStyle}>
          <span className="mono" style={labelStyle}>
            System
          </span>
          <label style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
            <span style={{ fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
              Global launcher hotkey
            </span>
            <select
              value={settings.hotkey}
              onChange={(e) => onUpdateSettings({ ...settings, hotkey: e.target.value })}
              style={inputStyle}
            >
              {HOTKEY_PRESETS.map((hk) => (
                <option key={hk} value={hk}>
                  {hk}
                </option>
              ))}
            </select>
          </label>
          <ToggleRow
            label="Launch Intrepid on Windows startup"
            checked={settings.launchOnStartup}
            onChange={(launchOnStartup) => onUpdateSettings({ ...settings, launchOnStartup })}
          />
          <ToggleRow
            label="Minimize to system tray on close"
            checked={settings.minimizeToTray}
            onChange={(minimizeToTray) => onUpdateSettings({ ...settings, minimizeToTray })}
          />
        </section>

        {/* Appearance */}
        <section style={sectionStyle}>
          <span className="mono" style={labelStyle}>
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

        {/* Hidden Apps */}
        {hiddenApps.length > 0 && (
          <section style={sectionStyle}>
            <span className="mono" style={labelStyle}>
              Hidden Apps · {hiddenApps.length}
            </span>
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-1)" }}>
              {hiddenApps.map((app) => (
                <div
                  key={app.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "var(--space-1) var(--space-2)",
                    borderRadius: "var(--radius-sm)",
                    background: "var(--bg-app)",
                  }}
                >
                  <span style={{ fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
                    {app.name}
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => onUnhideApp(app.id)}>
                    <Eye size={12} strokeWidth={1.5} />
                    Unhide
                  </Button>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Backup & Restore */}
        <section style={sectionStyle}>
          <span className="mono" style={labelStyle}>
            Configuration
          </span>
          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            <Button variant="surface" size="sm" onClick={() => void handleExport()}>
              <Download size={13} strokeWidth={1.5} />
              Export JSON
            </Button>
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "var(--space-2)",
                height: "28px",
                padding: "0 var(--space-3)",
                borderRadius: "var(--radius-sm)",
                border: "var(--border-width) solid var(--border-default)",
                background: "var(--bg-raised)",
                fontSize: "var(--text-xs)",
                fontWeight: "var(--weight-medium)",
                cursor: "pointer",
              }}
            >
              <Upload size={13} strokeWidth={1.5} />
              Import JSON
              <input
                type="file"
                accept="application/json,.json"
                style={{ display: "none" }}
                onChange={(e) => void handleImportFile(e.target.files?.[0])}
              />
            </label>
          </div>
        </section>

        <section style={sectionStyle}>
          <span className="mono" style={labelStyle}>
            Windows Boot Shell
          </span>
          <p style={{ margin: 0, fontSize: "var(--text-xs)", color: "var(--text-secondary)" }}>
            {bootShellStatus?.enabled
              ? "Intrepid is set as your Windows sign-in shell instead of explorer.exe. Sign out or reboot to apply."
              : "Standard Windows desktop (explorer.exe) is active. Enable Boot Shell to launch Intrepid directly on sign-in."}
          </p>
          <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap" }}>
            <Button
              variant={bootShellStatus?.enabled ? "surface" : "accent"}
              size="sm"
              onClick={() => onToggleBootShell(!bootShellStatus?.enabled)}
            >
              {bootShellStatus?.enabled ? "Restore Windows Shell" : "Set as Boot Shell"}
            </Button>
            <Button variant="surface" size="sm" onClick={onLaunchDesktop}>
              <FolderOpen size={13} strokeWidth={1.5} />
              Launch Desktop (explorer.exe)
            </Button>
          </div>
          {bootShellStatus?.restoreScriptPath && (
            <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
              Recovery script: {bootShellStatus.restoreScriptPath}
            </span>
          )}
        </section>

        {/* AI Desktop Helper */}
        <section style={sectionStyle}>
          <span className="mono" style={labelStyle}>
            AI Desktop Helper
          </span>
          <div style={{ display: "flex", gap: "var(--space-2)" }}>
            {(["local", "gemini", "openai"] as const).map((provider) => (
              <Button
                key={provider}
                variant={settings.aiProvider === provider ? "accent" : "surface"}
                size="sm"
                onClick={() => onUpdateSettings({ ...settings, aiProvider: provider })}
              >
                {provider === "local" ? "Local" : provider === "gemini" ? "Gemini" : "OpenAI"}
              </Button>
            ))}
          </div>
          {settings.aiProvider !== "local" && (
            <>
              <input
                type="text"
                value={settings.aiModel}
                onChange={(e) => onUpdateSettings({ ...settings, aiModel: e.target.value })}
                placeholder={settings.aiProvider === "openai" ? "gpt-4o-mini" : "gemini-2.5-flash"}
                style={inputStyle}
              />
              <input
                type="password"
                value={settings.aiApiKey}
                onChange={(e) => onUpdateSettings({ ...settings, aiApiKey: e.target.value })}
                placeholder={`Enter ${settings.aiProvider} API key (stored locally)`}
                style={inputStyle}
              />
            </>
          )}
          <ToggleRow
            label="Auto-organize Desktop on startup"
            checked={settings.autoOrganizeDesktop}
            onChange={(autoOrganizeDesktop) =>
              onUpdateSettings({ ...settings, autoOrganizeDesktop })
            }
          />
        </section>

        <div
          className="mono"
          style={{
            paddingTop: "var(--space-3)",
            borderTop: "var(--border-width) solid var(--border-subtle)",
            fontSize: "var(--text-2xs)",
            color: "var(--text-tertiary)",
            display: "flex",
            justifyContent: "space-between",
          }}
        >
          <span>Intrepid v1.5.0</span>
          <span>Local-first · Zero telemetry</span>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "var(--space-3)",
        cursor: "pointer",
        fontSize: "var(--text-xs)",
        color: "var(--text-secondary)",
      }}
    >
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        style={{ accentColor: "var(--accent-default)" }}
      />
    </label>
  );
}

const sectionStyle: React.CSSProperties = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-3)",
  paddingTop: "var(--space-3)",
  borderTop: "var(--border-width) solid var(--border-subtle)",
};

const labelStyle: React.CSSProperties = {
  fontSize: "var(--text-xs)",
  color: "var(--text-tertiary)",
};

const inputStyle: React.CSSProperties = {
  height: "28px",
  padding: "0 var(--space-2)",
  borderRadius: "var(--radius-sm)",
  border: "var(--border-width) solid var(--border-default)",
  background: "var(--bg-app)",
  fontSize: "var(--text-xs)",
  color: "var(--text-primary)",
  outline: "none",
};
