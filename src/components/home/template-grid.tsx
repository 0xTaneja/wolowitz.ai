"use client";

import { Coins, Image, ArrowLeftRight, Vote, Landmark, Wallet, TreePalm, Users } from "lucide-react";

const templates = [
  {
    icon: Coins,
    title: "Token Launch",
    prompt:
      "Create an ERC-20 token with a launch page showing total supply, a transfer form, and wallet balance display.",
  },
  {
    icon: Image,
    title: "NFT Collection",
    prompt:
      "Create an ERC-721 NFT collection with a minting page, gallery view, and metadata stored on IPFS.",
  },
  {
    icon: ArrowLeftRight,
    title: "DEX Swap",
    prompt:
      "Create a Uniswap-style token swap interface with token selection, price quotes, and slippage settings.",
  },
  {
    icon: Vote,
    title: "DAO Dashboard",
    prompt:
      "Create a DAO with a Governor contract, proposal creation, voting interface, and execution dashboard.",
  },
  {
    icon: Landmark,
    title: "Staking dApp",
    prompt:
      "Create a token staking dApp where users can stake tokens, view APY, track rewards, and claim earnings.",
  },
  {
    icon: Wallet,
    title: "Portfolio",
    prompt:
      "Create a portfolio tracker that shows connected wallet balances, token holdings, and NFTs across EVM chains.",
  },
  {
    icon: TreePalm,
    title: "Airdrop Tool",
    prompt:
      "Create a Merkle tree airdrop contract with a claim page where users can check eligibility and claim tokens.",
  },
  {
    icon: Users,
    title: "Multisig",
    prompt:
      "Create a multisig wallet contract with an approval UI for submitting, confirming, and executing transactions.",
  },
];

interface TemplateGridProps {
  onSelect: (prompt: string) => void;
}

export function TemplateGrid({ onSelect }: TemplateGridProps) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground/60 uppercase tracking-wider mb-4 text-center">
        Or start from a template
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {templates.map((template) => (
          <button
            key={template.title}
            onClick={() => onSelect(template.prompt)}
            className="flex flex-col items-center gap-2.5 p-4 rounded-xl border border-border/30 bg-card/40 hover:bg-card hover:border-web3/30 transition-all text-center group cursor-pointer"
          >
            <div className="h-9 w-9 rounded-lg bg-secondary/80 group-hover:bg-web3-muted flex items-center justify-center transition-colors">
              <template.icon className="h-4 w-4 text-muted-foreground group-hover:text-web3 transition-colors" />
            </div>
            <span className="text-xs font-medium text-muted-foreground group-hover:text-foreground transition-colors">{template.title}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
