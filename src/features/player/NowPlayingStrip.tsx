import { Play, Square } from "lucide-react";
import { useState } from "react";
import { Button } from "@/ui/Button";
import type { YoutubeState } from "@/types/ipc";

interface NowPlayingStripProps {
  state: YoutubeState | null;
  onOpen: (url?: string) => void;
  onClose: () => void;
}

export function NowPlayingStrip({ state, onOpen, onClose }: NowPlayingStripProps) {
  const [urlInput, setUrlInput] = useState("");

  const handleOpen = () => {
    const trimmed = urlInput.trim();
    onOpen(trimmed.length > 0 ? trimmed : undefined);
    if (trimmed.length > 0) setUrlInput("");
  };

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "var(--space-3)",
        padding: "var(--space-3) var(--space-6)",
        borderTop: "var(--border-width) solid var(--border-subtle)",
        background: "var(--bg-sidebar)",
      }}
    >
      <span
        className="mono"
        style={{
          fontSize: "var(--text-xs)",
          color: state?.running ? "var(--status-success)" : "var(--text-tertiary)",
          whiteSpace: "nowrap",
        }}
      >
        {state?.running ? "Now playing" : "YouTube player"}
      </span>

      <input
        type="text"
        value={urlInput}
        onChange={(e) => setUrlInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            handleOpen();
          }
        }}
        placeholder={state?.currentUrl ?? "Paste a YouTube URL to play in Brave app mode"}
        style={{
          flex: 1,
          minWidth: 0,
          height: "28px",
          padding: "0 var(--space-3)",
          borderRadius: "var(--radius-sm)",
          border: "var(--border-width) solid var(--border-subtle)",
          background: "var(--bg-surface)",
          fontSize: "var(--text-xs)",
          color: "var(--text-primary)",
          outline: "none",
        }}
      />

      <Button variant="surface" size="sm" onClick={handleOpen}>
        <Play size={13} strokeWidth={1.5} />
        {state?.running && !urlInput.trim() ? "Focus" : "Play"}
      </Button>

      {state?.running && (
        <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close YouTube player">
          <Square size={12} strokeWidth={1.5} />
          Stop
        </Button>
      )}
    </div>
  );
}
