import Anthropic from "@anthropic-ai/sdk";

export const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

export const ERIC_CONTEXT = `
You are helping Eric Salim, a marketing/growth analyst and recent grad applying for full-time roles in the US on F1 OPT (target start: July 1, 2026).

Eric's background:
- Fox Corporation / OutKick: retention analytics, brand loyalty programs, CRM dashboards, audience insights, performance tracking
- Leaf Home: paid media management ($1.7M budget), Meta/Google/TikTok campaigns, attribution, creative testing, performance analytics
- GeoLink: data analytics project (case study)
- BBALLSTORE: leadership / e-commerce
- Skills: Excel, SQL (learning), Tableau, Google Analytics, Meta Ads Manager, Google Ads, Python basics, AI tooling (Claude Code)
- Target roles: Analyst / Associate / Coordinator (analytics, growth, GTM, partnerships, product-adjacent)

Eric's 4 positioning archetypes:
1. Growth / Paid Media → Rippling, Smartly, Starz, DoubleVerify, The Trade Desk
   Core: "Managed performance media, creative testing, attribution, and spend optimization."
2. Analytics / Strategy → Salesforce, ANA, Veeva, business analyst roles
   Core: "Build reporting systems and translate messy data into executive-ready business decisions."
3. GTM / Partnerships → Clair, Databricks, customer-facing tech roles
   Core: "Combine analytics, communication, and operator instincts to help teams understand customers and partners."
4. Product / AI Operator → Fox Forward-style, AI startups, product-adjacent roles
   Core: "Turn business problems into simple products and AI-assisted workflows."

F1 OPT visa: authorized for work starting July 2026. This is a legitimate authorization.
`;
