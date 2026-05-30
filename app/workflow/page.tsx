"use client";

import { useState } from "react";
import { WorkflowJob } from "@/lib/types";

type DecisionFilter = "all" | "Go hard" | "Apply quickly" | "Skip";

const DECISION_COLORS: Record<string, string> = {
  "Go hard": "bg-emerald-900/50 text-emerald-300 border border-emerald-700/50",
  "Apply quickly": "bg-blue-900/50 text-blue-300 border border-blue-700/50",
  "Skip": "bg-gray-800 text-gray-500 border border-gray-700/30",
};

const SCORE_COLOR = (n: number) =>
  n >= 8 ? "text-emerald-400" : n >= 6 ? "text-yellow-400" : "text-red-400";

interface ApplyModalProps {
  job: WorkflowJob;
  onClose: () => void;
  onMarkApplied: (job: WorkflowJob) => void;
}

function ApplyModal({ job, onClose, onMarkApplied }: ApplyModalProps) {
  const [tab, setTab] = useState<"cover" | "email">("cover");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{ coverLetter: string; emailSubject: string; emailBody: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function generate() {
    setLoading(true);
    const res = await fetch("/api/ai/coverletter", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        company: job.company,
        role: job.title,
        archetype: job.recommendedArchetype,
        jobDescription: job.description,
      }),
    });
    const d = await res.json();
    setData(d);
    setLoading(false);
  }

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const content = tab === "cover" ? data?.coverLetter : data?.emailBody;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div className="bg-[#1a1d26] border border-[#2a2d3a] rounded-xl w-full max-w-2xl max-h-[85vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between p-5 border-b border-[#2a2d3a]">
          <div>
            <p className="text-xs text-[#6b7280] uppercase tracking-wider mb-1">{job.company}</p>
            <h2 className="text-base font-semibold text-[#e8eaf0]">{job.title}</h2>
            <p className="text-xs text-[#6b7280] mt-1">{job.location} · Score: <span className={SCORE_COLOR(job.fitScore)}>{job.fitScore}/10</span></p>
          </div>
          <button onClick={onClose} className="text-[#6b7280] hover:text-[#e8eaf0] text-xl leading-none">×</button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 p-3 border-b border-[#2a2d3a]">
          <button
            onClick={() => setTab("cover")}
            className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${tab === "cover" ? "bg-[#4f6ef7] text-white" : "btn-ghost"}`}
          >
            Cover Letter
          </button>
          <button
            onClick={() => setTab("email")}
            className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${tab === "email" ? "bg-[#4f6ef7] text-white" : "btn-ghost"}`}
          >
            Outreach Email
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {!data && !loading && (
            <div className="text-center py-12">
              <p className="text-[#6b7280] text-sm mb-4">
                Generate tailored application materials using your {job.recommendedArchetype} positioning.
              </p>
              <button onClick={generate} className="btn-primary">
                ✨ Generate Materials
              </button>
            </div>
          )}
          {loading && (
            <div className="text-center py-12">
              <div className="w-6 h-6 border-2 border-[#4f6ef7] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              <p className="text-[#6b7280] text-sm">Generating with Claude...</p>
            </div>
          )}
          {data && (
            <div>
              {tab === "email" && (
                <div className="mb-3 p-3 bg-[#2a2d3a] rounded-lg">
                  <p className="text-xs text-[#6b7280] mb-1">Subject</p>
                  <p className="text-sm text-[#e8eaf0]">{data.emailSubject}</p>
                </div>
              )}
              <pre className="text-sm text-[#c8cad4] whitespace-pre-wrap leading-relaxed font-sans">{content}</pre>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex gap-2 p-4 border-t border-[#2a2d3a]">
          {data && (
            <button onClick={() => copy(content ?? "")} className="btn-ghost text-xs">
              {copied ? "✓ Copied" : "Copy"}
            </button>
          )}
          {data && tab === "email" && (
            <a
              href={`mailto:?subject=${encodeURIComponent(data.emailSubject)}&body=${encodeURIComponent(data.emailBody)}`}
              className="btn-ghost text-xs"
            >
              Open in Mail
            </a>
          )}
          <div className="flex-1" />
          {job.applyUrl && (
            <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost text-xs">
              Open Apply URL ↗
            </a>
          )}
          <button
            onClick={() => { onMarkApplied(job); onClose(); }}
            className="btn-primary text-xs"
          >
            ✓ Mark Applied
          </button>
        </div>
      </div>
    </div>
  );
}

export default function WorkflowPage() {
  const [jobs, setJobs] = useState<WorkflowJob[]>([]);
  const [status, setStatus] = useState<"idle" | "running" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [limit, setLimit] = useState(30);
  const [filter, setFilter] = useState<DecisionFilter>("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [applyJob, setApplyJob] = useState<WorkflowJob | null>(null);
  const [importing, setImporting] = useState(false);
  const [importedCount, setImportedCount] = useState<number | null>(null);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());

  async function runDiscovery() {
    setStatus("running");
    setJobs([]);
    setError("");
    setImportedCount(null);
    setSelected(new Set());

    try {
      const res = await fetch("/api/workflow/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit }),
      });
      const data = await res.json();

      if (data.error) {
        setError(data.error);
        setStatus("error");
        return;
      }

      setJobs(data.jobs ?? []);
      setStatus("done");
      // Auto-select "Go hard" and "Apply quickly" jobs
      const autoSelected = new Set<string>(
        (data.jobs as WorkflowJob[])
          .filter(j => j.decision !== "Skip")
          .map(j => j.externalId)
      );
      setSelected(autoSelected);
    } catch (e) {
      setError("Network error. Please try again.");
      setStatus("error");
    }
  }

  async function importSelected() {
    const toImport = jobs.filter(j => selected.has(j.externalId));
    if (toImport.length === 0) return;
    setImporting(true);
    const res = await fetch("/api/workflow/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobs: toImport }),
    });
    const data = await res.json();
    setImportedCount(data.imported ?? 0);
    setImporting(false);
  }

  function toggleSelect(id: string) {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function markApplied(job: WorkflowJob) {
    setAppliedIds(prev => new Set([...prev, job.externalId]));
  }

  const filtered = jobs.filter(j => filter === "all" || j.decision === filter);
  const goHardCount = jobs.filter(j => j.decision === "Go hard").length;
  const applyCount = jobs.filter(j => j.decision === "Apply quickly").length;

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-[#e8eaf0]">Job Application Workflow</h1>
        <p className="text-sm text-[#6b7280]">Auto-discover, score, and apply to your best-fit roles</p>
      </div>

      {/* Stage 1: Discover */}
      <div className="card space-y-4">
        <div className="flex items-center gap-2">
          <span className="w-6 h-6 rounded-full bg-[#4f6ef7] flex items-center justify-center text-xs font-bold text-white">1</span>
          <h2 className="font-semibold text-[#e8eaf0]">Discover Jobs</h2>
          <span className="text-xs text-[#6b7280]">LinkedIn · Indeed · Glassdoor via JSearch</span>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <label className="text-xs text-[#6b7280]">Limit</label>
            <select
              className="input w-20 text-sm"
              value={limit}
              onChange={e => setLimit(Number(e.target.value))}
              disabled={status === "running"}
            >
              {[10, 20, 30, 50].map(n => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-2 text-xs text-[#6b7280]">
            <span>Searches:</span>
            <span className="text-[#c8cad4]">Marketing Analytics · Growth · Paid Media · GTM · NY + Remote</span>
          </div>

          <button
            onClick={runDiscovery}
            disabled={status === "running"}
            className="btn-primary flex items-center gap-2"
          >
            {status === "running" ? (
              <>
                <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Discovering...
              </>
            ) : "🔍 Discover Jobs"}
          </button>
        </div>

        {status === "error" && (
          <div className="p-3 bg-red-900/30 border border-red-700/50 rounded-lg text-sm text-red-300">
            {error}
          </div>
        )}

        {status === "running" && (
          <div className="p-3 bg-[#2a2d3a] rounded-lg text-sm text-[#6b7280]">
            Searching LinkedIn, Indeed, Glassdoor... then scoring each role with Claude AI.
            This takes ~30–60 seconds.
          </div>
        )}
      </div>

      {/* Stage 2: Review */}
      {status === "done" && jobs.length > 0 && (
        <div className="card space-y-4">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#4f6ef7] flex items-center justify-center text-xs font-bold text-white">2</span>
            <h2 className="font-semibold text-[#e8eaf0]">Review & Select</h2>
          </div>

          {/* Summary */}
          <div className="flex flex-wrap gap-3 text-sm">
            <span className="px-3 py-1.5 rounded-lg bg-[#2a2d3a] text-[#c8cad4]">
              {jobs.length} roles found
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-emerald-900/30 text-emerald-300">
              {goHardCount} Go hard
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-blue-900/30 text-blue-300">
              {applyCount} Apply quickly
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-[#2a2d3a] text-[#6b7280]">
              {selected.size} selected for import
            </span>
          </div>

          {/* Filter */}
          <div className="flex gap-1">
            {(["all", "Go hard", "Apply quickly", "Skip"] as DecisionFilter[]).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${filter === f ? "bg-[#4f6ef7] text-white" : "btn-ghost"}`}
              >
                {f === "all" ? "All" : f}
              </button>
            ))}
          </div>

          {/* Jobs table */}
          <div className="card p-0 overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#2a2d3a] text-left">
                  <th className="px-3 py-2 text-xs text-[#6b7280] font-medium w-8">
                    <input
                      type="checkbox"
                      className="rounded"
                      checked={filtered.length > 0 && filtered.every(j => selected.has(j.externalId))}
                      onChange={e => {
                        const next = new Set(selected);
                        filtered.forEach(j => e.target.checked ? next.add(j.externalId) : next.delete(j.externalId));
                        setSelected(next);
                      }}
                    />
                  </th>
                  <th className="px-3 py-2 text-xs text-[#6b7280] font-medium w-10">FIT</th>
                  <th className="px-3 py-2 text-xs text-[#6b7280] font-medium">COMPANY · ROLE</th>
                  <th className="px-3 py-2 text-xs text-[#6b7280] font-medium hidden md:table-cell">ARCHETYPE</th>
                  <th className="px-3 py-2 text-xs text-[#6b7280] font-medium hidden lg:table-cell">SALARY</th>
                  <th className="px-3 py-2 text-xs text-[#6b7280] font-medium">DECISION</th>
                  <th className="px-3 py-2 text-xs text-[#6b7280] font-medium w-16"></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(job => (
                  <tr
                    key={job.externalId}
                    className={`border-b border-[#2a2d3a] hover:bg-[#2a2d3a]/30 transition-colors ${
                      appliedIds.has(job.externalId) ? "opacity-50" : ""
                    }`}
                  >
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        className="rounded"
                        checked={selected.has(job.externalId)}
                        onChange={() => toggleSelect(job.externalId)}
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`text-base font-bold ${SCORE_COLOR(job.fitScore)}`}>
                        {job.fitScore}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <p className="font-medium text-[#e8eaf0] text-xs">{job.company}</p>
                      <p className="text-xs text-[#6b7280] mt-0.5 truncate max-w-xs">{job.title}</p>
                      <p className="text-xs text-[#4a5060] mt-0.5">{job.location}</p>
                      {appliedIds.has(job.externalId) && (
                        <span className="text-xs text-emerald-400">✓ Applied</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 hidden md:table-cell">
                      <span className="text-xs text-[#6b7280]">{job.recommendedArchetype}</span>
                    </td>
                    <td className="px-3 py-2.5 hidden lg:table-cell">
                      <span className="text-xs text-[#6b7280]">{job.salary || "—"}</span>
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`badge text-xs ${DECISION_COLORS[job.decision]}`}>
                        {job.decision}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        onClick={() => setApplyJob(job)}
                        className="btn-ghost text-xs py-1"
                      >
                        Apply
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Stage 3: Import & Apply */}
      {status === "done" && jobs.length > 0 && (
        <div className="card space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-[#4f6ef7] flex items-center justify-center text-xs font-bold text-white">3</span>
            <h2 className="font-semibold text-[#e8eaf0]">Import to Tracker</h2>
          </div>

          <p className="text-sm text-[#6b7280]">
            Save selected jobs to your Google Sheets pipeline, then click <strong className="text-[#c8cad4]">Apply</strong> on any job to generate a tailored cover letter and outreach email.
          </p>

          <div className="flex items-center gap-3">
            <button
              onClick={importSelected}
              disabled={importing || selected.size === 0}
              className="btn-primary flex items-center gap-2"
            >
              {importing ? (
                <>
                  <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Importing...
                </>
              ) : `📥 Import ${selected.size} Selected Jobs`}
            </button>

            {importedCount !== null && (
              <span className="text-sm text-emerald-400">
                ✓ {importedCount} jobs added to your tracker
              </span>
            )}
          </div>

          <div className="text-xs text-[#6b7280] space-y-0.5">
            <p>• <strong className="text-[#c8cad4]">Apply</strong> button → generates cover letter + outreach email with Claude</p>
            <p>• <strong className="text-[#c8cad4]">Open Apply URL</strong> → takes you to the application form</p>
            <p>• <strong className="text-[#c8cad4]">Mark Applied</strong> → updates status in your tracker</p>
            <p>• <strong className="text-[#c8cad4]">Open in Mail</strong> → opens outreach email in your email client</p>
          </div>
        </div>
      )}

      {/* Apply Modal */}
      {applyJob && (
        <ApplyModal
          job={applyJob}
          onClose={() => setApplyJob(null)}
          onMarkApplied={markApplied}
        />
      )}
    </div>
  );
}
