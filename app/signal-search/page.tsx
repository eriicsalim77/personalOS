"use client";

import { useState } from "react";
import { SignalAccount, SignalSearchResult } from "@/lib/types";

const EXAMPLE_PROMPTS = [
  {
    label: "Dev tools SDR",
    prompt:
      "Seed-to-Series-B dev tool companies in the US that recently launched an AI product or shipped an SDK update. Buyer: Head of Growth or Developer Relations. I'm selling a signal-based outbound platform.",
  },
  {
    label: "Customer research",
    prompt:
      "B2B SaaS Series A-C, 100-500 employees, that hired a Head of Product Research or CX in the last 90 days. Buyer: VP Product or Head of Research. I'm selling AI-moderated user interview software.",
  },
  {
    label: "AI search visibility",
    prompt:
      "Mid-market SaaS companies whose product pages rank on Google page 1 but are invisible in ChatGPT/Perplexity answers. Buyer: Head of SEO or Growth Marketing.",
  },
];

const tierBadge: Record<string, string> = {
  High: "bg-green-500/15 text-green-400 border border-green-500/30",
  Medium: "bg-yellow-500/15 text-yellow-400 border border-yellow-500/30",
  Low: "bg-red-500/15 text-red-400 border border-red-500/30",
};

const confBadge: Record<string, string> = {
  High: "bg-[#4f6ef7]/15 text-[#4f6ef7]",
  Medium: "bg-[#6b7280]/20 text-[#9ca3af]",
  Low: "bg-orange-500/15 text-orange-400",
};

export default function SignalSearchPage() {
  const [icpPrompt, setIcpPrompt] = useState("");
  const [seedAccounts, setSeedAccounts] = useState("");
  const [count, setCount] = useState(15);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SignalSearchResult | null>(null);
  const [selected, setSelected] = useState<SignalAccount | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const [saveError, setSaveError] = useState<string | null>(null);

  async function runSearch() {
    if (!icpPrompt.trim()) {
      setError("Enter an ICP prompt first");
      return;
    }
    setError(null);
    setLoading(true);
    setResult(null);
    setSelected(null);
    try {
      const res = await fetch("/api/signal/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ icpPrompt, seedAccounts, count }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Request failed");
      setResult(data as SignalSearchResult);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something broke");
    } finally {
      setLoading(false);
    }
  }

  async function saveToJobs(account: SignalAccount) {
    setSaveError(null);
    setSaving(true);
    try {
      const res = await fetch("/api/signal/save-to-jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ account, icpSummary: result?.icpSummary }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setSavedKeys((prev) => new Set(prev).add(account.company));
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Save failed");
    } finally {
      setSaving(false);
    }
  }

  function exportCsv() {
    if (!result) return;
    const headers = [
      "Company",
      "Domain",
      "Industry",
      "HQ",
      "Employees",
      "Fit Score",
      "Fit Tier",
      "Fit Reason",
      "Buying Signals",
      "Source URLs",
      "Persona Title",
      "Persona Seniority",
      "Reason-Now Hook",
      "First-Touch Draft",
      "Confidence",
      "Needs Verification",
    ];
    const rows = result.accounts.map((a) => [
      a.company,
      a.domain,
      a.industry,
      a.hqLocation,
      a.employees,
      a.fitScore,
      a.fitTier,
      a.fitReason,
      a.buyingSignals.join(" | "),
      a.sourceUrls.join(" | "),
      a.persona.title,
      a.persona.seniority,
      a.reasonNowHook,
      a.firstTouchDraft.replace(/\n/g, " "),
      a.confidence,
      a.needsVerification.join(" | "),
    ]);
    const csv = [headers, ...rows]
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `signal-search-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-[#e8eaf0]">Signal Search</h1>
        <p className="text-sm text-[#6b7280] mt-1">
          Turn a messy ICP prompt into a ranked, sourced account list with reason-now hooks and cold-open drafts.
        </p>
      </header>

      <div className="card space-y-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-sm font-medium text-[#e8eaf0]">ICP prompt</label>
            <div className="flex gap-2">
              {EXAMPLE_PROMPTS.map((ex) => (
                <button
                  key={ex.label}
                  onClick={() => setIcpPrompt(ex.prompt)}
                  className="text-xs text-[#6b7280] hover:text-[#4f6ef7] underline underline-offset-2"
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>
          <textarea
            className="input min-h-[100px] resize-y"
            placeholder="e.g. Seed-to-Series-B dev tool companies that launched an AI product in the last 6 months. Buyer: Head of Growth."
            value={icpPrompt}
            onChange={(e) => setIcpPrompt(e.target.value)}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <label className="text-sm font-medium text-[#e8eaf0] mb-2 block">
              Seed accounts <span className="text-[#6b7280] font-normal">(optional, one per line)</span>
            </label>
            <textarea
              className="input min-h-[80px] resize-y"
              placeholder="exa.ai&#10;clay.com&#10;outset.ai"
              value={seedAccounts}
              onChange={(e) => setSeedAccounts(e.target.value)}
            />
          </div>
          <div>
            <label className="text-sm font-medium text-[#e8eaf0] mb-2 block">Accounts</label>
            <input
              type="number"
              min={3}
              max={30}
              className="input"
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
            />
            <p className="text-xs text-[#6b7280] mt-2">3-30. Larger = slower.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button onClick={runSearch} disabled={loading} className="btn-primary disabled:opacity-50">
            {loading ? "Researching…" : "Run Signal Search"}
          </button>
          {result && (
            <button onClick={exportCsv} className="btn-ghost border border-[#2a2d3a]">
              Export CSV
            </button>
          )}
          {error && <span className="text-sm text-red-400">{error}</span>}
        </div>
      </div>

      {result && (
        <>
          <div className="card">
            <div className="flex items-start justify-between gap-4 mb-2">
              <p className="text-xs uppercase tracking-wider text-[#6b7280]">ICP Summary</p>
              <span
                className={`badge ${
                  result.sourceMode === "exa"
                    ? "bg-green-500/15 text-green-400 border border-green-500/30"
                    : "bg-orange-500/15 text-orange-400 border border-orange-500/30"
                }`}
                title={
                  result.sourceMode === "exa"
                    ? `Grounded on ${result.groundedSourceCount ?? 0} Exa results`
                    : "No EXA_API_KEY — sources from Claude knowledge only; verify before sending"
                }
              >
                {result.sourceMode === "exa"
                  ? `Sources: Exa (${result.groundedSourceCount ?? 0})`
                  : "Sources: Claude only"}
              </span>
            </div>
            <p className="text-sm text-[#e8eaf0]">{result.icpSummary}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 card p-0 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[#0f1117] text-[#6b7280] text-xs uppercase tracking-wider">
                    <tr>
                      <th className="text-left px-4 py-3">Company</th>
                      <th className="text-left px-4 py-3">Fit</th>
                      <th className="text-left px-4 py-3">Persona</th>
                      <th className="text-left px-4 py-3">Reason Now</th>
                      <th className="text-left px-4 py-3">Confidence</th>
                    </tr>
                  </thead>
                  <tbody>
                    {result.accounts.map((a, i) => (
                      <tr
                        key={i}
                        onClick={() => setSelected(a)}
                        className={`border-t border-[#2a2d3a] cursor-pointer hover:bg-[#0f1117] ${
                          selected?.company === a.company ? "bg-[#0f1117]" : ""
                        }`}
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-[#e8eaf0]">{a.company}</div>
                          <div className="text-xs text-[#6b7280]">{a.domain} · {a.employees}</div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#e8eaf0]">{a.fitScore}</span>
                            <span className={`badge ${tierBadge[a.fitTier] ?? ""}`}>{a.fitTier}</span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-[#e8eaf0]">
                          <div>{a.persona.title}</div>
                          <div className="text-xs text-[#6b7280]">{a.persona.seniority}</div>
                        </td>
                        <td className="px-4 py-3 text-[#e8eaf0] max-w-xs">
                          <div className="line-clamp-2">{a.reasonNowHook}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`badge ${confBadge[a.confidence] ?? ""}`}>{a.confidence}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card space-y-4">
              {selected ? (
                <>
                  <div>
                    <h2 className="text-lg font-semibold text-[#e8eaf0]">{selected.company}</h2>
                    <p className="text-xs text-[#6b7280]">
                      {selected.industry} · {selected.hqLocation}
                    </p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#6b7280] mb-1">Fit</p>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xl font-semibold text-[#e8eaf0]">{selected.fitScore}</span>
                      <span className={`badge ${tierBadge[selected.fitTier] ?? ""}`}>{selected.fitTier}</span>
                    </div>
                    <p className="text-sm text-[#e8eaf0]">{selected.fitReason}</p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#6b7280] mb-1">Buying signals</p>
                    <ul className="text-sm text-[#e8eaf0] space-y-1 list-disc list-inside">
                      {selected.buyingSignals.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#6b7280] mb-1">Source URLs</p>
                    <ul className="text-sm space-y-1">
                      {selected.sourceUrls.map((u, i) => (
                        <li key={i}>
                          <a
                            href={u}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-[#4f6ef7] hover:underline break-all"
                          >
                            {u}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#6b7280] mb-1">Recommended persona</p>
                    <p className="text-sm text-[#e8eaf0]">
                      {selected.persona.title} · <span className="text-[#6b7280]">{selected.persona.seniority}</span>
                    </p>
                    <p className="text-xs text-[#6b7280] mt-1">{selected.persona.whyThem}</p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#6b7280] mb-1">Reason-now hook</p>
                    <p className="text-sm text-[#e8eaf0]">{selected.reasonNowHook}</p>
                  </div>

                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#6b7280] mb-1">First-touch draft</p>
                    <div className="bg-[#0f1117] border border-[#2a2d3a] rounded-lg p-3 text-sm text-[#e8eaf0] whitespace-pre-wrap">
                      {selected.firstTouchDraft}
                    </div>
                    <div className="flex items-center gap-3 mt-2">
                      <button
                        onClick={() => navigator.clipboard.writeText(selected.firstTouchDraft)}
                        className="text-xs text-[#4f6ef7] hover:underline"
                      >
                        Copy draft
                      </button>
                      <button
                        onClick={() => saveToJobs(selected)}
                        disabled={saving || savedKeys.has(selected.company)}
                        className="text-xs text-[#4f6ef7] hover:underline disabled:opacity-50 disabled:no-underline"
                      >
                        {savedKeys.has(selected.company)
                          ? "✓ Saved to Jobs"
                          : saving
                          ? "Saving…"
                          : "Save to Jobs"}
                      </button>
                      {saveError && <span className="text-xs text-red-400">{saveError}</span>}
                    </div>
                  </div>

                  {selected.needsVerification.length > 0 && (
                    <div>
                      <p className="text-xs uppercase tracking-wider text-orange-400 mb-1">Needs verification</p>
                      <ul className="text-xs text-[#e8eaf0] space-y-1 list-disc list-inside">
                        {selected.needsVerification.map((v, i) => (
                          <li key={i}>{v}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              ) : (
                <p className="text-sm text-[#6b7280]">Select an account to see the full research brief.</p>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
