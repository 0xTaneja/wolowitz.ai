import { ScrollArea } from "@/components/ui/scroll-area";

interface TerminalViewProps {
  lines: string[];
}

export function TerminalView({ lines }: TerminalViewProps) {
  if (lines.length === 0) {
    return (
      <div className="h-full bg-[oklch(0.10_0.005_260)] flex items-center justify-center">
        <p className="text-sm text-muted-foreground font-mono">
          $ waiting for agent...
        </p>
      </div>
    );
  }

  return (
    <ScrollArea className="h-full bg-[oklch(0.10_0.005_260)]">
      <div className="p-4 font-mono text-xs leading-relaxed">
        {lines.map((line, i) => (
          <div key={i} className="text-muted-foreground whitespace-pre-wrap">
            {line}
          </div>
        ))}
      </div>
    </ScrollArea>
  );
}
