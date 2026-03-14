import type { Sandbox } from "@e2b/code-interpreter";

// Config files that need to be written to the sandbox (packages are pre-installed in the template)
const BOOTSTRAP_FILES: Record<string, string> = {
  "package.json": JSON.stringify(
    {
      name: "web3-dapp",
      version: "0.1.0",
      private: true,
      scripts: {
        dev: "next dev --port 3000",
        build: "next build",
        start: "next start",
      },
      dependencies: {
        next: "14.2.21",
        react: "18.3.1",
        "react-dom": "18.3.1",
        typescript: "5.6.3",
        "@types/node": "20.17.12",
        "@types/react": "18.3.18",
        "@types/react-dom": "18.3.5",
        wagmi: "2.14.16",
        viem: "2.22.8",
        "@tanstack/react-query": "5.62.16",
        "@rainbow-me/rainbowkit": "2.2.3",
        "@openzeppelin/contracts": "5.1.0",
        tailwindcss: "3.4.17",
        postcss: "8.4.49",
        autoprefixer: "10.4.20",
      },
      devDependencies: {
        hardhat: "2.22.17",
      },
    },
    null,
    2
  ),

  "tsconfig.json": JSON.stringify(
    {
      compilerOptions: {
        target: "es5",
        lib: ["dom", "dom.iterable", "esnext"],
        allowJs: true,
        skipLibCheck: true,
        strict: true,
        noEmit: true,
        esModuleInterop: true,
        module: "esnext",
        moduleResolution: "bundler",
        resolveJsonModule: true,
        isolatedModules: true,
        jsx: "preserve",
        incremental: true,
        plugins: [{ name: "next" }],
        paths: { "@/*": ["./src/*"] },
      },
      include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"],
      exclude: ["node_modules"],
    },
    null,
    2
  ),

  "next.config.mjs": `/** @type {import('next').NextConfig} */
const nextConfig = {};
export default nextConfig;
`,

  "tailwind.config.ts": `import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
};
export default config;
`,

  "postcss.config.mjs": `/** @type {import('postcss').Config} */
const config = {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
};
export default config;
`,

  "src/app/globals.css": `@tailwind base;
@tailwind components;
@tailwind utilities;
`,

  "src/app/layout.tsx": `import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Web3 dApp",
  description: "Generated Web3 dApp",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
`,

  "src/app/page.tsx": `export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-24">
      <h1 className="text-4xl font-bold">Web3 dApp</h1>
      <p className="mt-4 text-lg text-gray-500">Building...</p>
    </main>
  );
}
`,

  "hardhat.config.ts": `import type { HardhatUserConfig } from "hardhat/config";

const config: HardhatUserConfig = {
  solidity: "0.8.24",
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
};

export default config;
`,
};

/**
 * Bootstrap a fresh sandbox: write config files + start dev server.
 * Only call this for NEW sandboxes, not reconnections.
 */
export async function bootstrapSandbox(sandbox: Sandbox): Promise<void> {
  // Write all config/boilerplate files (packages are pre-installed in the template)
  for (const [filePath, content] of Object.entries(BOOTSTRAP_FILES)) {
    await sandbox.files.write(`/home/user/app/${filePath}`, content);
  }

  await ensureDevServer(sandbox);
}

/**
 * Ensure the dev server is running. Call on every agent run (fresh or reconnect).
 */
export async function ensureDevServer(sandbox: Sandbox): Promise<void> {
  // Check if dev server is already running
  try {
    const check = await sandbox.commands.run(
      "curl -s -o /dev/null -w '%{http_code}' http://localhost:3000",
      { timeoutMs: 5_000 }
    );
    if (check.stdout.includes("200")) return; // Already running
  } catch {
    // Not running, start it
  }

  // Start dev server in background
  sandbox.commands.run("cd /home/user/app && npm run dev", {
    background: true,
    timeoutMs: 600_000,
  });

  // Poll until ready (up to 30s)
  for (let i = 0; i < 15; i++) {
    await new Promise((r) => setTimeout(r, 2000));
    try {
      const check = await sandbox.commands.run(
        "curl -s -o /dev/null -w '%{http_code}' http://localhost:3000",
        { timeoutMs: 5_000 }
      );
      if (check.stdout.includes("200")) break;
    } catch {
      // Not ready yet
    }
  }
}
