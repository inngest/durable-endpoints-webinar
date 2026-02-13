/**
 * GET /api/research?researchId=...&topic=...&clarifications=...&depth=...&breadth=...
 *
 * Starts the deep research workflow. Returns immediately and runs
 * research in the background. Progress is delivered via the events
 * polling endpoint.
 */

import { NextRequest } from "next/server";
import type { AccumulatedResearch } from "@/lib/types";
import { emitProgress } from "@/lib/event-store";
import { generateSearchQueries, generateReport } from "@/lib/llm";
import { deepResearch } from "@/lib/deep-research";

async function runResearch(
  researchId: string,
  topic: string,
  clarifications: Record<string, string>,
  depth: number,
  breadth: number,
) {
  try {
    // Initialize accumulated research state
    const accumulated: AccumulatedResearch = {
      topic,
      sources: [],
      learnings: [],
      queries: [],
    };
    const existingUrls = new Set<string>();

    // Step 1: Generate initial search queries
    emitProgress(researchId, {
      type: "clarify-complete",
      progress: 5,
      reasoning:
        "Generating search queries based on your topic and clarifications...",
    });

    const initialQueries = await generateSearchQueries(topic, clarifications, breadth);

    console.log(
      `[Research ${researchId}] Generated ${initialQueries.length} initial queries`,
    );

    // Emit queries with their reasoning
    emitProgress(researchId, {
      type: "queries-generated",
      progress: 8,
      reasoning: `Generated ${initialQueries.length} research angles to explore`,
    });

    for (const q of initialQueries) {
      emitProgress(researchId, {
        type: "search-start",
        query: q.query,
        queryReasoning: q.reasoning,
        queryAngle: q.angle,
        progress: 10,
        reasoning: `Planning: "${q.angle}" — ${q.reasoning}`,
      });
    }

    // Step 2: Execute recursive deep research
    await deepResearch(
      researchId,
      topic,
      initialQueries,
      depth,
      depth,
      breadth,
      accumulated,
      existingUrls,
    );

    // Step 3: Generate final report
    emitProgress(researchId, {
      type: "report-generating",
      progress: 95,
      reasoning: "Synthesizing findings into a comprehensive report...",
    });

    const report = await generateReport(topic, accumulated);

    console.log(
      `[Research ${researchId}] Research complete. ${accumulated.sources.length} sources, ${accumulated.learnings.length} learnings`,
    );

    // Emit completion
    emitProgress(researchId, {
      type: "complete",
      progress: 100,
      reasoning: "Research complete!",
      result: {
        report,
        sourcesCount: accumulated.sources.length,
        learningsCount: accumulated.learnings.length,
      },
    });
  } catch (err) {
    console.error(`[Research ${researchId}] Error:`, err);
    emitProgress(researchId, {
      type: "error",
      progress: 0,
      reasoning: "Research failed",
      error: err instanceof Error ? err.message : "Unknown error",
    });
  }
}

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const researchId = url.searchParams.get("researchId");
  const topic = url.searchParams.get("topic");
  const clarificationsParam = url.searchParams.get("clarifications");
  const depth = parseInt(url.searchParams.get("depth") || "3", 10);
  const breadth = parseInt(url.searchParams.get("breadth") || "3", 10);

  // Parse clarifications from JSON string
  let clarifications: Record<string, string> = {};
  if (clarificationsParam) {
    try {
      clarifications = JSON.parse(clarificationsParam);
    } catch {
      // Ignore parse errors, use empty object
    }
  }

  if (!topic || !researchId) {
    return new Response(
      JSON.stringify({ error: "topic and researchId are required" }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  console.log(
    `[Research ${researchId}] Starting deep research for: "${topic}"`,
  );

  // Run research in the background (don't await)
  runResearch(researchId, topic, clarifications, depth, breadth);

  return new Response(
    JSON.stringify({ started: true, researchId }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" },
    },
  );
}
