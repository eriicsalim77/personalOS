import { NextRequest, NextResponse } from "next/server";
import { anthropic, ERIC_CONTEXT } from "@/lib/claude";
import { AIScoreResult } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const { jobDescription, company, role } = await req.json();

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      system: ERIC_CONTEXT,
      messages: [
        {
          role: "user",
          content: `Score this job opportunity for Eric on all 5 criteria (each /2, total /10).

Company: ${company}
Role: ${role}
Job Description:
${jobDescription}

Return ONLY valid JSON in this exact shape:
{
  "total": <number>,
  "breakdown": {
    "roleAlignment": { "score": <0-2>, "reason": "<one sentence>" },
    "companyValue": { "score": <0-2>, "reason": "<one sentence>" },
    "salary": { "score": <0-2>, "reason": "<one sentence>" },
    "visaTiming": { "score": <0-2>, "reason": "<one sentence>" },
    "warmContact": { "score": <0-2>, "reason": "<one sentence>" }
  },
  "recommendedArchetype": "<one of: Growth / Paid Media | Analytics / Strategy | GTM / Partnerships | Product / AI Operator>",
  "roleTesis": ["<bullet 1>", "<bullet 2>", "<bullet 3>"],
  "decision": "<Go hard | Apply quickly | Skip>",
  "decisionReason": "<one sentence>"
}`,
        },
      ],
    });

    const text = message.content[0].type === "text" ? message.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in AI response");

    const result: AIScoreResult = JSON.parse(jsonMatch[0]);
    return NextResponse.json(result);
  } catch (err) {
    console.error("AI score error:", err);
    return NextResponse.json({ error: "Failed to score role" }, { status: 500 });
  }
}
