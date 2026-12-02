import { useEffect, useMemo, useRef, useState } from "react";
import { CommandBar } from "@/features/search/CommandBar";
import { GroupSidebar, LibraryView } from "@/features/library/LibraryView";
import { NowPlayingStrip } from "@/features/player/NowPlayingStrip";
import { PolicyChip } from "@/features/policy/PolicyChip";
import { SettingsDrawer } from "@/features/settings/SettingsDrawer";
import { api } from "@/lib/ipc";
import type {
  AppEntry,
  AppGroup,
  AppSettings,
  PolicyMode,
  PolicyStatus,
  ViewMode,
  YoutubeState,
} from "@/types/ipc";
import { Titlebar } from "@/ui/Titlebar";

export function App() {
  const [apps, setApps] = useState<AppEntry[]>([]);
  const [groups, setGroups] = useState<AppGroup[]>([{ id: "all", name: "All Apps", sortOrder: 0 }]);
  const [activeGroupId, setActiveGroupId] = useState("all");
  const [query, setQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [scanning, setScanning] = useState(false);
  const [policyStatus, setPolicyStatus] = useState<PolicyStatus | null>(null);
  const [youtubeState, setYoutubeState] = useState<YoutubeState | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const [loadedApps, loadedGroups, policy, yt, cfg] = await Promise.all([
          api.listApps(),
          api.listGroups(),
          api.getPolicyStatus(),
          api.getYoutubeState(),
          api.getSettings(),
        ]);
        setApps(loadedApps);
        if (loadedGroups.length > 0) setGroups(loadedGroups);
        setPolicyStatus(policy);
        setYoutubeState(yt);
        setSettings(cfg);
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : String(err));
      }
    })();
  }, []);

  useEffect(() => {
    if (!settings) return;
    const root = document.documentElement;
    const resolvedTheme =
      settings.theme === "auto"
        ? window.matchMedia("(prefers-color-scheme: light)").matches
          ? "light"
          : "dark"
        : settings.theme;
    root.setAttribute("data-theme", resolvedTheme);
    root.setAttribute("data-accent", settings.accent);
  }, [settings]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement !== searchRef.current) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if (e.key === "Escape" && settingsOpen) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [settingsOpen]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: apps.filter((a) => !a.hidden).length };
    for (const app of apps) {
      if (app.hidden) continue;
      map[app.groupId] = (map[app.groupId] ?? 0) + 1;
    }
    return map;
  }, [apps]);

  const filteredApps = useMemo(() => {
    const q = query.trim().toLowerCase();
    return apps
      .filter((a) => !a.hidden)
      .filter((a) => activeGroupId === "all" || a.groupId === activeGroupId)
      .filter((a) => !q || a.name.toLowerCase().includes(q) || a.executablePath.toLowerCase().includes(q))
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.launchCount - a.launchCount);
  }, [apps, activeGroupId, query]);

  const handleLaunch = async (appId: string) => {
    try {
      await api.launchApp(appId);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRescan = async () => {
    setScanning(true);
    try {
      const discovered = await api.discoverApps();
      setApps(discovered);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    } finally {
      setScanning(false);
    }
  };

  const handleChangePolicyMode = async (mode: PolicyMode) => {
    try {
      const next = await api.setPolicyMode(mode);
      setPolicyStatus(next);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleUpdateSettings = async (next: AppSettings) => {
    try {
      const saved = await api.updateSettings(next);
      setSettings(saved);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleOpenYoutube = async (url?: string) => {
    try {
      const state = await api.openYoutubePlayer(url);
      setYoutubeState(state);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  return (
    <div className="app-shell">
      <Titlebar
        rightSlot={<PolicyChip status={policyStatus} onClick={() => setSettingsOpen(true)} />}
      />

      {errorBanner && (
        <div
          role="alert"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "var(--space-2) var(--space-6)",
            background: "var(--bg-raised)",
            borderBottom: "var(--border-width) solid var(--status-danger)",
            color: "var(--text-primary)",
            fontSize: "var(--text-xs)",
          }}
        >
          <span>{errorBanner}</span>
          <button type="button" onClick={() => setErrorBanner(null)} style={{ color: "var(--text-secondary)" }}>
            Dismiss
          </button>
        </div>
      )}

      <div className="workspace">
        <GroupSidebar
          groups={groups}
          activeGroupId={activeGroupId}
          counts={counts}
          onSelectGroup={setActiveGroupId}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        <main className="main-pane">
          <div className="main-header">
            <CommandBar
              query={query}
              onQueryChange={setQuery}
              onSubmitFirst={() => {
                if (query.trim().startsWith("http")) {
                  void handleOpenYoutube(query.trim());
                } else if (filteredApps[0]) {
                  void handleLaunch(filteredApps[0].id);
                }
              }}
              inputRef={searchRef}
            />
          </div>

          <div className="main-content">
            <LibraryView
              apps={filteredApps}
              viewMode={viewMode}
              onViewModeChange={setViewMode}
              onLaunch={handleLaunch}
              onRescan={handleRescan}
              scanning={scanning}
            />
          </div>

          <NowPlayingStrip state={youtubeState} onOpen={handleOpenYoutube} />
        </main>
      </div>

      <SettingsDrawer
        open={settingsOpen}
        settings={settings}
        policyStatus={policyStatus}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onChangePolicyMode={handleChangePolicyMode}
      />
    </div>
  );
}
