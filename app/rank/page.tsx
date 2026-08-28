"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useHasHydrated, useStore } from "@/lib/store";
import { rankConnections } from "@/lib/rank";
import type { Connection } from "@/lib/types";

function scoreColor(score: number) {
  if (score >= 80) return "text-[#16a34a]";
  if (score >= 60) return "text-[#ea580c]";
  return "text-[#6b6b6b]";
}

function ConnectionCard({ c }: { c: Connection }) {
  const isConnector = c.type === "connector";
  return (
    <Link
      href={`/activate/${c.id}`}
      className="card flex items-center gap-4 hover:border-[#ea580c] transition-colors"
    >
      <div className="w-10 h-10 rounded-full bg-[#f5f5f0] flex items-center justify-center text-lg shrink-0">
        {isConnector ? "🔗" : "🏠"}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold truncate">
            {c.firstName} {c.lastName}
          </span>
          <span className="text-xs text-[#6b6b6b]">
            {c.degree === 1 ? "1st" : "2nd"}
          </span>
        </div>
        <div className="text-sm text-[#6b6b6b] truncate">
          {c.position}
          {c.company ? ` · ${c.company}` : ""}
        </div>
        <div className="text-xs text-[#6b6b6b] mt-1">
          {isConnector
            ? `${c.sfConnectionCount ?? 0} SF connections`
            : `${c.neighborhood ?? "—"} · ${c.city ?? "—"}`}
        </div>
      </div>
      <div className="text-right shrink-0">
        <div className={`text-lg font-bold ${scoreColor(c.relevanceScore)}`}>
          {c.relevanceScore}
        </div>
        <div className="text-[10px] text-[#6b6b6b] uppercase tracking-wide">
          fit
        </div>
        <div className="mt-1 text-xs font-medium text-[#ea580c]">
          {isConnector ? "Ask network →" : "Draft →"}
        </div>
      </div>
    </Link>
  );
}

export default function RankPage() {
  const router = useRouter();
  const profile = useStore((s) => s.profile);
  const connections = useStore((s) => s.connections);
  const hydrated = useHasHydrated();

  useEffect(() => {
    if (!hydrated) return;
    if (!profile) router.replace("/");
    else if (connections.length === 0) router.replace("/connect");
  }, [hydrated, profile, connections.length, router]);

  const ranked = useMemo(() => {
    if (!profile) return [];
    return rankConnections(connections, profile);
  }, [profile, connections]);

  if (!hydrated || !profile || connections.length === 0) return null;

  const direct = ranked.filter((c) => c.type === "direct");
  const connectors = ranked.filter((c) => c.type === "connector");

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tight mb-1">
        Your best paths to {profile.destinationCity}.
      </h1>
      <p className="text-[#6b6b6b] mb-8">
        Ranked by proximity, degree, neighborhood, and recency. Click anyone to
        draft outreach.
      </p>

      <section className="mb-8">
        <h2 className="text-xs font-semibold text-[#6b6b6b] uppercase tracking-wide mb-3">
          Direct connections in {profile.destinationCity}
        </h2>
        <div className="space-y-3">
          {direct.map((c) => (
            <ConnectionCard key={c.id} c={c} />
          ))}
          {direct.length === 0 && (
            <p className="text-sm text-[#6b6b6b]">No direct SF connections yet.</p>
          )}
        </div>
      </section>

      <section>
        <h2 className="text-xs font-semibold text-[#6b6b6b] uppercase tracking-wide mb-3">
          Connectors — bridge to SF
        </h2>
        <div className="space-y-3">
          {connectors.map((c) => (
            <ConnectionCard key={c.id} c={c} />
          ))}
          {connectors.length === 0 && (
            <p className="text-sm text-[#6b6b6b]">
              No connectors identified yet.
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
