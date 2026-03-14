/**
 * Build a custom E2B sandbox template with Next.js + Web3 packages pre-installed.
 * Run with: npx tsx scripts/build-template.ts
 */
import { Template } from "e2b";
import "dotenv/config";

const template = Template()
  .fromNodeImage("20")
  .setWorkdir("/home/user/app")
  // Create project structure
  .makeDir("/home/user/app/src/app")
  .makeDir("/home/user/app/src/components")
  .makeDir("/home/user/app/src/hooks")
  .makeDir("/home/user/app/src/lib")
  .makeDir("/home/user/app/contracts")
  .makeDir("/home/user/app/scripts")
  .makeDir("/home/user/app/test")
  // Install core packages
  .npmInstall([
    "next@14.2.21",
    "react@18.3.1",
    "react-dom@18.3.1",
    "typescript@5.6.3",
    "@types/node@20.17.12",
    "@types/react@18.3.18",
    "@types/react-dom@18.3.5",
    "tailwindcss@3.4.17",
    "postcss@8.4.49",
    "autoprefixer@10.4.20",
  ])
  // Install Web3 packages separately
  .npmInstall([
    "wagmi@2.14.16",
    "viem@2.22.8",
    "@tanstack/react-query@5.62.16",
    "@rainbow-me/rainbowkit@2.2.3",
    "@openzeppelin/contracts@5.1.0",
  ])
  // Install Hardhat
  .npmInstall(["hardhat@2.22.17"], { D: true });

async function main() {
  console.log("Building E2B template 'web3-nextjs'...");
  console.log("This may take a few minutes.\n");

  const buildInfo = await Template.build(template, "web3-nextjs", {
    cpuCount: 2,
    memoryMB: 4096,
    onBuildLogs: (log) => {
      process.stdout.write(log.message);
    },
    apiKey: process.env.E2B_API_KEY,
  });

  console.log("\n\nTemplate built successfully!");
  console.log("Template ID:", buildInfo.templateID);
  console.log("Build ID:", buildInfo.buildID);
  console.log(
    "\nUpdate your .env with:\nE2B_SANDBOX_TEMPLATE=web3-nextjs"
  );
}

main().catch((err) => {
  console.error("Build failed:", err);
  process.exit(1);
});
