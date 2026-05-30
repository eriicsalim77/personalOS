import { NextRequest, NextResponse } from "next/server";
import { anthropic, ERIC_CONTEXT } from "@/lib/claude";

export async function POST(req: NextRequest) {
  try {
    const { company, role, archetype, jobDescription } = await req.json();

    const msg = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1500,
      system: ERIC_CONTEXT,
      messages: [{
        role: "user",
        content: `Write a short cover letter and cold outreach email for Eric.

Company: ${company}
Role: ${role}
Archetype: ${archetype}
Job Description:
${jobDescription}

Rules:
- Cover letter: 3 short paragraphs, specific to this role, no fluff, end with a direct CTA
- Outreach email: 4-5 sentences max, sounds human, references the specific role, ends with a soft ask
- Both should match the ${archetype} positioning

Return ONLY valid JSON:
{
  "coverLetter": "<full cover letter text>",
  "emailSubject": "<concise email subject line>",
  "emailBody": "<outreach email body>"
}`,
      }],
    });

    const text = msg.content[0].type === "text" ? msg.content[0].text : "";
    const match = text.match(/\{[\s\S]*\}/);
    if (!match) throw new Error("No JSON in response");

    return NextResponse.json(JSON.parse(match[0]));
  } catch (err) {
    console.error("Cover letter error:", err);
    return NextResponse.json({ error: "Failed to generate cover letter" }, { status: 500 });
  }
}
