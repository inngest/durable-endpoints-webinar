/**
 * GET /api/research/clarify?topic=...
 *
 * Generate clarification questions for a research topic.
 */

import { NextRequest } from "next/server";
import { generateClarificationQuestions } from "@/lib/llm";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const topic = url.searchParams.get("topic");

  if (!topic) {
    return new Response(JSON.stringify({ error: "topic is required" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  console.log(`[Clarify] Generating questions for: "${topic}"`);

  try {
    const questions = await generateClarificationQuestions(topic);
    console.log(`[Clarify] Generated ${questions.length} questions`);

    return new Response(JSON.stringify({ questions }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("[Clarify] Error:", err);
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : "Failed to generate questions",
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      },
    );
  }
}
