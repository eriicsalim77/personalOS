import { NextRequest, NextResponse } from "next/server";
import { anthropic, ERIC_CONTEXT } from "@/lib/claude";

export async function POST(req: NextRequest) {
  try {
    const { contactName, company, role, daysSinceOutreach, previousMessage, contactType } = await req.json();

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 500,
      system: ERIC_CONTEXT,
      messages: [
        {
          role: "user",
          content: `Write a follow-up message for Eric.

Contact: ${contactName} at ${company}
Contact type: ${contactType}
Role: ${role}
Days since last message: ${daysSinceOutreach}
Previous message sent:
"${previousMessage}"

Rules:
- Keep it to 2-3 sentences max
- Acknowledge the bump naturally, don't apologize for following up
- Restate Eric's interest briefly
- Soft close, leave door open

Return ONLY valid JSON:
{
  "message": "<the follow-up message>",
  "tone": "<brief note on why this tone was chosen>"
}`,
        },
      ],
    });

    const text = message.content[0].type === "text" ? message.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in AI response");

    return NextResponse.json(JSON.parse(jsonMatch[0]));
  } catch (err) {
    console.error("AI followup error:", err);
    return NextResponse.json({ error: "Failed to generate follow-up" }, { status: 500 });
  }
}
