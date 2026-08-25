export interface ExaResult {
  title: string;
  url: string;
  publishedDate?: string;
  author?: string;
  text?: string;
  highlights?: string[];
}

export interface ExaSearchResponse {
  results: ExaResult[];
  autopromptString?: string;
}

const EXA_URL = "https://api.exa.ai/search";

export function exaConfigured(): boolean {
  return Boolean(process.env.EXA_API_KEY);
}

/**
 * Thin Exa /search wrapper. Returns [] if EXA_API_KEY is missing so callers can
 * fall back to Claude-only mode.
 */
export async function exaSearch(
  query: string,
  opts: {
    numResults?: number;
    includeDomains?: string[];
    startPublishedDate?: string;
    type?: "auto" | "keyword" | "neural";
  } = {}
): Promise<ExaResult[]> {
  const key = process.env.EXA_API_KEY;
  if (!key) return [];

  const body = {
    query,
    numResults: opts.numResults ?? 10,
    type: opts.type ?? "auto",
    contents: {
      text: { maxCharacters: 600 },
      highlights: { numSentences: 2, highlightsPerUrl: 2 },
    },
    ...(opts.includeDomains && { includeDomains: opts.includeDomains }),
    ...(opts.startPublishedDate && { startPublishedDate: opts.startPublishedDate }),
  };

  const res = await fetch(EXA_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": key,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    console.error("Exa search failed:", res.status, await res.text().catch(() => ""));
    return [];
  }

  const data = (await res.json()) as ExaSearchResponse;
  return data.results ?? [];
}
