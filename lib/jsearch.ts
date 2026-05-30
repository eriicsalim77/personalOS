import { ScrapedJob } from "./types";

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;

const SEARCH_QUERIES = [
  "marketing analytics analyst New York",
  "growth analyst entry level New York",
  "paid media analyst performance marketing New York",
  "digital marketing data analyst associate New York",
  "marketing operations analyst remote",
];

export async function scrapeJobs(limit = 50): Promise<ScrapedJob[]> {
  if (!RAPIDAPI_KEY) return [];

  const seen = new Set<string>();
  const results: ScrapedJob[] = [];

  for (const query of SEARCH_QUERIES) {
    if (results.length >= limit) break;

    try {
      const url = new URL("https://jsearch.p.rapidapi.com/search");
      url.searchParams.set("query", query);
      url.searchParams.set("page", "1");
      url.searchParams.set("num_pages", "2");
      url.searchParams.set("date_posted", "month");
      url.searchParams.set("employment_types", "FULLTIME");

      const res = await fetch(url.toString(), {
        headers: {
          "X-RapidAPI-Key": RAPIDAPI_KEY,
          "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
        },
        cache: "no-store",
      });

      if (!res.ok) continue;

      const data = await res.json();
      for (const job of data.data ?? []) {
        const key = `${job.employer_name ?? ""}::${job.job_title ?? ""}`.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);

        results.push({
          externalId: job.job_id ?? key,
          title: job.job_title ?? "",
          company: job.employer_name ?? "",
          location: [job.job_city, job.job_state].filter(Boolean).join(", ") || job.job_country || "Remote",
          description: (job.job_description ?? "").slice(0, 3000),
          applyUrl: job.job_apply_link ?? job.job_google_link ?? "",
          datePosted: job.job_posted_at_datetime_utc ?? "",
          salary: formatSalary(job.job_min_salary, job.job_max_salary, job.job_salary_period),
          source: job.job_publisher ?? "LinkedIn",
          employerLogo: job.employer_logo ?? "",
        });
      }
    } catch (err) {
      console.error(`JSearch error for "${query}":`, err);
    }
  }

  return results.slice(0, limit);
}

function formatSalary(min?: number, max?: number, period?: string): string {
  if (!min && !max) return "";
  const fmt = (n: number) => `$${Math.round(n / 1000)}k`;
  const suffix = period === "YEAR" ? "/yr" : period === "HOUR" ? "/hr" : "";
  if (min && max) return `${fmt(min)}–${fmt(max)}${suffix}`;
  if (min) return `${fmt(min)}+${suffix}`;
  return "";
}
