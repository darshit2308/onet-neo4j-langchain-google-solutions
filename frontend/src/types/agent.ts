export const AGENT_NODE_ORDER = [
  "parser",
  "role_extractor",
  "gatekeeper",
  "locator",
  "connector",
  "supervisor",
  "pathfinder",
  "market_researcher",
  "social_scout",
  "media_expert",
  "academic_advisor",
  "project_architect",
  "data_aggregator",
  "consultor",
  "critic"
] as const;

export type AgentNodeName = (typeof AGENT_NODE_ORDER)[number];
export type AgentStatus = "pending" | "running" | "done" | "skipped";

export interface AgentNodeStatus {
  node: AgentNodeName;
  status: AgentStatus;
  index: number;
  durationMs?: number;
}

export type ChatStreamEvent =
  | { event: "agent_start"; node: AgentNodeName; index: number }
  | { event: "agent_done"; node: AgentNodeName; index: number }
  | { event: "token"; text: string; index: number }
  | { event: "complete"; roadmap: unknown; message_id: string }
  | { event: string; [key: string]: unknown };
