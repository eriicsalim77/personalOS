import { NextRequest, NextResponse } from "next/server";
import { anthropic, ERIC_CONTEXT } from "@/lib/claude";

export async function POST(req: NextRequest) {
  try {
    const { jobDescription, company, role, archetype } = await req.json();

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1500,
      system: ERIC_CONTEXT,
      messages: [
        {
          role: "user",
          content: `Generate the exact resume tweaks Eric needs for this role. Archetype: ${archetype}.

Company: ${company}
Role: ${role}
Job Description:
${jobDescription}

Return ONLY valid JSON:
{
  "summary": "<2-3 sentence professional summary tailored to this role and archetype>",
  "topSkills": ["<skill 1>", "<skill 2>", "<skill 3>", "<skill 4>", "<skill 5>"],
  "foxBullets": [
    "<rewritten Fox bullet 1 emphasizing relevant experience>",
    "<rewritten Fox bullet 2>"
  ],
  "leafBullets": [
    "<rewritten Leaf Home bullet 1 emphasizing relevant experience>",
    "<rewritten Leaf Home bullet 2>"
  ],
  "titleKeywords": ["<keyword 1>", "<keyword 2>", "<keyword 3>"],
  "portfolioNote": "<one sentence on whether/how to use GeoLink or OutKick case study for this role, or 'Not needed for this role'>"
}`,
        },
      ],
    });

    const text = message.content[0].type === "text" ? message.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in AI response");

    return NextResponse.json(JSON.parse(jsonMatch[0]));
  } catch (err) {
    console.error("AI resume error:", err);
    return NextResponse.json({ error: "Failed to generate resume tweaks" }, { status: 500 });
  }
}
