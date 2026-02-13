"use client";

import { useState, useCallback } from "react";
import type { ClarificationQuestion, Source, ResearchState } from "@/types";

function generateResearchId(): string {
  return `RES-${crypto.randomUUID().slice(0, 8)}`;
}

export function useResearch() {
  // Core state
  const [researchState, setResearchState] = useState<ResearchState>("idle");
  const [topic, setTopic] = useState("");
  const [questions, setQuestions] = useState<ClarificationQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, string>>({});

  // Progress state
  const [progress, setProgress] = useState(0);
  const [reasoning, setReasoning] = useState("");
  const [reasoningHistory, setReasoningHistory] = useState<string[]>([]);
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);

  // Results state
  const [sources, setSources] = useState<Source[]>([]);
  const [report, setReport] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Helper functions
  const updateReasoning = useCallback((newReasoning: string) => {
    if (newReasoning && newReasoning.trim()) {
      setReasoning(newReasoning);
      setReasoningHistory((prev) => [...prev, newReasoning]);
    }
  }, []);

  const resetState = useCallback(() => {
    setResearchState("idle");
    setQuestions([]);
    setAnswers({});
    setProgress(0);
    setReasoning("");
    setReasoningHistory([]);
    setIsHistoryExpanded(false);
    setSources([]);
    setReport(null);
    setError(null);
  }, []);

  // Process a single event from polling
  const processEvent = useCallback(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (data: any) => {
      if (data.type === "clarify-complete") {
        setProgress(data.progress || 5);
        updateReasoning(data.reasoning || "");
      } else if (data.type === "queries-generated") {
        setProgress(data.progress || 8);
        updateReasoning(data.reasoning || "");
      } else if (data.type === "search-start") {
        setProgress(data.progress || 10);
        updateReasoning(data.reasoning || "");
      } else if (data.type === "source-found") {
        if (data.source) {
          setSources((prev) => [data.source as Source, ...prev]);
        }
        updateReasoning(data.reasoning || "");
      } else if (data.type === "search-complete") {
        setProgress(data.progress || 0);
        updateReasoning(data.reasoning || "");
      } else if (data.type === "learning-extracted") {
        updateReasoning(data.reasoning || "");
      } else if (data.type === "synthesis") {
        updateReasoning(data.reasoning || "");
      } else if (data.type === "follow-up-reasoning") {
        updateReasoning(data.reasoning || "");
      } else if (data.type === "depth-complete") {
        setProgress(data.progress || 0);
        updateReasoning(data.reasoning || "");
      } else if (data.type === "report-generating") {
        setProgress(data.progress || 95);
        updateReasoning(data.reasoning || "Generating report...");
      } else if (data.type === "complete") {
        setProgress(100);
        updateReasoning("Research complete!");
        // Extract report from the complete event
        if (data.result && data.result.report) {
          setReport(data.result.report);
        }
        setResearchState("complete");
      } else if (data.type === "error") {
        setError(data.error || "Research failed");
        setResearchState("error");
      }
    },
    [updateReasoning],
  );

  // Submit topic and get clarification questions
  const handleTopicSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!topic.trim()) return;

      setResearchState("loading-clarifications");

      try {
        const res = await fetch(
          `/api/research/clarify?topic=${encodeURIComponent(topic)}`,
        );

        const data = await res.json();

        if (data.questions) {
          setQuestions(data.questions);
          setResearchState("clarifying");
        } else {
          throw new Error(data.error || "Failed to get questions");
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to get questions",
        );
        setResearchState("error");
      }
    },
    [topic],
  );

  // Submit answers and start research
  const handleStartResearch = useCallback(async () => {
    const researchId = generateResearchId();
    setResearchState("researching");

    const params = new URLSearchParams({
      researchId,
      topic,
      clarifications: JSON.stringify(answers),
      depth: "3",
      breadth: "10",
    });

    // Start the research request (returns immediately, runs in background)
    fetch(`/api/research?${params.toString()}`).catch((err) => {
      setError(err.message);
      setResearchState("error");
    });

    // Start polling for events
    let cursor = 0;
    let isPolling = true;

    const pollEvents = async () => {
      if (!isPolling) return;

      try {
        const res = await fetch(
          `/api/research/events?researchId=${encodeURIComponent(
            researchId,
          )}&cursor=${cursor}`,
        );
        const { events, cursor: nextCursor, status } = await res.json();

        cursor = nextCursor;

        for (const data of events) {
          processEvent(data);

          if (data.type === "complete" || data.type === "error") {
            isPolling = false;
            return;
          }
        }

        if (status === "running" || status === "pending") {
          setTimeout(pollEvents, 500);
        }
      } catch (err) {
        console.error("Polling error:", err);
        setTimeout(pollEvents, 1000);
      }
    };

    pollEvents();
  }, [topic, answers, processEvent]);

  return {
    researchState,
    topic,
    setTopic,
    questions,
    answers,
    setAnswers,
    progress,
    reasoning,
    reasoningHistory,
    isHistoryExpanded,
    setIsHistoryExpanded,
    sources,
    report,
    error,
    handleTopicSubmit,
    handleStartResearch,
    resetState,
  };
}
