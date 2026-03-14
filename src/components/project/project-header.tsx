"use client";

import Link from "next/link";
import { ChevronLeft, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ChainSelector } from "./chain-selector";
import { trpc } from "@/trpc/client";

interface ProjectHeaderProps {
  projectId: string;
}

export function ProjectHeader({ projectId }: ProjectHeaderProps) {
  const project = trpc.projects.getOne.useQuery({ id: projectId });

  return (
    <header className="h-12 border-b border-border/40 bg-background flex items-center justify-between px-3 shrink-0">
      <div className="flex items-center gap-2">
        <Link href="/dashboard">
          <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground">
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="w-px h-4 bg-border/50" />
        <div className="flex items-center gap-2">
          <div className="h-5 w-5 rounded bg-web3-muted flex items-center justify-center">
            <Zap className="h-3 w-3 text-web3" />
          </div>
          <span className="text-sm font-medium truncate max-w-[200px]">
            {project.data?.name || "Project"}
          </span>
        </div>
      </div>
      <ChainSelector />
    </header>
  );
}
