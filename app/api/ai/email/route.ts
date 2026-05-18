import { NextRequest, NextResponse } from "next/server";
import { anthropic, ERIC_CONTEXT } from "@/lib/claude";

export async function POST(req: NextRequest) {
  try {
    const { contactName, contactTitle, contactType, company, role, archetype, applied } = await req.json();

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 800,
      system: ERIC_CONTEXT,
      messages: [
        {
          role: "user",
          content: `Draft a LinkedIn outreach message for Eric.

Contact: ${contactName} (${contactTitle} at ${company})
Contact type: ${contactType}
Role Eric is targeting: ${role} at ${company}
Eric's archetype for this role: ${archetype}
Has Eric already applied? ${applied ? "Yes" : "No"}

Rules:
- Match the tone and goal for ${contactType} (see Eric's system)
- If applied, reference that
- Keep it under 5 sentences — no fluff
- Sound like a real person, not corporate
- End with a soft CTA, not a hard ask

Return ONLY valid JSON:
{
  "subject": "<LinkedIn connection note or message subject>",
  "message": "<the full message text>",
  "followUpMessage": "<shorter follow-up message to send if no reply in 4 days>"
}`,
        },
      ],
    });

    const text = message.content[0].type === "text" ? message.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in AI response");

    return NextResponse.json(JSON.parse(jsonMatch[0]));
  } catch (err) {
    console.error("AI email error:", err);
    return NextResponse.json({ error: "Failed to draft message" }, { status: 500 });
  }
}
