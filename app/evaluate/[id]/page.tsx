"use client";

import { use, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useHasHydrated, useStore } from "@/lib/store";
import { evaluateOpportunity } from "@/lib/evaluate";

export default function EvaluatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const profile = useStore((s) => s.profile);
  const connections = useStore((s) => s.connections);
  const opportunities = useStore((s) => s.opportunities);

  const [introRequested, setIntroRequested] = useState(false);
  const hydrated = useHasHydrated();

  useEffect(() => {
    if (hydrated && !profile) router.replace("/");
  }, [hydrated, profile, router]);

  const opp = useMemo(
    () => opportunities.find((o) => o.id === id) ?? null,
    [opportunities, id]
  );
  const connection = useMemo(
    () => (opp ? connections.find((c) => c.id === opp.connectionId) : null),
    [opp, connections]
  );

  const result = useMemo(() => {
    if (!opp || !profile) return null;
    return evaluateOpportunity(opp, profile);
  }, [opp, profile]);

  if (!hydrated || !profile) return null;
  if (!opp || !connection || !result) {
    return (
      <div className="max-w-2xl mx-auto">
        <p className="text-sm text-[#6b6b6b] mb-4">Opportunity not found.</p>
        <Link href="/track" className="btn-secondary">
          ← Back to leads
        </Link>
      </div>
    );
  }

  const scoreColor =
    result.score >= 80
      ? "text-[#16a34a]"
      : result.score >= 60
        ? "text-[#ea580c]"
        : "text-[#dc2626]";

  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/track" className="text-sm text-[#6b6b6b] hover:text-[#1a1a1a]">
        ← Back to leads
      </Link>

      <div className="mt-4 mb-6">
        <h1 className="text-3xl font-bold tracking-tight mb-1">
          Lead from {connection.firstName} {connection.lastName}
        </h1>
        <p className="text-sm text-[#6b6b6b]">
          {opp.neighborhood ? `${opp.neighborhood} · ` : ""}
          {opp.priceMonthly > 0 ? `$${opp.priceMonthly}/mo` : "Price unknown"}
        </p>
      </div>

      <div className="card mb-4">
        <div className="flex items-baseline justify-between mb-4">
          <div>
            <div className="text-xs font-semibold text-[#6b6b6b] uppercase tracking-wide">
              Fit score
            </div>
            <div className={`text-5xl font-bold ${scoreColor}`}>
              {result.score}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs text-[#6b6b6b]">Budget</div>
            <div className="text-sm font-medium">
              ${profile.budgetMin}–${profile.budgetMax}
            </div>
            <div className="text-xs text-[#6b6b6b] mt-1">Work</div>
            <div className="text-sm font-medium">{profile.workLocation}</div>
          </div>
        </div>

        <ul className="space-y-2">
          {result.checks.map((c) => (
            <li key={c.label} className="flex items-center gap-2 text-sm">
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold shrink-0 ${
                  c.pass
                    ? "bg-[#dcfce7] text-[#166534]"
                    : "bg-[#fee2e2] text-[#991b1b]"
                }`}
              >
                {c.pass ? "✓" : "✕"}
              </span>
              <span className={c.pass ? "" : "text-[#6b6b6b]"}>{c.label}</span>
            </li>
          ))}
        </ul>
      </div>

      <div className="card">
        <div className="text-xs font-semibold text-[#6b6b6b] uppercase tracking-wide mb-1">
          Description
        </div>
        <p className="text-sm text-[#1a1a1a] whitespace-pre-wrap">
          {opp.description}
        </p>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          className="btn-primary"
          onClick={() => setIntroRequested(true)}
          disabled={introRequested}
        >
          {introRequested ? "Intro requested ✓" : "Request intro"}
        </button>
      </div>
      {introRequested && (
        <p className="text-xs text-[#6b6b6b] text-right mt-2">
          (Stub — would draft & send a follow-up via Arcade.)
        </p>
      )}
    </div>
  );
}
