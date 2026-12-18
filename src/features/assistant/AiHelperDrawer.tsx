import {
  Archive,
  Bot,
  Check,
  FolderOpen,
  Play,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/ipc";
import type {
  AiAssistantAction,
  AiAssistantReply,
  AiChatMessage,
  DesktopOrganizeResult,
  DesktopSummary,
} from "@/types/ipc";
import { Button } from "@/ui/Button";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
  provider?: string;
  fallbackNote?: string | null;
  actions?: AiAssistantAction[];
}

interface AiHelperDrawerProps {
  open: boolean;
  onClose: () => void;
  onExecuteAction: (action: AiAssistantAction) => Promise<void>;
  onToast: (msg: string) => void;
  onError: (msg: string) => void;
}

const QUICK_PROMPTS = [
  "Summarize my desktop",
  "Organize my desktop",
  "What's taking up space?",
  "Archive old files",
  "Check CPU and RAM",
];

export function AiHelperDrawer({
  open,
  onClose,
  onExecuteAction,
  onToast,
  onError,
}: AiHelperDrawerProps) {
  const [desktop, setDesktop] = useState<DesktopSummary | null>(null);
  const [preview, setPreview] = useState<{
    kind: "organize" | "archive";
    data: DesktopOrganizeResult;
  } | null>(null);
  const [insightTab, setInsightTab] = useState<"overview" | "largest">("overview");
  const [prompt, setPrompt] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [executedKeys, setExecutedKeys] = useState<Record<string, boolean>>({});
  const [autoRunSafe, setAutoRunSafe] = useState(false);
  const [busy, setBusy] = useState(false);

  const refreshDesktop = async () => {
    try {
      const summary = await api.scanDesktop();
      setDesktop(summary);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const loadWelcome = async () => {
    try {
      const reply = await api.askAiHelper("");
      setTurns([
        {
          role: "assistant",
          text: reply.message,
          provider: reply.providerUsed,
          fallbackNote: reply.fallbackNote,
          actions: reply.actions,
        },
      ]);
    } catch {
      // Ignore initial welcome error
    }
  };

  useEffect(() => {
    if (open) {
      void refreshDesktop();
      if (turns.length === 0) {
        void loadWelcome();
      }
    }
  }, [open]);

  if (!open) return null;

  const handlePreviewOrganize = async () => {
    try {
      const res = await api.organizeDesktop(true, true);
      setPreview({ kind: "organize", data: res });
      if (res.movedCount === 0) onToast("Desktop is already clean");
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleApplyOrganize = async (keepShortcuts = true) => {
    try {
      const res = await api.organizeDesktop(false, keepShortcuts);
      setPreview(null);
      await refreshDesktop();
      onToast(`Organized ${res.movedCount} desktop file(s)`);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handlePreviewArchive = async (days = 30) => {
    try {
      const res = await api.archiveOldDesktopFiles(days, true);
      setPreview({ kind: "archive", data: res });
      if (res.movedCount === 0) onToast(`No desktop files older than ${days} days`);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleApplyArchive = async (days = 30) => {
    try {
      const res = await api.archiveOldDesktopFiles(days, false);
      setPreview(null);
      await refreshDesktop();
      onToast(`Archived ${res.movedCount} old desktop file(s)`);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleUndoOrganize = async () => {
    try {
      const restored = await api.undoDesktopOrganize();
      setPreview(null);
      await refreshDesktop();
      onToast(`Restored ${restored} desktop file(s)`);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleActionClick = async (action: AiAssistantAction, key?: string) => {
    try {
      if (action.kind === "organize_desktop_preview") {
        await handlePreviewOrganize();
      } else if (action.kind === "organize_desktop_apply") {
        await handleApplyOrganize(action.payload !== "all");
      } else if (action.kind === "archive_old_preview") {
        await handlePreviewArchive(Number(action.payload) || 30);
      } else if (action.kind === "archive_old_apply") {
        await handleApplyArchive(Number(action.payload) || 30);
      } else if (action.kind === "clean_empty_folders") {
        const count = await api.cleanEmptyDesktopFolders();
        await refreshDesktop();
        onToast(`Removed ${count} empty folder(s)`);
      } else if (action.kind === "create_desktop_folder") {
        await api.createDesktopFolder(action.payload);
        await refreshDesktop();
        onToast(`Created Desktop\\${action.payload}`);
      } else if (action.kind === "trash_desktop_item") {
        await api.trashDesktopItem(action.payload);
        await refreshDesktop();
        onToast("Moved item to Recycle Bin");
      } else if (action.kind === "undo_desktop") {
        await handleUndoOrganize();
      } else {
        await onExecuteAction(action);
      }
      if (key) {
        setExecutedKeys((prev) => ({ ...prev, [key]: true }));
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleAsk = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    const history: AiChatMessage[] = turns.map((t) => ({
      role: t.role,
      content: t.text,
    }));

    const turnIdx = turns.length + 1;
    setTurns((prev) => [...prev, { role: "user", text: trimmed }]);
    setPrompt("");
    setBusy(true);
    try {
      const reply: AiAssistantReply = await api.askAiHelper(trimmed, history);
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          text: reply.message,
          provider: reply.providerUsed,
          fallbackNote: reply.fallbackNote,
          actions: reply.actions,
        },
      ]);

      if (autoRunSafe && reply.actions.length > 0) {
        const autoSafeActions = reply.actions.filter(
          (a) =>
            a.safe &&
            a.kind !== "organize_desktop_preview" &&
            a.kind !== "archive_old_preview" &&
            a.kind !== "open_processes" &&
            a.kind !== "open_notes"
        );
        for (let i = 0; i < autoSafeActions.length; i++) {
          const act = autoSafeActions[i];
          const origIdx = reply.actions.indexOf(act);
          await handleActionClick(act, `${turnIdx}-${origIdx}`);
        }
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const largestFiles = desktop ? desktop.items.filter((i) => !i.isDir).slice(0, 6) : [];

  return (
    <div
      role="dialog"
      aria-label="AI Desktop Helper"
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        background: "var(--bg-scrim)",
        display: "flex",
        justifyContent: "flex-end",
        zIndex: 55,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: "460px",
          height: "100%",
          background: "var(--bg-surface)",
          borderLeft: "var(--border-width) solid var(--border-default)",
          padding: "var(--space-5) var(--space-6)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-3)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
            <Bot size={18} strokeWidth={1.5} style={{ color: "var(--accent-text)" }} />
            <h2 style={{ margin: 0, fontSize: "var(--text-lg)", fontWeight: "var(--weight-semibold)" }}>
              AI Desktop Helper
            </h2>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
            <label
              className="mono"
              title="Automatically run safe actions (launch, theme, notes, timer)"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "4px",
                fontSize: "var(--text-2xs)",
                color: "var(--text-secondary)",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                checked={autoRunSafe}
                onChange={(e) => setAutoRunSafe(e.target.checked)}
                style={{ accentColor: "var(--accent-default)" }}
              />
              Auto-run
            </label>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setTurns([]);
                setExecutedKeys({});
                void loadWelcome();
              }}
            >
              New chat
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close AI helper">
              <X size={16} strokeWidth={1.5} />
            </Button>
          </div>
        </div>

        {/* Desktop summary + largest files card */}
        <div
          style={{
            padding: "var(--space-3)",
            borderRadius: "var(--radius-md)",
            border: "var(--border-width) solid var(--border-subtle)",
            background: "var(--bg-app)",
            display: "flex",
            flexDirection: "column",
            gap: "var(--space-2)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", gap: "var(--space-2)" }}>
              <button
                type="button"
                className="mono"
                onClick={() => setInsightTab("overview")}
                style={{
                  fontSize: "var(--text-2xs)",
                  color: insightTab === "overview" ? "var(--accent-text)" : "var(--text-tertiary)",
                  fontWeight: insightTab === "overview" ? "var(--weight-medium)" : "var(--weight-regular)",
                }}
              >
                OVERVIEW
              </button>
              <button
                type="button"
                className="mono"
                onClick={() => setInsightTab("largest")}
                style={{
                  fontSize: "var(--text-2xs)",
                  color: insightTab === "largest" ? "var(--accent-text)" : "var(--text-tertiary)",
                  fontWeight: insightTab === "largest" ? "var(--weight-medium)" : "var(--weight-regular)",
                }}
              >
                LARGEST FILES
              </button>
            </div>
            {desktop && (
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-secondary)" }}>
                {desktop.totalFiles} files · {desktop.totalSizeMb.toFixed(1)} MB · {desktop.oldFilesCount} old
              </span>
            )}
          </div>

          {insightTab === "overview" ? (
            <>
              {desktop && desktop.categories.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-1)" }}>
                  {desktop.categories.slice(0, 6).map((cat) => (
                    <span
                      key={cat.category}
                      className="mono"
                      style={{
                        fontSize: "var(--text-2xs)",
                        color: "var(--text-secondary)",
                        padding: "2px var(--space-2)",
                        borderRadius: "var(--radius-xs)",
                        border: "var(--border-width) solid var(--border-subtle)",
                        background: "var(--bg-surface)",
                      }}
                    >
                      {cat.category} {cat.count}
                    </span>
                  ))}
                </div>
              )}

              <div style={{ display: "flex", gap: "var(--space-2)", flexWrap: "wrap", marginTop: "var(--space-1)" }}>
                <Button variant="surface" size="sm" onClick={() => void handlePreviewOrganize()}>
                  <Sparkles size={12} strokeWidth={1.5} />
                  Preview tidy
                </Button>
                <Button variant="accent" size="sm" onClick={() => void handleApplyOrganize(true)}>
                  <Wand2 size={12} strokeWidth={1.5} />
                  Organize
                </Button>
                {desktop && desktop.oldFilesCount > 0 && (
                  <Button variant="surface" size="sm" onClick={() => void handlePreviewArchive(30)}>
                    <Archive size={12} strokeWidth={1.5} />
                    Archive &gt;30d
                  </Button>
                )}
                {desktop?.canUndo && (
                  <Button variant="ghost" size="sm" onClick={() => void handleUndoOrganize()}>
                    <RotateCcw size={12} strokeWidth={1.5} />
                    Undo
                  </Button>
                )}
                {desktop && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      void onExecuteAction({
                        kind: "open_desktop_folder",
                        label: "Open Desktop",
                        payload: desktop.desktopPath,
                        safe: true,
                      })
                    }
                  >
                    <FolderOpen size={12} strokeWidth={1.5} />
                  </Button>
                )}
              </div>
            </>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "4px", maxHeight: "120px", overflowY: "auto" }}>
              {largestFiles.length === 0 ? (
                <span style={{ fontSize: "var(--text-xs)", color: "var(--text-tertiary)" }}>
                  No files on Desktop.
                </span>
              ) : (
                largestFiles.map((item) => (
                  <div
                    key={item.path}
                    className="mono"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "var(--space-2)",
                      fontSize: "var(--text-2xs)",
                    }}
                  >
                    <span
                      style={{
                        flex: 1,
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        color: "var(--text-primary)",
                      }}
                    >
                      {item.name}
                    </span>
                    <span style={{ color: "var(--text-tertiary)" }}>
                      {(item.sizeBytes / 1_048_576).toFixed(1)} MB
                    </span>
                    <button
                      type="button"
                      title="Send to Recycle Bin"
                      onClick={() =>
                        void handleActionClick({
                          kind: "trash_desktop_item",
                          label: `Recycle ${item.name}`,
                          payload: item.path,
                          safe: false,
                        })
                      }
                      style={{ color: "var(--status-danger)", padding: "2px" }}
                    >
                      <Trash2 size={11} strokeWidth={1.5} />
                    </button>
                  </div>
                ))
              )}
            </div>
          )}
        </div>

        {/* Dry-run preview plan */}
        {preview && preview.data.operations.length > 0 && (
          <div
            style={{
              padding: "var(--space-3)",
              borderRadius: "var(--radius-md)",
              border: "var(--border-width) solid var(--accent-default)",
              background: "var(--bg-app)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--space-2)",
              maxHeight: "140px",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--accent-text)" }}>
                {preview.kind === "archive" ? "Archive Plan" : "Tidy Plan"} · {preview.data.movedCount} file(s)
              </span>
              <Button
                variant="accent"
                size="sm"
                onClick={() =>
                  void (preview.kind === "archive"
                    ? handleApplyArchive(30)
                    : handleApplyOrganize(true))
                }
              >
                Apply moves
              </Button>
            </div>
            {preview.data.operations.slice(0, 12).map((op, i) => {
              const name = op.from.split(/[\\/]/).pop() ?? op.from;
              return (
                <div
                  key={`${op.from}-${i}`}
                  className="mono"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: "var(--text-2xs)",
                    color: "var(--text-secondary)",
                    gap: "var(--space-2)",
                  }}
                >
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                    {name}
                  </span>
                  <span style={{ color: "var(--text-tertiary)", flexShrink: 0 }}>
                    → {op.category}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Chat log */}
        <div
          style={{
            flex: 1,
            overflowY: "auto",
            display: "flex",
            flexDirection: "column",
            gap: "var(--space-3)",
            paddingRight: "var(--space-1)",
          }}
        >
          {turns.map((turn, idx) => (
            <div
              key={idx}
              style={{
                alignSelf: turn.role === "user" ? "flex-end" : "stretch",
                maxWidth: turn.role === "user" ? "85%" : "100%",
                padding: "var(--space-3)",
                borderRadius: "var(--radius-md)",
                border: "var(--border-width) solid var(--border-subtle)",
                background: turn.role === "user" ? "var(--bg-selected)" : "var(--bg-app)",
                display: "flex",
                flexDirection: "column",
                gap: "var(--space-2)",
              }}
            >
              <div style={{ fontSize: "var(--text-sm)", color: "var(--text-primary)", userSelect: "text" }}>
                {turn.text}
              </div>
              {turn.fallbackNote && (
                <div className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--status-warning)" }}>
                  {turn.fallbackNote}
                </div>
              )}
              {turn.actions && turn.actions.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
                  {turn.actions.map((act, ai) => {
                    const key = `${idx}-${ai}`;
                    const done = Boolean(executedKeys[key]);
                    return (
                      <Button
                        key={key}
                        variant={done ? "ghost" : act.safe ? "surface" : "accent"}
                        size="sm"
                        onClick={() => void handleActionClick(act, key)}
                      >
                        {done ? <Check size={11} strokeWidth={1.5} /> : <Play size={11} strokeWidth={1.5} />}
                        {done ? `${act.label} (Done)` : act.label}
                      </Button>
                    );
                  })}
                </div>
              )}
              {turn.provider && (
                <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                  Engine: {turn.provider}
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Quick prompts */}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-1)" }}>
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => void handleAsk(qp)}
              className="cmd-item mono"
              style={{
                fontSize: "var(--text-2xs)",
                color: "var(--text-secondary)",
                padding: "3px var(--space-2)",
                borderRadius: "var(--radius-xs)",
                border: "var(--border-width) solid var(--border-subtle)",
                background: "var(--bg-app)",
              }}
            >
              {qp}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleAsk(prompt);
          }}
          style={{ display: "flex", gap: "var(--space-2)" }}
        >
          <input
            autoFocus
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Ask AI helper (e.g. 'kill discord', 'save note ...', 'archive old files')..."
            style={{
              flex: 1,
              height: "34px",
              padding: "0 var(--space-3)",
              borderRadius: "var(--radius-sm)",
              border: "var(--border-width) solid var(--border-default)",
              background: "var(--bg-app)",
              color: "var(--text-primary)",
              fontSize: "var(--text-sm)",
              outline: "none",
            }}
          />
          <Button variant="accent" size="sm" type="submit" disabled={busy || !prompt.trim()}>
            <Send size={13} strokeWidth={1.5} />
            {busy ? "..." : "Run"}
          </Button>
        </form>
      </div>
    </div>
  );
}
