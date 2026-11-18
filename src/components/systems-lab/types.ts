export type AgentNodeBadge =
  | "idle"
  | "routing"
  | "retrieving"
  | "reranking"
  | "synthesizing"
  | "interrupted"
  | "completed";

export interface Scene3DAction {
  targetNodeId: string;
  action: "focus" | "highlight" | "reset";
  metadata?: Record<string, unknown>;
}

export interface TurnSpan {
  name: string;
  durationMs: number;
  inputTokens: number | null;
  outputTokens: number | null;
  costUsd: number | null;
}

export interface TurnTrace {
  traceId: string;
  traceparent: string;
  durationMs: number;
  spans: TurnSpan[];
  langfuseUrl: string | null;
}

export interface RetrievalPassage {
  citation: string;
  text: string;
  score: number;
}

export interface CopilotStateStreamEvent {
  threadId: string;
  badge: AgentNodeBadge;
  message?: string;
  sceneAction?: Scene3DAction;
  passages?: RetrievalPassage[];
  reranker?: string;
  timestamp: string;
  trace?: TurnTrace;
}
