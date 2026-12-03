import { Copy, Pin, PinOff, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/ipc";
import type { QuickNote } from "@/types/ipc";
import { Button } from "@/ui/Button";

interface NotesDrawerProps {
  open: boolean;
  onClose: () => void;
  onToast: (msg: string) => void;
}

export function NotesDrawer({ open, onClose, onToast }: NotesDrawerProps) {
  const [notes, setNotes] = useState<QuickNote[]>([]);
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(false);

  const loadNotes = async () => {
    setLoading(true);
    try {
      setNotes(await api.listNotes());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) void loadNotes();
  }, [open]);

  if (!open) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    const saved = await api.saveNote(trimmed);
    setNotes((prev) => [saved, ...prev]);
    setDraft("");
    onToast("Note saved");
  };

  const handleTogglePin = async (note: QuickNote) => {
    await api.togglePinNote(note.id);
    await loadNotes();
  };

  const handleDelete = async (id: string) => {
    await api.deleteNote(id);
    setNotes((prev) => prev.filter((n) => n.id !== id));
    onToast("Note removed");
  };

  const handleCopy = (content: string) => {
    void navigator.clipboard.writeText(content).then(() => onToast("Copied note"));
  };

  const filtered = notes.filter(
    (n) => !filter.trim() || n.content.toLowerCase().includes(filter.trim().toLowerCase())
  );

  return (
    <div
      role="dialog"
      aria-label="Quick notes"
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
          width: "400px",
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
          <h2 style={{ margin: 0, fontSize: "var(--text-lg)", fontWeight: "var(--weight-semibold)" }}>
            Quick notes
          </h2>
          <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close notes">
            <X size={16} strokeWidth={1.5} />
          </Button>
        </div>

        <form onSubmit={(e) => void handleAdd(e)} style={{ display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
          <textarea
            autoFocus
            rows={3}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                void handleAdd(e);
              }
            }}
            placeholder="Jot down a snippet, command, or reminder... (Ctrl+Enter to save)"
            style={{
              width: "100%",
              padding: "var(--space-3)",
              borderRadius: "var(--radius-sm)",
              border: "var(--border-width) solid var(--border-default)",
              background: "var(--bg-app)",
              color: "var(--text-primary)",
              fontSize: "var(--text-sm)",
              resize: "vertical",
              outline: "none",
              fontFamily: "inherit",
            }}
          />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter notes..."
              style={{
                width: "180px",
                height: "28px",
                padding: "0 var(--space-2)",
                borderRadius: "var(--radius-sm)",
                border: "var(--border-width) solid var(--border-subtle)",
                background: "var(--bg-app)",
                color: "var(--text-primary)",
                fontSize: "var(--text-xs)",
                outline: "none",
              }}
            />
            <Button variant="accent" size="sm" type="submit" disabled={!draft.trim()}>
              <Plus size={13} strokeWidth={1.5} />
              Save note
            </Button>
          </div>
        </form>

        <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "var(--space-2)" }}>
          {loading && notes.length === 0 ? (
            <span style={{ fontSize: "var(--text-xs)", color: "var(--text-tertiary)" }}>Loading...</span>
          ) : filtered.length === 0 ? (
            <div
              style={{
                padding: "var(--space-5)",
                borderRadius: "var(--radius-md)",
                border: "var(--border-width) solid var(--border-subtle)",
                background: "var(--bg-app)",
                fontSize: "var(--text-xs)",
                color: "var(--text-secondary)",
              }}
            >
              No notes yet. Saved locally in SQLite.
            </div>
          ) : (
            filtered.map((note) => (
              <div
                key={note.id}
                style={{
                  padding: "var(--space-3)",
                  borderRadius: "var(--radius-sm)",
                  border: `var(--border-width) solid ${
                    note.pinned ? "var(--accent-default)" : "var(--border-subtle)"
                  }`,
                  background: "var(--bg-app)",
                  display: "flex",
                  flexDirection: "column",
                  gap: "var(--space-2)",
                }}
              >
                <div
                  style={{
                    fontSize: "var(--text-sm)",
                    color: "var(--text-primary)",
                    whiteSpace: "pre-wrap",
                    wordBreak: "break-word",
                    userSelect: "text",
                  }}
                >
                  {note.content}
                </div>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--text-tertiary)" }}>
                    {new Date(note.updatedAt * 1000).toLocaleString()}
                  </span>
                  <div style={{ display: "flex", gap: "var(--space-1)" }}>
                    <Button variant="ghost" size="sm" onClick={() => handleCopy(note.content)} aria-label="Copy note">
                      <Copy size={12} strokeWidth={1.5} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleTogglePin(note)}
                      aria-label={note.pinned ? "Unpin note" : "Pin note"}
                    >
                      {note.pinned ? <PinOff size={12} strokeWidth={1.5} /> : <Pin size={12} strokeWidth={1.5} />}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleDelete(note.id)}
                      aria-label="Delete note"
                    >
                      <Trash2 size={12} strokeWidth={1.5} />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
