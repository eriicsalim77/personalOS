// Hardcoded neighborhood -> commute / transit facts for the SF demo.
// This is deliberately mocked — the ranking/evaluation heuristics
// consult it in place of a live maps call.
export type NeighborhoodFacts = {
  commuteToSoMaMin: number;
  hasTransit: boolean;
  medianRentStudio: number;
};

export const SF_NEIGHBORHOODS: Record<string, NeighborhoodFacts> = {
  SoMa: { commuteToSoMaMin: 5, hasTransit: true, medianRentStudio: 2400 },
  Mission: { commuteToSoMaMin: 15, hasTransit: true, medianRentStudio: 2200 },
  "Hayes Valley": { commuteToSoMaMin: 12, hasTransit: true, medianRentStudio: 2500 },
  Dogpatch: { commuteToSoMaMin: 10, hasTransit: true, medianRentStudio: 2300 },
  "Noe Valley": { commuteToSoMaMin: 22, hasTransit: true, medianRentStudio: 2600 },
  "Nob Hill": { commuteToSoMaMin: 18, hasTransit: true, medianRentStudio: 2100 },
  "Potrero Hill": { commuteToSoMaMin: 14, hasTransit: false, medianRentStudio: 2400 },
  "Bernal Heights": { commuteToSoMaMin: 20, hasTransit: true, medianRentStudio: 2000 },
  Marina: { commuteToSoMaMin: 25, hasTransit: false, medianRentStudio: 2900 },
  Sunset: { commuteToSoMaMin: 40, hasTransit: true, medianRentStudio: 1900 },
  Richmond: { commuteToSoMaMin: 35, hasTransit: true, medianRentStudio: 1950 },
  NoPa: { commuteToSoMaMin: 20, hasTransit: true, medianRentStudio: 2300 },
  FiDi: { commuteToSoMaMin: 8, hasTransit: true, medianRentStudio: 2700 },
};

export function neighborhoodFacts(name: string): NeighborhoodFacts | null {
  return SF_NEIGHBORHOODS[name] ?? null;
}
