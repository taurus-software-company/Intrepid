import { Bot, FolderOpen, Play, RotateCcw, Send, Sparkles, Wand2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/ipc";
import type {
  AiAssistantAction,
  AiAssistantReply,
  DesktopOrganizeResult,
  DesktopSummary,
} from "@/types/ipc";
import { Button } from "@/ui/Button";

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
  provider?: string;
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
  "Check CPU and RAM",
  "Open YouTube player",
];

export function AiHelperDrawer({
  open,
  onClose,
  onExecuteAction,
  onToast,
  onError,
}: AiHelperDrawerProps) {
  const [desktop, setDesktop] = useState<DesktopSummary | null>(null);
  const [preview, setPreview] = useState<DesktopOrganizeResult | null>(null);
  const [prompt, setPrompt] = useState("");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [busy, setBusy] = useState(false);

  const refreshDesktop = async () => {
    try {
      const summary = await api.scanDesktop();
      setDesktop(summary);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    }
  };

  useEffect(() => {
    if (open) {
      void refreshDesktop();
      if (turns.length === 0) {
        void api
          .askAiHelper("")
          .then((reply) => {
            setTurns([
              {
                role: "assistant",
                text: reply.message,
                provider: reply.providerUsed,
                actions: reply.actions,
              },
            ]);
          })
          .catch(() => {});
      }
    }
  }, [open]);

  if (!open) return null;

  const handleAsk = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    setTurns((prev) => [...prev, { role: "user", text: trimmed }]);
    setPrompt("");
    setBusy(true);
    try {
      const reply: AiAssistantReply = await api.askAiHelper(trimmed);
      setTurns((prev) => [
        ...prev,
        {
          role: "assistant",
          text: reply.message,
          provider: reply.providerUsed,
          actions: reply.actions,
        },
      ]);
    } catch (err) {
      onError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  const handlePreviewOrganize = async () => {
    try {
      const res = await api.organizeDesktop(true, true);
      setPreview(res);
      if (res.movedCount === 0) {
        onToast("Desktop is already clean");
      }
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

  const handleActionClick = async (action: AiAssistantAction) => {
    if (action.kind === "organize_desktop_preview") {
      await handlePreviewOrganize();
      return;
    }
    if (action.kind === "organize_desktop_apply") {
      await handleApplyOrganize(action.payload !== "all");
      return;
    }
    if (action.kind === "undo_desktop") {
      await handleUndoOrganize();
      return;
    }
    await onExecuteAction(action);
  };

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
          width: "440px",
          height: "100%",
          background: "var(--bg-surface)",
          borderLeft: "var(--border-width) solid var(--border-default)",
          padding: "var(--space-6)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--space-4)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
            <Bot size={18} strokeWidth={1.5} style={{ color: "var(--accent-text)" }} />
            <h2 style={{ margin: 0, fontSize: "var(--text-lg)", fontWeight: "var(--weight-semibold)" }}>
              AI Desktop Helper
            </h2>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close AI helper">
            <X size={16} strokeWidth={1.5} />
          </Button>
        </div>

        {/* Desktop summary card */}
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
            <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
              DESKTOP WORKSPACE
            </span>
            {desktop && (
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-secondary)" }}>
                {desktop.totalFiles} files · {desktop.totalDirs} folders · {desktop.totalSizeMb.toFixed(1)} MB
              </span>
            )}
          </div>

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
              Organize now
            </Button>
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
                  })
                }
              >
                <FolderOpen size={12} strokeWidth={1.5} />
                Open
              </Button>
            )}
          </div>
        </div>

        {/* Dry-run preview plan */}
        {preview && preview.operations.length > 0 && (
          <div
            style={{
              padding: "var(--space-3)",
              borderRadius: "var(--radius-md)",
              border: "var(--border-width) solid var(--accent-default)",
              background: "var(--bg-app)",
              display: "flex",
              flexDirection: "column",
              gap: "var(--space-2)",
              maxHeight: "150px",
              overflowY: "auto",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--accent-text)" }}>
                Tidy Plan · {preview.movedCount} file(s)
              </span>
              <Button variant="accent" size="sm" onClick={() => void handleApplyOrganize(true)}>
                Apply moves
              </Button>
            </div>
            {preview.operations.slice(0, 12).map((op, i) => {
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
                    → Organized/{op.category}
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
              {turn.actions && turn.actions.length > 0 && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: "var(--space-2)" }}>
                  {turn.actions.map((act, ai) => (
                    <Button
                      key={`${act.kind}-${ai}`}
                      variant="surface"
                      size="sm"
                      onClick={() => void handleActionClick(act)}
                    >
                      <Play size={11} strokeWidth={1.5} />
                      {act.label}
                    </Button>
                  ))}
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
            placeholder="Ask AI helper to manage your desktop or apps..."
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
