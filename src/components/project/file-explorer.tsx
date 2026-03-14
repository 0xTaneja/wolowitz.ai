"use client";

import { ScrollArea } from "@/components/ui/scroll-area";
import { File, Folder } from "lucide-react";

interface FileExplorerProps {
  files: Record<string, string>;
}

interface TreeNode {
  name: string;
  path: string;
  isDir: boolean;
  children: TreeNode[];
}

function buildTree(files: Record<string, string>): TreeNode[] {
  const root: TreeNode[] = [];

  for (const filePath of Object.keys(files)) {
    const parts = filePath.split("/").filter(Boolean);
    let current = root;

    for (let i = 0; i < parts.length; i++) {
      const name = parts[i];
      const isLast = i === parts.length - 1;
      const path = parts.slice(0, i + 1).join("/");

      let node = current.find((n) => n.name === name);
      if (!node) {
        node = { name, path, isDir: !isLast, children: [] };
        current.push(node);
      }
      current = node.children;
    }
  }

  return root;
}

function TreeItem({ node, depth = 0 }: { node: TreeNode; depth?: number }) {
  return (
    <>
      <div
        className="flex items-center gap-2 px-3 py-1 hover:bg-secondary/50 cursor-pointer text-xs"
        style={{ paddingLeft: `${depth * 16 + 12}px` }}
      >
        {node.isDir ? (
          <Folder className="h-3.5 w-3.5 text-web3/70" />
        ) : (
          <File className="h-3.5 w-3.5 text-muted-foreground" />
        )}
        <span className="truncate">{node.name}</span>
      </div>
      {node.children.map((child) => (
        <TreeItem key={child.path} node={child} depth={depth + 1} />
      ))}
    </>
  );
}

export function FileExplorer({ files }: FileExplorerProps) {
  const tree = buildTree(files);

  if (tree.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-muted-foreground">No files yet.</p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full">
      <div className="py-2">
        {tree.map((node) => (
          <TreeItem key={node.path} node={node} />
        ))}
      </div>
    </ScrollArea>
  );
}
