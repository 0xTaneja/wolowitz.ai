import { cn } from "@/lib/utils";
import { User, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface Fragment {
  id: string;
  title: string;
  sandboxUrl: string | null;
  files: unknown;
  contractAddresses: unknown;
}

interface MessageCardProps {
  role: "USER" | "ASSISTANT";
  content: string;
  fragment?: Fragment | null;
}

export function MessageCard({ role, content, fragment }: MessageCardProps) {
  const isUser = role === "USER";

  return (
    <div className={cn("flex gap-3", isUser && "flex-row-reverse")}>
      <div
        className={cn(
          "h-6 w-6 rounded-md flex items-center justify-center shrink-0 mt-0.5",
          isUser ? "bg-secondary" : "bg-web3-muted"
        )}
      >
        {isUser ? (
          <User className="h-3 w-3 text-secondary-foreground/70" />
        ) : (
          <Zap className="h-3 w-3 text-web3" />
        )}
      </div>
      <div
        className={cn(
          "rounded-xl px-3.5 py-2.5 text-sm max-w-[85%] leading-relaxed",
          isUser
            ? "bg-secondary text-secondary-foreground"
            : "bg-card border border-border/30"
        )}
      >
        <p>{content}</p>
        {fragment && (
          <div className="mt-2 pt-2 border-t border-border/20">
            <Badge variant="outline" className="text-[10px] font-medium">
              {fragment.title}
            </Badge>
          </div>
        )}
      </div>
    </div>
  );
}
