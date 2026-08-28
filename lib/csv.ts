import type { Connection } from "./types";

// Minimal CSV parser sized for a LinkedIn connections export.
// Handles quoted fields with embedded commas.
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (field.length > 0 || row.length > 0) {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
      }
      if (ch === "\r" && text[i + 1] === "\n") i++;
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

function findHeaderIndex(rows: string[][]): number {
  for (let i = 0; i < Math.min(rows.length, 6); i++) {
    const joined = rows[i].join(",").toLowerCase();
    if (joined.includes("first name") && joined.includes("last name")) return i;
  }
  return 0;
}

export function parseLinkedInCsv(text: string): Connection[] {
  const rows = parseCsv(text).filter((r) => r.some((c) => c.trim().length > 0));
  if (rows.length === 0) return [];
  const headerIdx = findHeaderIndex(rows);
  const header = rows[headerIdx].map((h) => h.trim().toLowerCase());

  const col = (name: string) => header.indexOf(name);
  const iFirst = col("first name");
  const iLast = col("last name");
  const iEmail = col("email address");
  const iCompany = col("company");
  const iPosition = col("position");
  const iConnected = col("connected on");

  const out: Connection[] = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const r = rows[i];
    const firstName = (r[iFirst] ?? "").trim();
    const lastName = (r[iLast] ?? "").trim();
    if (!firstName && !lastName) continue;
    out.push({
      id: `csv-${i}`,
      firstName,
      lastName,
      email: iEmail >= 0 ? (r[iEmail] ?? "").trim() || undefined : undefined,
      company: iCompany >= 0 ? (r[iCompany] ?? "").trim() || undefined : undefined,
      position:
        iPosition >= 0 ? (r[iPosition] ?? "").trim() || undefined : undefined,
      connectedOn:
        iConnected >= 0 ? (r[iConnected] ?? "").trim() || undefined : undefined,
      degree: 1,
      type: "direct",
      relevanceScore: 0,
    });
  }
  return out;
}
