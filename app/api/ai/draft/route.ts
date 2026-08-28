import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { outreachDraftPrompt } from "@/lib/prompts";
import type { Connection, UserProfile } from "@/lib/types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

function fallbackDraft(profile: UserProfile, connection: Connection): string {
  const first = profile.name.split(" ")[0] || "";
  const isConnector = connection.type === "connector";
  if (isConnector) {
    return `Hey ${connection.firstName},

I’m moving to ${profile.destinationCity} around ${profile.moveInDate} and starting a role near ${profile.workLocation}. I know you’re plugged into the ${profile.destinationCity} network — any chance you know someone who’d be a good person to talk to about finding a place (budget $${profile.budgetMin}–$${profile.budgetMax})?

Even a name or two would help a lot. Happy to return the favor.

Thanks,
${first}`;
  }
  return `Hey ${connection.firstName},

I’m moving to ${profile.destinationCity} around ${profile.moveInDate} for a role near ${profile.workLocation} and looking for a place ($${profile.budgetMin}–$${profile.budgetMax}/mo). Since you’re in ${connection.neighborhood ?? profile.destinationCity}, I figured I’d ask — do you know of anything open, or anyone looking for a roommate?

Would love to hear how you’re liking it there too.

Thanks,
${first}`;
}

export async function POST(req: Request) {
  const { profile, connection } = (await req.json()) as {
    profile: UserProfile;
    connection: Connection;
  };
  if (!profile || !connection) {
    return NextResponse.json({ error: "missing profile/connection" }, { status: 400 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ draft: fallbackDraft(profile, connection), source: "fallback" });
  }

  try {
    const { system, user } = outreachDraftPrompt(profile, connection);
    const resp = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 400,
      system,
      messages: [{ role: "user", content: user }],
    });
    const text = resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n")
      .trim();
    return NextResponse.json({ draft: text || fallbackDraft(profile, connection), source: text ? "llm" : "fallback" });
  } catch (e) {
    console.error("draft error", e);
    return NextResponse.json({ draft: fallbackDraft(profile, connection), source: "fallback" });
  }
}
