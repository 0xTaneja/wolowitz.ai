"use client";

import { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";

interface CodeViewProps {
  files: Record<string, string>;
}

export function CodeView({ files }: CodeViewProps) {
  const filePaths = Object.keys(files);
  const [selectedFile, setSelectedFile] = useState<string>(filePaths[0] || "");

  if (filePaths.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <p className="text-sm text-muted-foreground">No files generated yet.</p>
      </div>
    );
  }

  return (
    <div className="h-full flex">
      {/* File tabs */}
      <div className="w-48 border-r border-border/50 shrink-0">
        <ScrollArea className="h-full">
          <div className="py-2">
            {filePaths.map((path) => (
              <button
                key={path}
                onClick={() => setSelectedFile(path)}
                className={cn(
                  "w-full text-left px-3 py-1.5 text-xs font-mono hover:bg-secondary/50 transition-colors truncate",
                  selectedFile === path && "bg-secondary text-secondary-foreground"
                )}
              >
                {path.split("/").pop()}
              </button>
            ))}
          </div>
        </ScrollArea>
      </div>

      {/* Code content */}
      <ScrollArea className="flex-1">
        <pre className="p-4 text-xs font-mono leading-relaxed">
          <code>{files[selectedFile] || ""}</code>
        </pre>
      </ScrollArea>
    </div>
  );
}
