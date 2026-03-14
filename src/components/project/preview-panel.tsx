"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Globe, Code, Terminal, FileText, RefreshCw, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CodeView } from "./code-view";
import { TerminalView } from "./terminal-view";
import { FileExplorer } from "./file-explorer";
import { trpc } from "@/trpc/client";
import { useState, useEffect, useRef } from "react";

interface PreviewPanelProps {
  projectId: string;
}

export function PreviewPanel({ projectId }: PreviewPanelProps) {
  const [iframeKey, setIframeKey] = useState(0);
  const prevFragmentIdRef = useRef<string | null>(null);

  const messages = trpc.messages.getMany.useQuery(
    { projectId },
    { refetchInterval: 3000 }
  );

  // Find the latest fragment (from the most recent assistant message)
  const latestFragment = messages.data
    ?.filter((m) => m.role === "ASSISTANT" && m.fragment)
    .map((m) => m.fragment)
    .pop();

  const sandboxUrl = latestFragment?.sandboxUrl || null;
  const files = (latestFragment?.files as Record<string, string>) || {};

  // Auto-refresh iframe when a new fragment arrives
  useEffect(() => {
    if (latestFragment?.id && latestFragment.id !== prevFragmentIdRef.current) {
      if (prevFragmentIdRef.current !== null) {
        // New fragment arrived — reload preview
        setIframeKey((k) => k + 1);
      }
      prevFragmentIdRef.current = latestFragment.id;
    }
  }, [latestFragment?.id]);

  return (
    <div className="h-full flex flex-col bg-background">
      <Tabs defaultValue="preview" className="h-full flex flex-col">
        <div className="border-b border-border/40 px-3 flex items-center justify-between">
          <TabsList className="bg-transparent h-10 gap-0.5">
            <TabsTrigger
              value="preview"
              className="text-xs gap-1.5 data-[state=active]:bg-secondary rounded-md px-2.5"
            >
              <Globe className="h-3.5 w-3.5" />
              Preview
            </TabsTrigger>
            <TabsTrigger
              value="code"
              className="text-xs gap-1.5 data-[state=active]:bg-secondary rounded-md px-2.5"
            >
              <Code className="h-3.5 w-3.5" />
              Code
            </TabsTrigger>
            <TabsTrigger
              value="terminal"
              className="text-xs gap-1.5 data-[state=active]:bg-secondary rounded-md px-2.5"
            >
              <Terminal className="h-3.5 w-3.5" />
              Terminal
            </TabsTrigger>
            <TabsTrigger
              value="files"
              className="text-xs gap-1.5 data-[state=active]:bg-secondary rounded-md px-2.5"
            >
              <FileText className="h-3.5 w-3.5" />
              Files
            </TabsTrigger>
          </TabsList>

          {sandboxUrl && (
            <div className="flex items-center gap-0.5">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => setIframeKey((k) => k + 1)}
              >
                <RefreshCw className="h-3.5 w-3.5" />
              </Button>
              <a href={sandboxUrl} target="_blank" rel="noopener noreferrer">
                <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground">
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </a>
            </div>
          )}
        </div>

        <TabsContent value="preview" className="flex-1 m-0">
          {sandboxUrl ? (
            <iframe
              key={iframeKey}
              src={sandboxUrl}
              className="w-full h-full border-0"
              title="Preview"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            />
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="h-12 w-12 rounded-2xl bg-secondary/50 flex items-center justify-center mx-auto mb-3">
                  <Globe className="h-5 w-5 text-muted-foreground/40" />
                </div>
                <p className="text-sm text-muted-foreground/60">
                  Preview will appear here once the agent starts building.
                </p>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="code" className="flex-1 m-0 overflow-hidden">
          <CodeView files={files} />
        </TabsContent>

        <TabsContent value="terminal" className="flex-1 m-0">
          <TerminalView lines={[]} />
        </TabsContent>

        <TabsContent value="files" className="flex-1 m-0 overflow-hidden">
          <FileExplorer files={files} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
