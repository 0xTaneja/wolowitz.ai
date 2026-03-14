export const SANDBOX_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes
export const MAX_AGENT_ITERATIONS = 15;

export interface AgentRunEvent {
  name: "agent/run";
  data: {
    projectId: string;
    messageId: string;
    userId: string;
  };
}

export interface ToolResult {
  tool: string;
  result: string;
  error?: string;
}
