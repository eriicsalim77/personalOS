import type { Connection, UserProfile } from "./types";

// Neighborhoods considered near work locations or otherwise desirable
// for the SF demo. Cheap heuristic: any of these near the work area
// contributes the neighborhood bonus.
const DESIRABLE_NEIGHBORHOODS: Record<string, string[]> = {
  SoMa: ["SoMa", "Mission", "Dogpatch", "Hayes Valley", "Potrero Hill"],
  Mission: ["Mission", "SoMa", "Noe Valley", "Bernal Heights", "Hayes Valley"],
  "Hayes Valley": ["Hayes Valley", "SoMa", "Mission", "NoPa"],
  Downtown: ["FiDi", "SoMa", "Nob Hill", "Russian Hill"],
};

const METRO_CITIES = new Set([
  "san francisco",
  "sf",
  "oakland",
  "berkeley",
  "daly city",
  "south san francisco",
  "san bruno",
  "brisbane",
  "sausalito",
  "alameda",
]);

function inTargetMetro(city?: string): boolean {
  if (!city) return false;
  return METRO_CITIES.has(city.trim().toLowerCase());
}

function neighborhoodBonus(profile: UserProfile, neighborhood?: string): number {
  if (!neighborhood) return 0;
  const desirable =
    DESIRABLE_NEIGHBORHOODS[profile.workLocation] ??
    DESIRABLE_NEIGHBORHOODS["SoMa"];
  return desirable.some((n) => n.toLowerCase() === neighborhood.toLowerCase())
    ? 15
    : 0;
}

function recencyBonus(connectedOn?: string): number {
  if (!connectedOn) return 0;
  const then = new Date(connectedOn).getTime();
  if (Number.isNaN(then)) return 0;
  const days = (Date.now() - then) / (1000 * 60 * 60 * 24);
  if (days < 365) return 5;
  if (days < 365 * 2) return 3;
  return 1;
}

export function scoreConnection(
  connection: Connection,
  profile: UserProfile
): number {
  let score = 0;

  const metro = inTargetMetro(connection.city);
  if (metro) score += 60;

  score += connection.degree === 1 ? 20 : 10;

  if (connection.type === "connector") {
    const sfCount = connection.sfConnectionCount ?? 0;
    score += Math.min(15, sfCount * 3);
  } else {
    score += neighborhoodBonus(profile, connection.neighborhood);
  }

  score += recencyBonus(connection.connectedOn);

  return Math.max(0, Math.min(100, Math.round(score)));
}

export function rankConnections(
  connections: Connection[],
  profile: UserProfile
): Connection[] {
  return connections
    .map((c) => ({ ...c, relevanceScore: scoreConnection(c, profile) }))
    .sort((a, b) => b.relevanceScore - a.relevanceScore);
}
