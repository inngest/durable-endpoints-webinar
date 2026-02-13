// Shared types for DeepResearch

export type ClarificationQuestion = {
  id: string;
  question: string;
  options?: string[];
};

export type Source = {
  title: string;
  url: string;
  favicon?: string;
};

export type ResearchState =
  | "idle"
  | "loading-clarifications"
  | "clarifying"
  | "researching"
  | "complete"
  | "error";

export type LogEntry = {
  timestamp: string;
  type:
    | "info"
    | "search"
    | "source"
    | "learning"
    | "complete"
    | "error"
    | "reasoning"
    | "synthesis"
    | "follow-up";
  message: string;
  duration?: number;
  queryReasoning?: string;
  queryAngle?: string;
  sourceRationale?: string;
  learningConnection?: string;
  synthesisNote?: string;
  followUpReasoning?: string;
};
