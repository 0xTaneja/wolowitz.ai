"use client";

import Link from "next/link";
import { Zap, Plus, Loader2, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/trpc/client";
import { formatDistanceToNow } from "date-fns";

export function ProjectList() {
  const projects = trpc.projects.getMany.useQuery();

  if (projects.isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />
      </div>
    );
  }

  if (!projects.data || projects.data.length === 0) {
    return (
      <div className="text-center py-20">
        <div className="h-14 w-14 rounded-2xl bg-secondary/50 flex items-center justify-center mx-auto mb-4">
          <Zap className="h-6 w-6 text-muted-foreground/40" />
        </div>
        <p className="text-sm text-muted-foreground mb-4">No projects yet</p>
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-web3 hover:text-web3/80 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Create your first dApp
        </Link>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {projects.data.map((project) => (
        <Link
          key={project.id}
          href={`/projects/${project.id}`}
          className="border border-border/30 rounded-xl p-4 hover:border-border/60 hover:bg-card/80 transition-all group"
        >
          <div className="flex items-start justify-between mb-3">
            <div className="h-8 w-8 rounded-lg bg-web3-muted/50 group-hover:bg-web3-muted flex items-center justify-center transition-colors">
              <Zap className="h-3.5 w-3.5 text-web3/60 group-hover:text-web3 transition-colors" />
            </div>
            <Badge variant="outline" className="text-[10px] font-medium">
              {project.chain.replace("_", " ")}
            </Badge>
          </div>
          <h3 className="font-medium text-sm mb-1 truncate group-hover:text-foreground transition-colors">
            {project.name}
          </h3>
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-muted-foreground">
              {formatDistanceToNow(new Date(project.updatedAt), {
                addSuffix: true,
              })}
            </p>
            <ArrowRight className="h-3 w-3 text-muted-foreground/0 group-hover:text-muted-foreground transition-all" />
          </div>
        </Link>
      ))}
    </div>
  );
}
