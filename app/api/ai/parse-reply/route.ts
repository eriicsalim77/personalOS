import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { parseReplyPrompt } from "@/lib/prompts";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

type Parsed = {
  priceMonthly: number;
  neighborhood: string;
  description: string;
};

function safeJson(text: string): Parsed | null {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = (fence ? fence[1] : text).trim();
  try {
    const obj = JSON.parse(raw);
    return {
      priceMonthly: Number(obj.priceMonthly) || 0,
      neighborhood: String(obj.neighborhood || ""),
      description: String(obj.description || ""),
    };
  } catch {
    return null;
  }
}

function fallbackParse(reply: string): Parsed {
  const priceMatch = reply.match(/\$?\s?(\d{3,5})/);
  const price = priceMatch ? Number(priceMatch[1]) : 0;
  // Extremely rough neighborhood grab
  const neighborhoods = [
    "Mission",
    "SoMa",
    "Hayes Valley",
    "Dogpatch",
    "Noe Valley",
    "Nob Hill",
    "Potrero Hill",
    "Bernal Heights",
    "Marina",
    "Sunset",
    "Richmond",
    "NoPa",
    "FiDi",
  ];
  const found = neighborhoods.find((n) =>
    reply.toLowerCase().includes(n.toLowerCase())
  );
  return {
    priceMonthly: price,
    neighborhood: found ?? "",
    description: reply.split("\n").find((l) => l.trim().length > 0)?.trim() ?? "",
  };
}

export async function POST(req: Request) {
  const { reply } = (await req.json()) as { reply: string };
  if (!reply) {
    return NextResponse.json({ error: "missing reply" }, { status: 400 });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ ...fallbackParse(reply), source: "fallback" });
  }

  try {
    const { system, user } = parseReplyPrompt(reply);
    const resp = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 300,
      system,
      messages: [{ role: "user", content: user }],
    });
    const text = resp.content
      .filter((b): b is Anthropic.TextBlock => b.type === "text")
      .map((b) => b.text)
      .join("\n");
    const parsed = safeJson(text) ?? fallbackParse(reply);
    return NextResponse.json({ ...parsed, source: "llm" });
  } catch (e) {
    console.error("parse reply error", e);
    return NextResponse.json({ ...fallbackParse(reply), source: "fallback" });
  }
}
