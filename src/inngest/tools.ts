import { Sandbox } from "@e2b/code-interpreter";
import {
  runCommand,
  writeFile,
  readFile,
} from "@/lib/sandbox";

export interface ToolCall {
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>;
}

export const toolDefinitions: ToolDefinition[] = [
  {
    name: "createOrUpdateFiles",
    description:
      "Create or update one or more files in the project. Provide a map of file paths to their content. Paths are relative to the project root (/home/user/app/).",
    parameters: {
      type: "object",
      properties: {
        files: {
          type: "object",
          description:
            "Map of file paths (relative to project root) to file content. Example: { 'src/App.tsx': 'import ...', 'contracts/Token.sol': 'pragma solidity...' }",
          additionalProperties: { type: "string" },
        },
      },
      required: ["files"],
    },
  },
  {
    name: "readFiles",
    description:
      "Read the contents of one or more files. Provide an array of file paths relative to the project root.",
    parameters: {
      type: "object",
      properties: {
        paths: {
          type: "array",
          items: { type: "string" },
          description: "Array of file paths to read, relative to project root.",
        },
      },
      required: ["paths"],
    },
  },
  {
    name: "terminal",
    description:
      "Run a shell command in the sandbox. Use for: npm install, npx hardhat compile, npx hardhat test, etc. The working directory is /home/user/app/.",
    parameters: {
      type: "object",
      properties: {
        command: {
          type: "string",
          description: "The shell command to run.",
        },
      },
      required: ["command"],
    },
  },
  {
    name: "compileContracts",
    description:
      "Compile all Solidity contracts using Hardhat. Returns compilation output including any errors and the generated artifacts (ABI, bytecode).",
    parameters: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "deployContract",
    description:
      "Deploy a compiled contract to the configured network. Requires the contract name and optional constructor arguments.",
    parameters: {
      type: "object",
      properties: {
        contractName: {
          type: "string",
          description: "Name of the contract to deploy (must be compiled first).",
        },
        constructorArgs: {
          type: "array",
          items: { type: "string" },
          description: "Constructor arguments as strings.",
        },
        network: {
          type: "string",
          description:
            "Network to deploy to. Options: hardhat, sepolia, baseSepolia, arbitrumSepolia, polygonAmoy. Defaults to hardhat.",
        },
      },
      required: ["contractName"],
    },
  },
];

export async function executeTool(
  sandbox: Sandbox,
  tool: ToolCall
): Promise<string> {
  switch (tool.name) {
    case "createOrUpdateFiles": {
      const files = tool.arguments.files as Record<string, string>;
      const results: string[] = [];
      for (const [path, content] of Object.entries(files)) {
        const fullPath = path.startsWith("/")
          ? path
          : `/home/user/app/${path}`;
        await writeFile(sandbox, fullPath, content);
        results.push(`Written: ${path}`);
      }
      return results.join("\n");
    }

    case "readFiles": {
      const paths = tool.arguments.paths as string[];
      const results: string[] = [];
      for (const path of paths) {
        const fullPath = path.startsWith("/")
          ? path
          : `/home/user/app/${path}`;
        try {
          const content = await readFile(sandbox, fullPath);
          results.push(`--- ${path} ---\n${content}`);
        } catch {
          results.push(`--- ${path} ---\nFile not found or unreadable.`);
        }
      }
      return results.join("\n\n");
    }

    case "terminal": {
      const command = tool.arguments.command as string;
      const result = await runCommand(sandbox, command);
      let output = "";
      if (result.stdout) output += result.stdout;
      if (result.stderr) output += (output ? "\n" : "") + result.stderr;
      if (result.exitCode !== 0) {
        output += `\nExit code: ${result.exitCode}`;
      }
      return output || "(no output)";
    }

    case "compileContracts": {
      const result = await runCommand(
        sandbox,
        "cd /home/user/app && npx hardhat compile"
      );
      let output = "";
      if (result.stdout) output += result.stdout;
      if (result.stderr) output += (output ? "\n" : "") + result.stderr;
      return output || "Compilation completed with no output.";
    }

    case "deployContract": {
      const contractName = tool.arguments.contractName as string;
      const constructorArgs = (tool.arguments.constructorArgs as string[]) || [];
      const network = (tool.arguments.network as string) || "hardhat";

      // Generate a deploy script
      const argsStr = constructorArgs.map((a) => `"${a}"`).join(", ");
      const deployScript = `
const hre = require("hardhat");
async function main() {
  const Contract = await hre.ethers.getContractFactory("${contractName}");
  const contract = await Contract.deploy(${argsStr});
  await contract.waitForDeployment();
  const address = await contract.getAddress();
  console.log("DEPLOYED_ADDRESS:" + address);
}
main().catch((error) => {
  console.error(error);
  process.exit(1);
});
`;
      await writeFile(
        sandbox,
        "/home/user/app/scripts/_deploy_temp.js",
        deployScript
      );

      const result = await runCommand(
        sandbox,
        `cd /home/user/app && npx hardhat run scripts/_deploy_temp.js --network ${network}`
      );

      // Extract deployed address
      const output = result.stdout + "\n" + result.stderr;
      const addressMatch = output.match(/DEPLOYED_ADDRESS:(0x[a-fA-F0-9]{40})/);

      if (addressMatch) {
        return `Contract "${contractName}" deployed to: ${addressMatch[1]} on network: ${network}`;
      }

      return output || "Deployment produced no output.";
    }

    default:
      return `Unknown tool: ${tool.name}`;
  }
}
