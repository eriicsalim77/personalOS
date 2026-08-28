import { neighborhoodFacts } from "./commute";
import type { Opportunity, UserProfile } from "./types";

export type FitCheck = { label: string; pass: boolean };

export function evaluateOpportunity(
  opp: Opportunity,
  profile: UserProfile
): { score: number; checks: FitCheck[] } {
  const checks: FitCheck[] = [];
  let earned = 0;
  let possible = 0;

  const budgetPass =
    opp.priceMonthly > 0 &&
    opp.priceMonthly >= profile.budgetMin &&
    opp.priceMonthly <= profile.budgetMax;
  possible += 30;
  if (budgetPass) earned += 30;
  checks.push({
    label:
      opp.priceMonthly > 0
        ? `Rent $${opp.priceMonthly} within $${profile.budgetMin}-$${profile.budgetMax}`
        : "Rent within budget",
    pass: budgetPass,
  });

  const facts = neighborhoodFacts(opp.neighborhood);
  const commuteMin = facts?.commuteToSoMaMin ?? null;
  const commutePass = commuteMin !== null && commuteMin <= 25;
  possible += 25;
  if (commutePass) earned += 25;
  checks.push({
    label:
      commuteMin !== null
        ? `~${commuteMin} min to ${profile.workLocation}`
        : `Commute to ${profile.workLocation}`,
    pass: commutePass,
  });

  const transitPass = facts?.hasTransit === true;
  possible += 20;
  if (transitPass) earned += 20;
  checks.push({
    label: "Near transit (BART / Muni)",
    pass: transitPass,
  });

  const prefsText = (profile.preferences || "").toLowerCase();
  const prefsPass =
    prefsText.length === 0 ||
    opp.description
      .toLowerCase()
      .split(/\W+/)
      .some((w) => w.length > 3 && prefsText.includes(w));
  possible += 15;
  if (prefsPass) earned += 15;
  checks.push({
    label: prefsText ? "Matches your preferences" : "No preferences set",
    pass: prefsPass,
  });

  const marketPass =
    facts !== null &&
    opp.priceMonthly > 0 &&
    opp.priceMonthly <= facts.medianRentStudio;
  possible += 10;
  if (marketPass) earned += 10;
  checks.push({
    label: facts
      ? `At or below neighborhood median (~$${facts.medianRentStudio})`
      : "Below-market rent",
    pass: marketPass,
  });

  const score = possible === 0 ? 0 : Math.round((earned / possible) * 100);
  return { score, checks };
}
