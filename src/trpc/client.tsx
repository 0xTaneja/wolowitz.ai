"use client";

import type { AppRouter } from "./routers/_app";
import { createTRPCReact, httpBatchLink } from "@trpc/react-query";
import { QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient } from "./query-client";
import superjson from "superjson";
import { useState } from "react";

export const trpc = createTRPCReact<AppRouter>();

function getUrl() {
  if (typeof window !== "undefined") return "/api/trpc";
  return `${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/api/trpc`;
}

export function TRPCProvider({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  const [trpcClient] = useState(() =>
    trpc.createClient({
      links: [
        httpBatchLink({
          url: getUrl(),
          transformer: superjson,
        }),
      ],
    })
  );

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}
