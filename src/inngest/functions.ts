import { OpenRouter } from "@openrouter/sdk";
import { inngest } from "./client";
import { db } from "@/lib/db";
import {
  getOrCreateSandbox,
  getSandboxPreviewUrl,
  readAllProjectFiles,
} from "@/lib/sandbox";
import { bootstrapSandbox, ensureDevServer } from "@/lib/sandbox-bootstrap";
import { toolDefinitions, executeTool } from "./tools";
import {
  WEB3_AGENT_PROMPT,
  RESPONSE_PROMPT,
  FRAGMENT_TITLE_PROMPT,
} from "./prompts";
import { MAX_AGENT_ITERATIONS } from "./types";
import type { ToolCall } from "./tools";

const openrouter = new OpenRouter({
  apiKey: process.env.OPENROUTER_API_KEY!,
});

const MODEL = process.env.LLM_MODEL || "anthropic/claude-opus-4.6";

// Convert our tool definitions to OpenAI function-calling format
function toOpenRouterTools() {
  return toolDefinitions.map((t) => ({
    type: "function" as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }));
}

type ChatMessage = {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  toolCalls?: Array<{
    id: string;
    type: "function";
    function: { name: string; arguments: string };
  }>;
  toolCallId?: string;
};

export const agentRun = inngest.createFunction(
  {
    id: "agent-run",
    retries: 0,
  },
  { event: "agent/run" },
  async ({ event, step }) => {
    const { projectId } = event.data;

    // 1. Get project and message history
    const project = await step.run("get-project", async () => {
      return db.project.findUniqueOrThrow({
        where: { id: projectId },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
            include: { fragment: true },
          },
        },
      });
    });

    // 2. Create or reconnect sandbox
    const sandboxInfo = await step.run("setup-sandbox", async () => {
      const sandbox = await getOrCreateSandbox(project.sandboxId);
      const sandboxId = sandbox.sandboxId;
      const previewUrl = getSandboxPreviewUrl(sandbox);

      await db.project.update({
        where: { id: projectId },
        data: { sandboxId },
      });

      // Bootstrap fresh sandbox or just ensure dev server is running
      const isNewSandbox = !project.sandboxId || project.sandboxId !== sandboxId;
      if (isNewSandbox) {
        await bootstrapSandbox(sandbox);
      } else {
        await ensureDevServer(sandbox);
      }

      return { sandboxId, previewUrl };
    });

    // 3. Run the agentic loop
    const agentResult = await step.run("agent-loop", async () => {
      const sandbox = await getOrCreateSandbox(sandboxInfo.sandboxId);
      const terminalLogs: string[] = [];
      let taskSummary = "";

      // Build message history
      const messages: ChatMessage[] = [
        { role: "system", content: WEB3_AGENT_PROMPT },
      ];

      for (const m of project.messages) {
        messages.push({
          role: m.role === "USER" ? "user" : "assistant",
          content: m.content,
        });
      }

      const tools = toOpenRouterTools();

      for (let i = 0; i < MAX_AGENT_ITERATIONS; i++) {
        console.log(`[agent-loop] iteration ${i + 1}/${MAX_AGENT_ITERATIONS}, messages: ${messages.length}`);

        const response = await openrouter.chat.send({
          chatGenerationParams: {
            model: MODEL,
            messages: messages as any,
            maxTokens: 16000,
            tools: tools as any,
          },
        });

        const choice = response.choices?.[0];
        if (!choice) {
          console.log("[agent-loop] no choice returned, breaking");
          break;
        }

        const msg = choice.message;
        console.log(`[agent-loop] finishReason=${choice.finishReason}, hasContent=${!!msg.content}, contentLen=${msg.content?.length || 0}, toolCalls=${JSON.stringify(msg.toolCalls?.map((tc: any) => tc.function?.name) || [])}`);

        const assistantMessage: ChatMessage = {
          role: "assistant",
          content: msg.content || null,
        };

        // Check for tool calls — check both camelCase and snake_case from API
        const rawMsg = msg as any;
        const toolCalls = msg.toolCalls || rawMsg.tool_calls || [];
        if (toolCalls.length > 0) {
          assistantMessage.toolCalls = toolCalls.map((tc: any) => ({
            id: tc.id,
            type: "function" as const,
            function: {
              name: tc.function.name,
              arguments:
                typeof tc.function.arguments === "string"
                  ? tc.function.arguments
                  : JSON.stringify(tc.function.arguments),
            },
          }));
        }

        messages.push(assistantMessage);

        // Extract task summary from text
        if (msg.content) {
          const summaryMatch = msg.content.match(
            /<task_summary>([\s\S]*?)<\/task_summary>/
          );
          if (summaryMatch) {
            taskSummary = summaryMatch[1].trim();
          }
        }

        // If no tool calls, we're done
        if (toolCalls.length === 0) {
          console.log("[agent-loop] no tool calls, breaking. Content preview:", msg.content?.slice(0, 200));
          break;
        }

        console.log(`[agent-loop] executing ${toolCalls.length} tool call(s)`);

        // Execute tool calls
        for (const tc of toolCalls) {
          let args: Record<string, unknown>;
          try {
            args =
              typeof tc.function.arguments === "string"
                ? JSON.parse(tc.function.arguments)
                : tc.function.arguments;
          } catch {
            // Truncated JSON from maxTokens limit — tell the model to retry
            console.log(`[agent-loop] truncated JSON for ${tc.function.name}, asking to retry`);
            messages.push({
              role: "tool",
              content: "Error: Your previous response was truncated (output too long). Please retry with fewer files per call — split into smaller batches.",
              toolCallId: tc.id,
            });
            continue;
          }

          const toolCall: ToolCall = {
            name: tc.function.name,
            arguments: args,
          };

          terminalLogs.push(
            `> [${toolCall.name}] ${JSON.stringify(toolCall.arguments).slice(0, 200)}`
          );

          let resultContent: string;
          try {
            resultContent = await executeTool(sandbox, toolCall);
            terminalLogs.push(resultContent.slice(0, 500));
          } catch (error) {
            resultContent = `Error: ${error instanceof Error ? error.message : String(error)}`;
            terminalLogs.push(`ERROR: ${resultContent}`);
          }

          messages.push({
            role: "tool",
            content: resultContent,
            toolCallId: tc.id,
          });
        }

        // If finish reason is stop, break
        if (choice.finishReason === "stop") {
          break;
        }
      }

      // Restart dev server after agent writes files (it may have crashed from bad imports mid-write)
      try {
        await sandbox.commands.run("pkill -f 'next dev' || true", { timeoutMs: 5_000 });
      } catch { /* ignore */ }
      sandbox.commands.run("cd /home/user/app && npm run dev", {
        background: true,
        timeoutMs: 600_000,
      });
      // Wait for dev server to be ready
      for (let j = 0; j < 15; j++) {
        await new Promise((r) => setTimeout(r, 2000));
        try {
          const check = await sandbox.commands.run(
            "curl -s -o /dev/null -w '%{http_code}' http://localhost:3000",
            { timeoutMs: 5_000 }
          );
          if (check.stdout.includes("200")) break;
        } catch { /* not ready */ }
      }

      // Read all project files from sandbox
      const files = await readAllProjectFiles(sandbox);

      return {
        files,
        taskSummary,
        terminalLogs,
        previewUrl: `https://${sandboxInfo.previewUrl}`,
      };
    });

    // 4. Generate a title
    const title = await step.run("generate-title", async () => {
      const response = await openrouter.chat.send({
        chatGenerationParams: {
          model: MODEL,
          messages: [
            { role: "system", content: FRAGMENT_TITLE_PROMPT },
            {
              role: "user",
              content:
                agentResult.taskSummary ||
                project.messages[project.messages.length - 1]?.content ||
                "Code generation",
            },
          ] as any,
          maxTokens: 20,
        },
      });
      return response.choices?.[0]?.message?.content?.trim() || "Generated Code";
    });

    // 5. Generate user-friendly response
    const responseText = await step.run("generate-response", async () => {
      const response = await openrouter.chat.send({
        chatGenerationParams: {
          model: MODEL,
          messages: [
            { role: "system", content: RESPONSE_PROMPT },
            {
              role: "user",
              content: `Task summary: ${agentResult.taskSummary || "Code was generated for the project."}`,
            },
          ] as any,
          maxTokens: 200,
        },
      });
      return (
        response.choices?.[0]?.message?.content?.trim() ||
        "Your code has been generated!"
      );
    });

    // 6. Save assistant message + fragment to DB
    await step.run("save-result", async () => {
      await db.message.create({
        data: {
          content: responseText,
          role: "ASSISTANT",
          type: "RESULT",
          projectId,
          fragment: {
            create: {
              title,
              sandboxUrl: agentResult.previewUrl,
              files: agentResult.files,
              contractAddresses: {},
            },
          },
        },
      });
    });

    return { success: true, title };
  }
);
