import { listen } from "@tauri-apps/api/event";
import { useEffect, useMemo, useRef, useState } from "react";
import { ActionPalette } from "@/features/library/ActionPalette";
import { AppModal } from "@/features/library/AppModal";
import { GroupSidebar, LibraryView, type SortMode } from "@/features/library/LibraryView";
import { ShortcutsModal } from "@/features/library/ShortcutsModal";
import { AiHelperDrawer } from "@/features/assistant/AiHelperDrawer";
import { NotesDrawer } from "@/features/notes/NotesDrawer";
import { NowPlayingStrip } from "@/features/player/NowPlayingStrip";
import { PolicyChip } from "@/features/policy/PolicyChip";
import { CommandBar } from "@/features/search/CommandBar";
import { SettingsDrawer } from "@/features/settings/SettingsDrawer";
import { ProcessManagerModal } from "@/features/system/ProcessManagerModal";
import {
  evaluateColorConversion,
  evaluateMathExpression,
  evaluateUnitConversion,
  evaluateUtilityExpression,
  generateStrongPassword,
  isWindowsPath,
  matchLauncherCommands,
  parseTimerExpression,
  playTimerChime,
  type LauncherCommand,
} from "@/lib/commandParser";
import { rankApps } from "@/lib/fuzzy";
import { api } from "@/lib/ipc";
import type {
  AccentColor,
  AddAppPayload,
  AiAssistantAction,
  AppEntry,
  AppGroup,
  AppSettings,
  BootShellStatus,
  ConfigExport,
  PolicyMode,
  PolicyStatus,
  SystemStats,
  ThemeMode,
  UpdateAppPayload,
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
  const [sortMode, setSortMode] = useState<SortMode>("smart");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [policyStatus, setPolicyStatus] = useState<PolicyStatus | null>(null);
  const [youtubeState, setYoutubeState] = useState<YoutubeState | null>(null);
  const [settings, setSettings] = useState<AppSettings | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [notesOpen, setNotesOpen] = useState(false);
  const [processesOpen, setProcessesOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [appModalOpen, setAppModalOpen] = useState(false);
  const [editingApp, setEditingApp] = useState<AppEntry | null>(null);
  const [actionApp, setActionApp] = useState<AppEntry | null>(null);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [copiedResult, setCopiedResult] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [timerRemaining, setTimerRemaining] = useState<number | null>(null);
  const [bootShellStatus, setBootShellStatus] = useState<BootShellStatus | null>(null);
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  const searchRef = useRef<HTMLInputElement>(null);

  const reloadAll = async () => {
    const [loadedApps, loadedGroups, policy, yt, cfg, bootShell, stats] = await Promise.all([
      api.listApps(),
      api.listGroups(),
      api.getPolicyStatus(),
      api.getYoutubeState(),
      api.getSettings(),
      api.getBootShellStatus(),
      api.getSystemStats(),
    ]);
    setApps(loadedApps);
    if (loadedGroups.length > 0) setGroups(loadedGroups);
    setPolicyStatus(policy);
    setYoutubeState(yt);
    setSettings(cfg);
    setBootShellStatus(bootShell);
    setSystemStats(stats);
  };

  useEffect(() => {
    const timer = window.setInterval(() => {
      void api.getSystemStats().then(setSystemStats).catch(() => {});
    }, 4000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (timerRemaining === null) return;
    if (timerRemaining <= 0) {
      setTimerRemaining(null);
      playTimerChime();
      showToast("Focus timer finished");
      return;
    }
    const id = window.setTimeout(() => {
      setTimerRemaining((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [timerRemaining]);

  useEffect(() => {
    if (timerRemaining === null) return;
    if (timerRemaining <= 0) {
      setTimerRemaining(null);
      playTimerChime();
      showToast("Focus timer finished");
      return;
    }
    const id = window.setTimeout(() => {
      setTimerRemaining((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => window.clearTimeout(id);
  }, [timerRemaining]);

  useEffect(() => {
    void (async () => {
      try {
        await reloadAll();
        // Extract missing icons in background without blocking initial UI render
        const withIcons = await api.extractMissingIcons();
        setApps(withIcons);
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : String(err));
      }
    })();
  }, []);

  useEffect(() => {
    const unlisteners: Array<() => void> = [];
    void (async () => {
      unlisteners.push(
        await listen("launcher://focus-search", () => {
          searchRef.current?.focus();
          searchRef.current?.select();
        })
      );
      unlisteners.push(
        await listen("tray://open-youtube", () => {
          void handleOpenYoutube();
        })
      );
      unlisteners.push(
        await listen("tray://pause-policy", () => {
          void handlePausePolicy();
        })
      );
    })();
    return () => {
      for (const unlisten of unlisteners) unlisten();
    };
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

  const blockedSet = useMemo(() => {
    const list = policyStatus?.blockedProcesses ?? settings?.blockedBrowsers ?? [];
    return new Set(list.map((b) => b.toLowerCase()));
  }, [policyStatus, settings]);

  const visibleApps = useMemo(() => {
    return apps.filter((a) => {
      if (a.hidden) return false;
      const exeName = a.executablePath.split(/[\\/]/).pop()?.toLowerCase() ?? "";
      if (blockedSet.has(exeName)) return false;
      return true;
    });
  }, [apps, blockedSet]);

  const hiddenApps = useMemo(() => apps.filter((a) => a.hidden), [apps]);

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: visibleApps.length };
    for (const app of visibleApps) {
      map[app.groupId] = (map[app.groupId] ?? 0) + 1;
    }
    return map;
  }, [visibleApps]);

  const filteredApps = useMemo(() => {
    const inGroup = visibleApps.filter(
      (a) => activeGroupId === "all" || a.groupId === activeGroupId
    );
    const ranked = rankApps(inGroup, query);
    if (query.trim().length > 0 || sortMode === "smart") return ranked;

    const copy = [...ranked];
    if (sortMode === "name") {
      copy.sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortMode === "frequent") {
      copy.sort((a, b) => b.launchCount - a.launchCount || a.name.localeCompare(b.name));
    } else if (sortMode === "recent") {
      copy.sort((a, b) => (b.lastLaunchedAt ?? 0) - (a.lastLaunchedAt ?? 0) || a.name.localeCompare(b.name));
    }
    return copy;
  }, [visibleApps, activeGroupId, query, sortMode]);

  const recentApps = useMemo(() => {
    if (activeGroupId !== "all" || query.trim().length > 0) return [];
    return [...visibleApps]
      .filter((a) => a.lastLaunchedAt !== null)
      .sort((a, b) => (b.lastLaunchedAt ?? 0) - (a.lastLaunchedAt ?? 0))
      .slice(0, 4);
  }, [visibleApps, activeGroupId, query]);

  const mathResult = useMemo(() => evaluateMathExpression(query), [query]);
  const conversionResult = useMemo(
    () => (mathResult === null ? evaluateUnitConversion(query) : null),
    [query, mathResult]
  );
  const colorResult = useMemo(
    () => (mathResult === null && conversionResult === null ? evaluateColorConversion(query) : null),
    [query, mathResult, conversionResult]
  );
  const utilityResult = useMemo(
    () =>
      mathResult === null && conversionResult === null && colorResult === null
        ? evaluateUtilityExpression(query)
        : null,
    [query, mathResult, conversionResult, colorResult]
  );
  const timerSpec = useMemo(() => parseTimerExpression(query), [query]);
  const matchedCommands = useMemo(() => matchLauncherCommands(query), [query]);
  const localPath = useMemo(
    () => (isWindowsPath(query) ? query.trim() : null),
    [query]
  );
  const braveSearchQuery = useMemo(() => {
    const trimmed = query.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith("?")) {
      const q = trimmed.slice(1).trim();
      return q.length > 0 ? q : null;
    }
    if (
      mathResult === null &&
      conversionResult === null &&
      colorResult === null &&
      utilityResult === null &&
      timerSpec === null &&
      matchedCommands.length === 0 &&
      localPath === null &&
      !trimmed.startsWith(">") &&
      !trimmed.startsWith("http://") &&
      !trimmed.startsWith("https://") &&
      filteredApps.length === 0
    ) {
      return trimmed;
    }
    return null;
  }, [
    query,
    mathResult,
    conversionResult,
    colorResult,
    utilityResult,
    timerSpec,
    matchedCommands.length,
    localPath,
    filteredApps.length,
  ]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query, activeGroupId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";

      if (e.key === "Escape") {
        if (actionApp) {
          setActionApp(null);
        } else if (shortcutsOpen) {
          setShortcutsOpen(false);
        } else if (processesOpen) {
          setProcessesOpen(false);
        } else if (aiOpen) {
          setAiOpen(false);
        } else if (notesOpen) {
          setNotesOpen(false);
        } else if (appModalOpen) {
          setAppModalOpen(false);
        } else if (settingsOpen) {
          setSettingsOpen(false);
        } else if (query) {
          setQuery("");
        }
        return;
      }

      if (e.key === "F1") {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "i") {
        e.preventDefault();
        setAiOpen((v) => !v);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        setNotesOpen((v) => !v);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === "p") {
        e.preventDefault();
        setProcessesOpen((v) => !v);
        return;
      }

      if (settingsOpen || appModalOpen || actionApp || shortcutsOpen || notesOpen || processesOpen || aiOpen) return;

      if (e.key === "/" && document.activeElement !== searchRef.current && !isInput) {
        e.preventDefault();
        searchRef.current?.focus();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const current = filteredApps[selectedIndex];
        if (current) setActionApp(current);
      } else if (!isInput && e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setEditingApp(null);
        setAppModalOpen(true);
      } else if (!isInput && e.key === "Tab") {
        e.preventDefault();
        const idx = groups.findIndex((g) => g.id === activeGroupId);
        const nextIdx = e.shiftKey
          ? (idx - 1 + groups.length) % groups.length
          : (idx + 1) % groups.length;
        if (groups[nextIdx]) setActiveGroupId(groups[nextIdx].id);
      } else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        if (filteredApps.length > 0 && !isInput) {
          e.preventDefault();
          setSelectedIndex((i) => Math.min(i + 1, filteredApps.length - 1));
        }
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        if (filteredApps.length > 0 && !isInput) {
          e.preventDefault();
          setSelectedIndex((i) => Math.max(i - 1, 0));
        }
      } else if (e.key === "Enter" && !isInput) {
        const current = filteredApps[selectedIndex];
        if (current) {
          e.preventDefault();
          void handleLaunch(current.id);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    settingsOpen,
    appModalOpen,
    actionApp,
    query,
    filteredApps,
    selectedIndex,
    groups,
    activeGroupId,
  ]);

  const handleLaunch = async (appId: string) => {
    try {
      await api.launchApp(appId);
      setApps((prev) =>
        prev.map((a) =>
          a.id === appId
            ? { ...a, launchCount: a.launchCount + 1, lastLaunchedAt: Math.floor(Date.now() / 1000) }
            : a
        )
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRescan = async () => {
    setScanning(true);
    try {
      const discovered = await api.discoverApps();
      setApps(discovered);
      const withIcons = await api.extractMissingIcons();
      setApps(withIcons);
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
      if (settings) setSettings({ ...settings, policyMode: mode });
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePausePolicy = async () => {
    try {
      const next = await api.pausePolicy();
      setPolicyStatus(next);
      if (settings) setSettings({ ...settings, policyMode: "soft" });
      showToast("Browser policy paused");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRollbackStrict = async () => {
    try {
      const next = await api.rollbackStrictPolicy();
      setPolicyStatus(next);
      if (settings) setSettings({ ...settings, policyMode: "guard" });
      showToast("Strict IFEO rules rolled back");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleUpdateSettings = async (next: AppSettings) => {
    try {
      const saved = await api.updateSettings(next);
      setSettings(saved);
      const status = await api.getPolicyStatus();
      setPolicyStatus(status);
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

  const handleCloseYoutube = async () => {
    try {
      const state = await api.closeYoutubePlayer();
      setYoutubeState(state);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleLaunchAdmin = async (appId: string) => {
    try {
      await api.launchAppAdmin(appId);
      setApps((prev) =>
        prev.map((a) =>
          a.id === appId
            ? { ...a, launchCount: a.launchCount + 1, lastLaunchedAt: Math.floor(Date.now() / 1000) }
            : a
        )
      );
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCopyResult = () => {
    const val = mathResult ?? conversionResult ?? colorResult?.display ?? utilityResult?.value ?? null;
    if (val === null) return;
    void navigator.clipboard.writeText(val).then(() => {
      setCopiedResult(true);
      showToast(`Copied ${val}`);
      setTimeout(() => setCopiedResult(false), 1200);
    });
  };

  const handleStartTimer = (seconds: number, label: string) => {
    setTimerRemaining(seconds);
    setQuery("");
    showToast(`Timer started (${label})`);
  };

  const handleBraveSearch = (searchQuery: string) => {
    const url = `https://search.brave.com/search?q=${encodeURIComponent(searchQuery)}`;
    void api.openUrlInBrave(url).catch((err) => {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    });
  };

  const handleRunCommand = (id: LauncherCommand["id"]) => {
    setQuery("");
    if (id === "rescan") {
      void handleRescan();
    } else if (id === "add") {
      setEditingApp(null);
      setAppModalOpen(true);
    } else if (id === "youtube") {
      void handleOpenYoutube();
    } else if (id === "ai") {
      setAiOpen(true);
    } else if (id === "notes") {
      setNotesOpen(true);
    } else if (id === "ps") {
      setProcessesOpen(true);
    } else if (id === "uuid") {
      const generated = crypto.randomUUID();
      void navigator.clipboard.writeText(generated).then(() => showToast(`Copied ${generated}`));
    } else if (id === "now") {
      const epoch = String(Math.floor(Date.now() / 1000));
      void navigator.clipboard.writeText(epoch).then(() => showToast(`Copied epoch ${epoch}`));
    } else if (id === "pass") {
      const pwd = generateStrongPassword();
      void navigator.clipboard.writeText(pwd).then(() => showToast("Generated password copied"));
    } else if (id === "timer") {
      handleStartTimer(25 * 60, "25m");
    } else if (id === "shortcuts") {
      setShortcutsOpen(true);
    } else if (id === "settings") {
      setSettingsOpen(true);
    } else if (
      id === "lock" ||
      id === "sleep" ||
      id === "explorer" ||
      id === "taskmgr" ||
      id === "terminal" ||
      id === "signout" ||
      id === "restart"
    ) {
      void api.runSystemAction(id).catch((err) => {
        setErrorBanner(err instanceof Error ? err.message : String(err));
      });
    }
  };

  const handleOpenPath = (path: string) => {
    void api.openPathInExplorer(path).catch((err) => {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    });
  };

  const handleToggleBootShell = async (enabled: boolean) => {
    try {
      const next = await api.setBootShell(enabled);
      setBootShellStatus(next);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleSubmitCommandBar = () => {
    const trimmed = query.trim();
    if (timerSpec !== null) {
      handleStartTimer(timerSpec.seconds, timerSpec.label);
      return;
    }
    if (
      mathResult !== null ||
      conversionResult !== null ||
      colorResult !== null ||
      utilityResult !== null
    ) {
      handleCopyResult();
      return;
    }
    if (matchedCommands.length > 0) {
      handleRunCommand(matchedCommands[0].id);
      return;
    }
    if (localPath !== null) {
      handleOpenPath(localPath);
      return;
    }
    if (braveSearchQuery !== null && trimmed.startsWith("?")) {
      handleBraveSearch(braveSearchQuery);
      return;
    }
    if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
      let isYoutubeHost = false;
      try {
        const parsedUrl = new URL(trimmed);
        const host = parsedUrl.hostname.toLowerCase();
        isYoutubeHost =
          host === "youtube.com" ||
          host.endsWith(".youtube.com") ||
          host === "youtu.be" ||
          host.endsWith(".youtu.be");
      } catch {
        isYoutubeHost = false;
      }

      if (isYoutubeHost) {
        void handleOpenYoutube(trimmed);
      } else {
        void api.openUrlInBrave(trimmed).catch((err) => {
          setErrorBanner(err instanceof Error ? err.message : String(err));
        });
      }
      return;
    }
    const target = filteredApps[selectedIndex] ?? filteredApps[0];
    if (target) {
      void handleLaunch(target.id);
    } else if (braveSearchQuery !== null) {
      handleBraveSearch(braveSearchQuery);
    }
  };

  const handleCreateGroup = async (name: string) => {
    try {
      const created = await api.createGroup(name);
      setGroups((prev) => [...prev, created]);
      setActiveGroupId(created.id);
      showToast(`Created group “${created.name}”`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRenameGroup = async (id: string, name: string) => {
    try {
      await api.renameGroup(id, name);
      setGroups((prev) => prev.map((g) => (g.id === id ? { ...g, name } : g)));
      showToast(`Renamed group to “${name}”`);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteGroup = async (id: string) => {
    try {
      await api.deleteGroup(id);
      setGroups((prev) => prev.filter((g) => g.id !== id));
      setApps((prev) => prev.map((a) => (a.groupId === id ? { ...a, groupId: "all" } : a)));
      if (activeGroupId === id) setActiveGroupId("all");
      showToast("Group removed");
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAddApp = async (payload: AddAppPayload) => {
    try {
      const created = await api.addManualApp(payload);
      setApps((prev) => [created, ...prev]);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleUpdateApp = async (payload: UpdateAppPayload) => {
    try {
      const updated = await api.updateApp(payload);
      setApps((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDeleteApp = async (appId: string) => {
    try {
      await api.deleteApp(appId);
      setApps((prev) => prev.filter((a) => a.id !== appId));
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : String(err));
    }
  };

  const handleImportConfig = async (config: ConfigExport) => {
    await api.importConfig(config);
    await reloadAll();
  };

  const handleExecuteAiAction = async (action: AiAssistantAction) => {
    if (action.kind === "launch_app") {
      await handleLaunch(action.payload);
    } else if (action.kind === "pin_app") {
      await handleUpdateApp({ id: action.payload, pinned: true });
      showToast("App pinned");
    } else if (action.kind === "unpin_app") {
      await handleUpdateApp({ id: action.payload, pinned: false });
      showToast("App unpinned");
    } else if (action.kind === "hide_app") {
      await handleUpdateApp({ id: action.payload, hidden: true });
      showToast("App hidden");
    } else if (action.kind === "create_group") {
      await handleCreateGroup(action.payload);
    } else if (action.kind === "rescan_apps") {
      await handleRescan();
    } else if (action.kind === "kill_process") {
      const [pidStr, procName] = action.payload.split(":");
      const pid = Number(pidStr);
      if (Number.isFinite(pid) && pid > 0) {
        await api.killProcess(pid);
        showToast(`Terminated ${procName || pid}`);
      }
    } else if (action.kind === "save_note") {
      await api.saveNote(action.payload);
      showToast("Note saved");
    } else if (action.kind === "start_timer") {
      const parsed = parseTimerExpression(`timer ${action.payload}`) ?? { seconds: 25 * 60, label: action.payload };
      handleStartTimer(parsed.seconds, parsed.label);
    } else if (action.kind === "open_youtube") {
      await handleOpenYoutube(action.payload || undefined);
    } else if (action.kind === "open_processes") {
      setProcessesOpen(true);
    } else if (action.kind === "open_notes") {
      setNotesOpen(true);
    } else if (action.kind === "open_desktop_folder") {
      await api.openPathInExplorer(action.payload || undefined);
    } else if (action.kind === "set_theme" && settings) {
      await handleUpdateSettings({ ...settings, theme: action.payload as ThemeMode });
      showToast(`Theme set to ${action.payload}`);
    } else if (action.kind === "set_accent" && settings) {
      await handleUpdateSettings({ ...settings, accent: action.payload as AccentColor });
      showToast(`Accent set to ${action.payload}`);
    } else if (action.kind === "set_policy") {
      await handleChangePolicyMode(action.payload as PolicyMode);
    } else if (action.kind === "system_action") {
      await api.runSystemAction(
        action.payload as "lock" | "sleep" | "explorer" | "taskmgr" | "terminal" | "signout" | "restart"
      );
    }
  };

  return (
    <div className="app-shell">
      <Titlebar
        rightSlot={
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
            {timerRemaining !== null && (
              <button
                type="button"
                className="mono"
                title="Click to cancel timer"
                onClick={() => {
                  setTimerRemaining(null);
                  showToast("Timer cancelled");
                }}
                style={{
                  fontSize: "var(--text-2xs)",
                  color: "var(--accent-text)",
                  padding: "2px var(--space-2)",
                  borderRadius: "var(--radius-xs)",
                  border: "var(--border-width) solid var(--border-default)",
                  background: "var(--bg-surface)",
                }}
              >
                {String(Math.floor(timerRemaining / 60)).padStart(2, "0")}:
                {String(timerRemaining % 60).padStart(2, "0")}
              </button>
            )}
            {systemStats && (
              <span
                className="mono"
                style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}
              >
                CPU {Math.round(systemStats.cpuPercent)}% · RAM {systemStats.memoryUsedGb.toFixed(1)}/{systemStats.memoryTotalGb.toFixed(0)} GB
              </span>
            )}
            <PolicyChip
              status={policyStatus}
              onChangeMode={handleChangePolicyMode}
              onPausePolicy={() => void handlePausePolicy()}
              onSetBraveDefault={() => void api.setBraveAsDefault()}
              onPickBravePath={(path) => {
                if (settings) void handleUpdateSettings({ ...settings, customBravePath: path });
              }}
              onOpenSettings={() => setSettingsOpen(true)}
            />
          </div>
        }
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
          onCreateGroup={handleCreateGroup}
          onRenameGroup={handleRenameGroup}
          onDeleteGroup={handleDeleteGroup}
          onDropAppToGroup={(appId, groupId) => void handleUpdateApp({ id: appId, groupId })}
          onOpenSettings={() => setSettingsOpen(true)}
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onOpenNotes={() => setNotesOpen(true)}
          onOpenProcesses={() => setProcessesOpen(true)}
          onOpenAiHelper={() => setAiOpen(true)}
        />

        <main className="main-pane">
          <div className="main-header">
            <CommandBar
              query={query}
              onQueryChange={setQuery}
              onSubmitFirst={handleSubmitCommandBar}
              inputRef={searchRef}
              mathResult={mathResult}
              conversionResult={conversionResult}
              colorResult={colorResult}
              utilityResult={utilityResult}
              timerSpec={timerSpec}
              onStartTimer={handleStartTimer}
              copiedResult={copiedResult}
              onCopyResult={handleCopyResult}
              matchedCommands={matchedCommands}
              onRunCommand={handleRunCommand}
              braveSearchQuery={braveSearchQuery}
              onBraveSearch={handleBraveSearch}
              localPath={localPath}
              onOpenPath={handleOpenPath}
            />
          </div>

          <div className="main-content">
            <LibraryView
              apps={filteredApps}
              recentApps={recentApps}
              viewMode={viewMode}
              sortMode={sortMode}
              selectedIndex={selectedIndex}
              onSelectIndex={setSelectedIndex}
              onViewModeChange={setViewMode}
              onSortModeChange={setSortMode}
              onLaunch={handleLaunch}
              onOpenActions={(app) => setActionApp(app)}
              onAddApp={() => {
                setEditingApp(null);
                setAppModalOpen(true);
              }}
              onRescan={handleRescan}
              scanning={scanning}
            />
          </div>

          <NowPlayingStrip
            state={youtubeState}
            onOpen={handleOpenYoutube}
            onClose={() => void handleCloseYoutube()}
          />
        </main>
      </div>

      <AppModal
        open={appModalOpen}
        editingApp={editingApp}
        groups={groups}
        defaultGroupId={activeGroupId}
        onClose={() => setAppModalOpen(false)}
        onAdd={handleAddApp}
        onUpdate={handleUpdateApp}
      />

      <ActionPalette
        app={actionApp}
        groups={groups}
        onClose={() => setActionApp(null)}
        onLaunch={(id) => void handleLaunch(id)}
        onLaunchAdmin={(id) => void handleLaunchAdmin(id)}
        onTogglePin={(app) => void handleUpdateApp({ id: app.id, pinned: !app.pinned })}
        onMoveGroup={(id, groupId) => void handleUpdateApp({ id, groupId })}
        onEdit={(app) => {
          setEditingApp(app);
          setAppModalOpen(true);
        }}
        onHide={(id) => void handleUpdateApp({ id, hidden: true })}
        onReveal={(path) =>
          void api.revealInExplorer(path).catch((err) => {
            setErrorBanner(err instanceof Error ? err.message : String(err));
          })
        }
        onDelete={(id) => void handleDeleteApp(id)}
      />

      <SettingsDrawer
        open={settingsOpen}
        settings={settings}
        policyStatus={policyStatus}
        bootShellStatus={bootShellStatus}
        hiddenApps={hiddenApps}
        onClose={() => setSettingsOpen(false)}
        onUpdateSettings={handleUpdateSettings}
        onChangePolicyMode={handleChangePolicyMode}
        onPausePolicy={() => void handlePausePolicy()}
        onRollbackStrict={() => void handleRollbackStrict()}
        onSetBraveDefault={() => void api.setBraveAsDefault()}
        onToggleBootShell={(enabled) => void handleToggleBootShell(enabled)}
        onLaunchDesktop={() =>
          void api.openPathInExplorer().catch((err) => {
            setErrorBanner(err instanceof Error ? err.message : String(err));
          })
        }
        onUnhideApp={(id) => void handleUpdateApp({ id, hidden: false })}
        onExportConfig={() => api.exportConfig()}
        onImportConfig={handleImportConfig}
      />
      <NotesDrawer
        open={notesOpen}
        onClose={() => setNotesOpen(false)}
        onToast={showToast}
      />
      <ProcessManagerModal
        open={processesOpen}
        onClose={() => setProcessesOpen(false)}
        onToast={showToast}
        onError={(msg) => setErrorBanner(msg)}
      />
      <AiHelperDrawer
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        onExecuteAction={handleExecuteAiAction}
        onToast={showToast}
        onError={(msg) => setErrorBanner(msg)}
      />
      <ShortcutsModal
        open={shortcutsOpen}
        hotkey={settings?.hotkey ?? "Alt+Space"}
        onClose={() => setShortcutsOpen(false)}
      />

      {toast && (
        <div
          role="status"
          className="toast-banner mono"
          style={{
            position: "fixed",
            right: "var(--space-6)",
            bottom: "calc(var(--space-10) + var(--space-3))",
            padding: "var(--space-2) var(--space-4)",
            borderRadius: "var(--radius-sm)",
            border: "var(--border-width) solid var(--border-default)",
            background: "var(--bg-raised)",
            color: "var(--text-primary)",
            fontSize: "var(--text-xs)",
            zIndex: 70,
          }}
        >
          {toast}
        </div>
      )}
    </div>
  );
}
