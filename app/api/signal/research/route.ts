import { NextRequest, NextResponse } from "next/server";
import { anthropic, ERIC_CONTEXT } from "@/lib/claude";
import { SignalSearchResult } from "@/lib/types";
import { exaSearch, exaConfigured, ExaResult } from "@/lib/exa";

export const maxDuration = 60;

export async function POST(req: NextRequest) {
  try {
    const { icpPrompt, seedAccounts, count } = await req.json();

    if (!icpPrompt || typeof icpPrompt !== "string") {
      return NextResponse.json({ error: "icpPrompt required" }, { status: 400 });
    }

    const targetCount = Math.min(Math.max(Number(count) || 15, 3), 30);
    const seedList = (seedAccounts as string | undefined)?.trim();

    // Optional Exa grounding — collect real source URLs + snippets when configured.
    let exaResults: ExaResult[] = [];
    if (exaConfigured()) {
      const query = seedList
        ? `${icpPrompt}. Consider these companies and their recent news: ${seedList.split("\n").filter(Boolean).join(", ")}`
        : icpPrompt;
      exaResults = await exaSearch(query, {
        numResults: Math.min(targetCount + 5, 20),
        startPublishedDate: new Date(Date.now() - 180 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }

    const groundingBlock = exaResults.length
      ? `\nUse ONLY these real, dated web sources when writing buyingSignals and sourceUrls. Each source below has a URL and snippet — quote or paraphrase the snippet, cite the URL. If a company you want to include has no matching source here, either drop it or lower its confidence to "Low".\n\n${exaResults
          .map(
            (r, i) =>
              `[${i + 1}] ${r.title}\nURL: ${r.url}${r.publishedDate ? `\nPublished: ${r.publishedDate}` : ""}\n${r.text?.slice(0, 500) ?? r.highlights?.join(" ") ?? ""}`
          )
          .join("\n\n")}\n`
      : "";

    const message = await anthropic.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 8000,
      system: `${ERIC_CONTEXT}

You are Eric's Signal Search analyst. Given an ICP prompt (and optional seed accounts), return a ranked, enriched account list with sourced research briefs and personalized outreach angles.

Ground rules:
- Only use verifiable, well-known facts about companies. If unsure, mark it in "needsVerification" rather than fabricate.
- "sourceUrls" must be real. When web sources are provided below, cite those URLs directly. When they aren't, prefer canonical roots (company.com/careers, company.com/blog) over specific article paths you're not certain exist.
- "buyingSignals" must be specific, dated where possible, and tied to a source. Examples: "Raised $50M Series B in Q3 2024", "Hiring 12 SDRs on LinkedIn", "Launched AI product line in Oct 2025".
- "reasonNowHook" = one sentence: why this account is worth outreach THIS week.
- "firstTouchDraft" = a 3-4 sentence cold outreach opener written in Eric's voice — observational, specific, no fluff, ends with a soft CTA.
- "fitScore" = 0-100 based on ICP match. Tier: 80+ High, 60-79 Medium, <60 Low.
- "confidence" reflects how sure you are about the account details (not the fit).`,
      messages: [
        {
          role: "user",
          content: `ICP prompt:
${icpPrompt}

${seedList ? `Seed accounts to include and enrich (one per line, may be names or domains):\n${seedList}\n` : "No seed accounts provided — generate the list from your knowledge of companies matching the ICP."}
${groundingBlock}
Return ${targetCount} accounts ranked by fitScore descending.

Return ONLY valid JSON in this exact shape (no prose, no code fences):
{
  "icpSummary": "<one paragraph restating the ICP in your own words>",
  "accounts": [
    {
      "company": "<name>",
      "domain": "<company.com>",
      "industry": "<industry>",
      "hqLocation": "<city, country>",
      "employees": "<size band e.g. 50-200>",
      "fitScore": <0-100>,
      "fitTier": "High|Medium|Low",
      "fitReason": "<one sentence>",
      "buyingSignals": ["<signal 1>", "<signal 2>"],
      "sourceUrls": ["<url1>", "<url2>"],
      "persona": {
        "title": "<target buyer title>",
        "seniority": "<IC|Manager|Director|VP|C-Level>",
        "whyThem": "<one sentence>"
      },
      "reasonNowHook": "<one sentence>",
      "firstTouchDraft": "<3-4 sentence cold opener in Eric's voice>",
      "confidence": "High|Medium|Low",
      "needsVerification": ["<claim to double-check 1>"]
    }
  ]
}`,
        },
      ],
    });

    const text = message.content[0].type === "text" ? message.content[0].text : "";
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON in AI response");

    const parsed = JSON.parse(jsonMatch[0]) as SignalSearchResult;
    const result: SignalSearchResult = {
      ...parsed,
      sourceMode: exaResults.length ? "exa" : "claude-only",
      groundedSourceCount: exaResults.length,
    };
    return NextResponse.json(result);
  } catch (err) {
    console.error("Signal research error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate account research" },
      { status: 500 }
    );
  }
}
