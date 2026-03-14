import { Sandbox } from "@e2b/code-interpreter";

const SANDBOX_TIMEOUT = 30 * 60 * 1000; // 30 minutes
const SANDBOX_TEMPLATE = process.env.E2B_SANDBOX_TEMPLATE || "base";

export async function createSandbox(): Promise<Sandbox> {
  const sandbox = await Sandbox.create(SANDBOX_TEMPLATE, {
    timeoutMs: SANDBOX_TIMEOUT,
  });
  return sandbox;
}

export async function connectToSandbox(sandboxId: string): Promise<Sandbox> {
  const sandbox = await Sandbox.connect(sandboxId);
  return sandbox;
}

export async function getOrCreateSandbox(
  sandboxId: string | null
): Promise<Sandbox> {
  if (sandboxId) {
    try {
      return await connectToSandbox(sandboxId);
    } catch {
      // Sandbox expired or doesn't exist, create new one
      return await createSandbox();
    }
  }
  return await createSandbox();
}

export async function runCommand(
  sandbox: Sandbox,
  command: string
): Promise<{ stdout: string; stderr: string; exitCode: number }> {
  const result = await sandbox.commands.run(command, {
    timeoutMs: 120_000, // 2 min per command
  });
  return {
    stdout: result.stdout,
    stderr: result.stderr,
    exitCode: result.exitCode,
  };
}

export async function writeFile(
  sandbox: Sandbox,
  path: string,
  content: string
): Promise<void> {
  await sandbox.files.write(path, content);
}

export async function readFile(
  sandbox: Sandbox,
  path: string
): Promise<string> {
  return await sandbox.files.read(path);
}

export async function listFiles(
  sandbox: Sandbox,
  path: string = "/home/user/app"
): Promise<string[]> {
  const entries = await sandbox.files.list(path);
  const files: string[] = [];

  for (const entry of entries) {
    if (entry.type === "file") {
      files.push(entry.path);
    }
  }

  return files;
}

export async function readAllProjectFiles(
  sandbox: Sandbox,
  basePath: string = "/home/user/app/src"
): Promise<Record<string, string>> {
  const files: Record<string, string> = {};

  async function walk(dirPath: string) {
    const entries = await sandbox.files.list(dirPath);
    for (const entry of entries) {
      if (entry.type === "file") {
        // Store relative to /home/user/app/
        const relativePath = entry.path.replace("/home/user/app/", "");
        try {
          files[relativePath] = await sandbox.files.read(entry.path);
        } catch {
          // Skip unreadable files (binary, etc.)
        }
      } else if (entry.type === "dir") {
        // Skip node_modules, .next, .git
        const dirName = entry.name;
        if (!["node_modules", ".next", ".git", "dist"].includes(dirName)) {
          await walk(entry.path);
        }
      }
    }
  }

  await walk(basePath);

  // Also read contract files
  try {
    await walk("/home/user/app/contracts");
  } catch {
    // contracts dir may not exist yet
  }

  // Also read hardhat config
  try {
    files["hardhat.config.ts"] = await sandbox.files.read(
      "/home/user/app/hardhat.config.ts"
    );
  } catch {
    // may not exist
  }

  return files;
}

export function getSandboxPreviewUrl(sandbox: Sandbox): string {
  return sandbox.getHost(3000);
}
