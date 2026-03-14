"use client";

import { ChatPanel } from "./chat-panel";
import { PreviewPanel } from "./preview-panel";
import { ProjectHeader } from "./project-header";

interface ProjectViewProps {
  projectId: string;
}

export function ProjectView({ projectId }: ProjectViewProps) {
  return (
    <div className="h-screen flex flex-col overflow-hidden bg-background">
      <ProjectHeader projectId={projectId} />
      <div className="flex-1 flex min-h-0">
        <div className="w-[35%] min-w-[300px] max-w-[600px] border-r border-border/40">
          <ChatPanel projectId={projectId} />
        </div>
        <div className="flex-1 min-w-0">
          <PreviewPanel projectId={projectId} />
        </div>
      </div>
    </div>
  );
}
