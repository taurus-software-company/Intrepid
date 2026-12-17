import { ChevronRight, File, Folder, FolderOpen, MoreHorizontal, X } from "lucide-react";
import { useState, useCallback } from "react";
import { api } from "@/lib/ipc";
import type { DirEntryItem } from "@/types/ipc";
import { Button } from "@/ui/Button";

interface FileExplorerProps {
  workspaceRoot: string;
  onFileClick: (path: string) => void;
  onFileRightClick?: (path: string, event: React.MouseEvent) => void;
  onFolderToggle?: (path: string, expanded: boolean) => void;
}

const loadDirectory = useCallback(async (path: string): Promise<DirEntryItem[]> => {
    try {
      return await api.ide.listDirectory({ path, workspaceRoot });
    } catch (err) {
      console.error("Failed to list directory:", err);
      return [];
    }
  }, [workspaceRoot]);

  const loadRoot = useCallback(async () => {
    setLoadingRoots(true);
    const entries = await loadDirectory(workspaceRoot);
    const roots: TreeNode[] = entries.map((entry) => ({
      item: entry,
      children: [],
      expanded: entry.isDir,
      loading: false,
      depth: 0,
    }));
    setTree(roots);
    setLoadingRoots(false);
  }, [workspaceRoot, loadDirectory]);

  const toggleNode = async (nodePath: string) => {
    setTree((prev) =>
      prev.map((node) => {
        if (node.item.path === nodePath) {
          const newExpanded = !node.expanded;
          if (newExpanded && node.children.length === 0 && !node.loading) {
            setTree((prev2) =>
              prev2.map((n) => {
                if (n.item.path === nodePath) {
                  return { ...n, loading: true };
                }
                return n;
              })
            );
            const entries = await loadDirectory(nodePath);
            const children: TreeNode[] = entries.map((entry) => ({
              item: entry,
              children: [],
              expanded: entry.isDir,
              loading: false,
              depth: 1,
            });
            setTree((prev2) =>
              prev2.map((n) => {
                if (n.item.path === nodePath) {
                  return { ...n, children, expanded: true, loading: false };
                }
                return n;
              })
            );
          }
          onFolderToggle?.(nodePath, newExpanded);
          return { ...node, expanded: newExpanded };
        }
        if (node.children.length > 0) {
          return { ...node, children: node.children.map((c) => toggleNodeInTree(c, nodePath)) };
        }
        return node;
      })
    );
  }, [loadDirectory, onFolderToggle]);

  const toggleNodeInTree = (node: TreeNode, targetPath: string): TreeNode => {
    if (node.item.path === targetPath) {
      return { ...node, expanded: !node.expanded };
    }
    if (node.children.length > 0) {
      return { ...node, children: node.children.map((c) => toggleNodeInTree(c, targetPath)) };
    }
    return node;
  };

  const renderNode = (node: TreeNode): React.ReactElement => {
    const isFile = !node.item.isDir;
    const hasChildren = node.children.length > 0 || (node.item.isDir && node.expanded);
    const isLoading = node.loading;

    return (
      <div style={{ marginLeft: `${node.depth * 16}px` }}>
        <div
          className="tree-node"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "var(--space-1)",
            padding: "2px var(--space-2)",
            borderRadius: "var(--radius-xs)",
            cursor: "pointer",
          }}
          onClick={() => {
            if (isFile) {
              onFileClick(node.item.path);
            }
          }}
          onContextMenu={(e) => {
            e.preventDefault();
            onFileRightClick?.(node.item.path, e);
          }}
        >
          {!isFile && (
            <span
              className="mono"
              style={{
                fontSize: "var(--text-xs)",
                color: node.expanded ? "var(--accent-text)" : "var(--text-muted)",
                transition: "transform var(--motion-fast) var(--ease-out)",
                transform: node.expanded ? "rotate(90deg)" : "rotate(0deg)",
              }}
            >
              {isLoading ? "⟳" : "▸"}
            </span>
          )}
          {isFile ? (
            <File size={14} strokeWidth={1.5} style={{ color: "var(--text-secondary)", flexShrink: 0 }} />
          ) : node.expanded ? (
            <FolderOpen size={14} strokeWidth={1.5} style={{ color: "var(--accent-text)", flexShrink: 0 }} />
          ) : (
            <Folder size={14} strokeWidth={1.5} style={{ color: "var(--text-secondary)", flexShrink: 0 }} />
          )}
          <span
            style={{
              fontSize: "var(--text-sm)",
              color: "var(--text-primary)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              flex: 1,
            }}
          >
            {node.item.name}
          </span>
          {isLoading && <span className="mono" style={{ fontSize: "var(--text-2xs)", color: "var(--accent-text)" }}>⟳</span>}
        </div>
        {node.expanded && node.children.length > 0 && (
          <div>{node.children.map((child) => renderNode(child))}</div>
        )}
      </div>
    );
  };

  if (loadingRoots) {
    return (
      <div style={{ padding: "var(--space-4)", color: "var(--text-muted)", fontSize: "var(--text-xs)" }}>
        Loading workspace...
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflowY: "auto", padding: "var(--space-2)" }}>
      {tree.map((node) => renderNode(node))}
    </div>
  );
}
interface TreeNode {
  item: DirEntryItem;
  children: TreeNode[];
  expanded: boolean;
  loading: boolean;
  depth: number;
}

export function FileExplorer({
  workspaceRoot,
  onFileClick,
  onFileRightClick,
  onFolderToggle,
}: FileExplorerProps) {
  const [tree, setTree] = useState<TreeNode[]>([]);
  const [loadingRoots, setLoadingRoots] = useState(true);