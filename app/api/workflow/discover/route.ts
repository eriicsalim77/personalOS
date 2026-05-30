import { NextRequest, NextResponse } from "next/server";
import { scrapeJobs } from "@/lib/jsearch";
import { anthropic, ERIC_CONTEXT } from "@/lib/claude";
import { WorkflowJob } from "@/lib/types";

export const maxDuration = 60;

async function scoreJob(job: { company: string; title: string; description: string }): Promise<{
  total: number;
  recommendedArchetype: string;
  decision: "Go hard" | "Apply quickly" | "Skip";
  reason: string;
} | null> {
  try {
    const msg = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 300,
      system: ERIC_CONTEXT,
      messages: [{
        role: "user",
        content: `Score this job for Eric (0-10).
Company: ${job.company}
Role: ${job.title}
Description: ${job.description.slice(0, 600)}

Return ONLY JSON:
{"total":<0-10>,"recommendedArchetype":"<Growth / Paid Media | Analytics / Strategy | GTM / Partnerships | Product / AI Operator>","decision":"<Go hard | Apply quickly | Skip>","reason":"<one sentence>"}`,
      }],
    });

    const text = msg.content[0].type === "text" ? msg.content[0].text : "{}";
    const match = text.match(/\{[\s\S]*?\}/);
    if (!match) return null;
    return JSON.parse(match[0]);
  } catch {
    return null;
  }
}

// Run scoring with a concurrency limit to avoid rate limits
async function scoreBatch(jobs: { company: string; title: string; description: string }[], concurrency = 5) {
  const results: (Awaited<ReturnType<typeof scoreJob>>)[] = [];
  for (let i = 0; i < jobs.length; i += concurrency) {
    const batch = jobs.slice(i, i + concurrency);
    const scored = await Promise.all(batch.map(j => scoreJob(j)));
    results.push(...scored);
  }
  return results;
}

export async function POST(req: NextRequest) {
  try {
    const { limit = 30 } = await req.json().catch(() => ({}));

    const rawJobs = await scrapeJobs(Math.min(limit, 50));

    if (rawJobs.length === 0) {
      return NextResponse.json({
        error: "No jobs found. Make sure RAPIDAPI_KEY is set in your environment.",
        jobs: [],
      });
    }

    const scores = await scoreBatch(rawJobs);

    const jobs: WorkflowJob[] = rawJobs.map((job, i) => ({
      ...job,
      fitScore: scores[i]?.total ?? 0,
      recommendedArchetype: scores[i]?.recommendedArchetype ?? "Analytics / Strategy",
      decision: scores[i]?.decision ?? "Apply quickly",
      scoreReason: scores[i]?.reason ?? "",
    }));

    return NextResponse.json({
      jobs: jobs.sort((a, b) => b.fitScore - a.fitScore),
      total: jobs.length,
    });
  } catch (err) {
    console.error("Discover error:", err);
    return NextResponse.json({ error: "Discovery failed", jobs: [] }, { status: 500 });
  }
}
