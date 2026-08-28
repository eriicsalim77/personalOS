import type { Connection, UserProfile } from "./types";

export function outreachDraftPrompt(
  profile: UserProfile,
  connection: Connection
): { system: string; user: string } {
  const system = `You draft short, warm, one-to-one outreach messages for someone moving to a new city and looking for housing leads through their existing network.

Rules:
- Keep it to 3-5 short sentences.
- Sound like a real person, not a template. No "I hope this finds you well".
- Reference the recipient's connection to the city if relevant.
- Ask ONE small thing: a lead, an intro, or a quick chat — not all three.
- Do not invent facts about the sender or recipient beyond what is given.
- End with a friendly sign-off using the sender's first name only.
- Return the message body only, no subject line and no preamble.`;

  const senderFirst = profile.name.split(" ")[0] || "";
  const recipientRole =
    connection.type === "connector"
      ? `a connector who knows ${connection.sfConnectionCount ?? "many"} people in ${profile.destinationCity}`
      : `${connection.firstName} lives in ${connection.city}${
          connection.neighborhood ? ` (${connection.neighborhood})` : ""
        }`;

  const user = `Sender: ${profile.name} (moving to ${profile.destinationCity})
Sender's work location: ${profile.workLocation}
Budget: $${profile.budgetMin.toLocaleString()}–$${profile.budgetMax.toLocaleString()} / month
Move-in date: ${profile.moveInDate}
Preferences: ${profile.preferences || "no strong preferences"}

Recipient: ${connection.firstName} ${connection.lastName}${
    connection.position ? `, ${connection.position}` : ""
  }${connection.company ? ` at ${connection.company}` : ""}
Recipient context: ${recipientRole}

Write the message from ${senderFirst}'s point of view. Do NOT include a subject line.`;

  return { system, user };
}

export const parseReplyPrompt = (replyText: string) => ({
  system: `You extract housing lead details from a casual email reply. Return STRICT JSON, no prose, no markdown fences. Schema:
{
  "priceMonthly": number,      // monthly rent in USD; if a range, use the midpoint; if unknown, 0
  "neighborhood": string,      // best-guess SF neighborhood; empty string if not mentioned
  "description": string        // one-sentence summary of the lead in the writer's words
}
If the reply contains no housing lead, return {"priceMonthly": 0, "neighborhood": "", "description": ""}.`,
  user: `Reply text:
"""
${replyText}
"""`,
});
