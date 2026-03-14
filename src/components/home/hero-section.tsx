"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { TemplateGrid } from "./template-grid";
import { trpc } from "@/trpc/client";
import { toast } from "sonner";

export function HeroSection() {
  const [prompt, setPrompt] = useState("");
  const router = useRouter();

  const usage = trpc.usage.status.useQuery(undefined, {
    refetchInterval: 30000,
  });
  const isLimitReached = usage.data?.remaining === 0;

  const createProject = trpc.projects.create.useMutation({
    onSuccess: (project) => {
      router.push(`/projects/${project.id}`);
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const handleSubmit = () => {
    if (!prompt.trim()) return;
    const name = prompt.trim().slice(0, 50);
    createProject.mutate({ name, prompt: prompt.trim() });
  };

  const handleTemplateSelect = (templatePrompt: string) => {
    setPrompt(templatePrompt);
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-6 py-24">
      <div className="text-center mb-12">
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1] mb-5">
          Describe your dApp.
          <br />
          <span className="text-gradient">We build it.</span>
        </h1>
        <p className="text-muted-foreground text-base max-w-md mx-auto leading-relaxed">
          Smart contracts, frontend, and wallet connection — generated from a single prompt and deployed to any EVM chain.
        </p>
      </div>

      <div className="relative input-glow rounded-xl">
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            isLimitReached
              ? "Daily limit reached..."
              : "Create an ERC-721 NFT collection with a minting page, gallery view, and metadata on IPFS..."
          }
          className="min-h-[130px] bg-card/80 border-border/40 resize-none pr-14 text-[15px] leading-relaxed placeholder:text-muted-foreground/40 rounded-xl"
          disabled={createProject.isPending || isLimitReached}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              handleSubmit();
            }
          }}
        />
        <Button
          size="icon"
          className="absolute bottom-3 right-3 h-9 w-9 bg-web3 hover:bg-web3/90 text-web3-foreground rounded-lg shadow-lg shadow-web3/20"
          onClick={handleSubmit}
          disabled={!prompt.trim() || createProject.isPending || isLimitReached}
        >
          {createProject.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ArrowRight className="h-4 w-4" />
          )}
        </Button>
      </div>

      <p className="text-xs text-muted-foreground mt-3 text-center">
        {isLimitReached
          ? `Daily limit reached (${usage.data?.limit} runs). Resets at midnight UTC.`
          : usage.data
            ? `${usage.data.remaining}/${usage.data.limit} runs remaining today`
            : ""}
      </p>

      <div className="mt-14">
        <TemplateGrid onSelect={handleTemplateSelect} />
      </div>
    </div>
  );
}
