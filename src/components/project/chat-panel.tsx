"use client";

import { useState, useEffect, useRef } from "react";
import { Send, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCard } from "./message-card";
import { MessageLoading } from "./message-loading";
import { trpc } from "@/trpc/client";
import { toast } from "sonner";

interface ChatPanelProps {
  projectId: string;
}

export function ChatPanel({ projectId }: ChatPanelProps) {
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const messages = trpc.messages.getMany.useQuery(
    { projectId },
    { refetchInterval: 3000 }
  );

  const usage = trpc.usage.status.useQuery(undefined, {
    refetchInterval: 30000,
  });

  const sendMessage = trpc.messages.create.useMutation({
    onSuccess: () => {
      setInput("");
      messages.refetch();
      usage.refetch();
    },
    onError: (error) => {
      toast.error(error.message);
    },
  });

  const isLimitReached = usage.data?.remaining === 0;

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.data?.length]);

  const handleSend = () => {
    if (!input.trim() || sendMessage.isPending) return;
    sendMessage.mutate({ projectId, content: input.trim() });
  };

  const isWaitingForAgent =
    messages.data &&
    messages.data.length > 0 &&
    messages.data[messages.data.length - 1].role === "USER";

  return (
    <div className="h-full flex flex-col bg-background">
      <div className="px-4 py-3 border-b border-border/40">
        <h2 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Chat</h2>
      </div>

      <ScrollArea className="flex-1 px-4" ref={scrollRef}>
        {!messages.data || messages.data.length === 0 ? (
          <div className="flex items-center justify-center h-full py-20">
            <div className="text-center">
              <p className="text-sm text-muted-foreground/70">
                Describe what you want to build.
              </p>
              <p className="text-xs text-muted-foreground/40 mt-1">
                The agent will generate contracts and frontend code.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-4 py-4">
            {messages.data.map((msg) => (
              <MessageCard
                key={msg.id}
                role={msg.role}
                content={msg.content}
                fragment={msg.fragment}
              />
            ))}
            {isWaitingForAgent && <MessageLoading />}
          </div>
        )}
      </ScrollArea>

      <div className="p-3 border-t border-border/40">
        {isLimitReached && (
          <div className="mb-2 rounded-lg bg-destructive/10 border border-destructive/20 px-3 py-2 text-xs text-destructive">
            Daily limit reached ({usage.data?.limit} runs). Resets at midnight UTC.
          </div>
        )}
        <div className="relative input-glow rounded-xl">
          <Textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              isLimitReached
                ? "Daily limit reached..."
                : "Describe a change..."
            }
            className="min-h-[72px] bg-card/60 border-border/30 resize-none pr-12 text-sm rounded-xl"
            disabled={sendMessage.isPending || isLimitReached}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
                handleSend();
              }
            }}
          />
          <Button
            size="icon"
            className="absolute bottom-2 right-2 h-7 w-7 bg-web3 hover:bg-web3/90 text-web3-foreground rounded-lg shadow-sm"
            onClick={handleSend}
            disabled={!input.trim() || sendMessage.isPending || isLimitReached}
          >
            {sendMessage.isPending ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Send className="h-3 w-3" />
            )}
          </Button>
        </div>
        {usage.data && !isLimitReached && (
          <p className="mt-1.5 text-[10px] text-muted-foreground/50">
            {usage.data.remaining}/{usage.data.limit} runs remaining today
          </p>
        )}
      </div>
    </div>
  );
}
