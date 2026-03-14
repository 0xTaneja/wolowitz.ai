"use client";

import { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ChevronDown } from "lucide-react";

const chains = [
  { id: "BASE_SEPOLIA", name: "Base Sepolia", testnet: true },
  { id: "SEPOLIA", name: "Sepolia", testnet: true },
  { id: "ARBITRUM_SEPOLIA", name: "Arbitrum Sepolia", testnet: true },
  { id: "POLYGON_AMOY", name: "Polygon Amoy", testnet: true },
  { id: "ETHEREUM", name: "Ethereum", testnet: false },
  { id: "BASE", name: "Base", testnet: false },
  { id: "ARBITRUM", name: "Arbitrum", testnet: false },
  { id: "POLYGON", name: "Polygon", testnet: false },
  { id: "OPTIMISM", name: "Optimism", testnet: false },
] as const;

type ChainOption = (typeof chains)[number];

export function ChainSelector() {
  const [selected, setSelected] = useState<ChainOption>(chains[0]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 h-8 text-xs font-medium hover:bg-accent hover:text-accent-foreground">
        <span
          className={`h-2 w-2 rounded-full ${selected.testnet ? "bg-warning" : "bg-success"}`}
        />
        {selected.name}
        <ChevronDown className="h-3 w-3 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {chains.map((chain) => (
          <DropdownMenuItem key={chain.id} onClick={() => setSelected(chain)}>
            <span
              className={`h-2 w-2 rounded-full ${chain.testnet ? "bg-warning" : "bg-success"}`}
            />
            {chain.name}
            {chain.testnet && (
              <span className="ml-auto text-xs text-muted-foreground">
                testnet
              </span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
