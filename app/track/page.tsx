"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useHasHydrated, useStore } from "@/lib/store";
import type { OutreachStatus } from "@/lib/types";

const STATUS_STYLES: Record<OutreachStatus, string> = {
  draft: "bg-[#f5f5f0] text-[#6b6b6b]",
  sent: "bg-[#fff7ed] text-[#c2410c]",
  opened: "bg-[#eff6ff] text-[#1d4ed8]",
  replied: "bg-[#f0fdf4] text-[#166534]",
};

export default function TrackPage() {
  const router = useRouter();
  const profile = useStore((s) => s.profile);
  const connections = useStore((s) => s.connections);
  const outreach = useStore((s) => s.outreach);
  const opportunities = useStore((s) => s.opportunities);
  const addOpportunity = useStore((s) => s.addOpportunity);
  const updateOutreachStatus = useStore((s) => s.updateOutreachStatus);

  const [parsingId, setParsingId] = useState<string | null>(null);
  const hydrated = useHasHydrated();

  useEffect(() => {
    if (hydrated && !profile) router.replace("/");
  }, [hydrated, profile, router]);

  const rows = useMemo(() => {
    return outreach
      .map((o) => {
        const c = connections.find((cn) => cn.id === o.connectionId);
        const opp = opportunities.find(
          (op) => op.id === o.opportunityId || op.connectionId === o.connectionId
        );
        return { o, c, opp };
      })
      .filter((r) => r.c)
      .sort((a, b) => {
        const rank: Record<OutreachStatus, number> = {
          replied: 0,
          opened: 1,
          sent: 2,
          draft: 3,
        };
        return rank[a.o.status] - rank[b.o.status];
      });
  }, [outreach, connections, opportunities]);

  const buildOpportunity = async (connectionId: string, reply: string) => {
    setParsingId(connectionId);
    try {
      const resp = await fetch("/api/ai/parse-reply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reply }),
      });
      const data = (await resp.json()) as {
        priceMonthly: number;
        neighborhood: string;
        description: string;
      };
      const id = `opp-${connectionId}-${Date.now()}`;
      addOpportunity({
        id,
        connectionId,
        priceMonthly: data.priceMonthly || 0,
        neighborhood: data.neighborhood || "",
        description: data.description || reply.slice(0, 120),
        fitScore: 0,
        fitBreakdown: [],
      });
      updateOutreachStatus(connectionId, "replied", { opportunityId: id });
      router.push(`/evaluate/${id}`);
    } finally {
      setParsingId(null);
    }
  };

  if (!hydrated || !profile) return null;

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold tracking-tight mb-1">
        Housing leads.
      </h1>
      <p className="text-[#6b6b6b] mb-8">
        Everyone you’ve reached out to. Replies get turned into opportunities.
      </p>

      {rows.length === 0 && (
        <div className="card text-center text-sm text-[#6b6b6b]">
          Nothing yet. Head back to{" "}
          <Link href="/rank" className="text-[#ea580c] hover:underline">
            your network
          </Link>{" "}
          and send your first message.
        </div>
      )}

      <div className="space-y-3">
        {rows.map(({ o, c, opp }) => {
          if (!c) return null;
          return (
            <div key={c.id} className="card">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#f5f5f0] flex items-center justify-center text-lg shrink-0">
                  {c.type === "connector" ? "🔗" : "🏠"}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold">
                    {c.firstName} {c.lastName}
                  </div>
                  <div className="text-xs text-[#6b6b6b]">
                    {c.company ?? ""} · {c.neighborhood ?? c.city ?? ""}
                  </div>
                </div>
                <span
                  className={`badge ${STATUS_STYLES[o.status]}`}
                >
                  {o.status}
                </span>
                <Link
                  href={`/activate/${c.id}`}
                  className="text-xs text-[#6b6b6b] hover:text-[#1a1a1a]"
                >
                  Edit
                </Link>
              </div>

              {o.status === "replied" && o.reply && (
                <div className="mt-3 pt-3 border-t border-[#e5e5e0]">
                  <div className="text-xs font-semibold text-[#6b6b6b] uppercase tracking-wide mb-1">
                    Reply
                  </div>
                  <p className="text-sm text-[#1a1a1a] whitespace-pre-wrap">
                    {o.reply}
                  </p>

                  {opp ? (
                    <div className="mt-3 flex items-center justify-between">
                      <div className="text-xs text-[#6b6b6b]">
                        Lead: ${opp.priceMonthly}/mo in{" "}
                        {opp.neighborhood || "—"}
                      </div>
                      <Link
                        href={`/evaluate/${opp.id}`}
                        className="btn-primary"
                      >
                        Evaluate →
                      </Link>
                    </div>
                  ) : (
                    <button
                      className="btn-primary mt-3"
                      onClick={() => buildOpportunity(c.id, o.reply!)}
                      disabled={parsingId === c.id}
                    >
                      {parsingId === c.id ? "Parsing…" : "Turn into opportunity"}
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
