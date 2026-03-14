"use client";

import { useEffect, useState } from "react";
import { Loader2, Zap } from "lucide-react";

const STATUS_MESSAGES = [
  "Analyzing your request...",
  "Setting up sandbox...",
  "Writing smart contracts...",
  "Generating frontend code...",
  "Compiling contracts...",
  "Building components...",
  "Optimizing layout...",
  "Adding final touches...",
  "Almost ready...",
];

export function MessageLoading() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
    }, 2500);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex gap-3">
      <div className="h-6 w-6 rounded-md flex items-center justify-center shrink-0 mt-0.5 bg-web3-muted">
        <Zap className="h-3 w-3 text-web3 animate-pulse" />
      </div>
      <div className="rounded-xl px-3.5 py-2.5 text-sm bg-card border border-border/30">
        <div className="flex items-center gap-2">
          <Loader2 className="h-3 w-3 text-web3 animate-spin" />
          <span className="text-muted-foreground text-sm">{STATUS_MESSAGES[index]}</span>
        </div>
      </div>
    </div>
  );
}
