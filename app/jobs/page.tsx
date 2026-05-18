"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Job, JobStatus, RoleType } from "@/lib/types";

const ALL_STATUSES: JobStatus[] = [
  "💾 Saved", "📤 Applied", "📨 Outreach Sent", "🔁 Follow-Up Needed",
  "☕ Coffee Chat", "📞 Phone Screen", "🎯 Interview", "🏁 Final Round",
  "🎉 Offer", "❌ Rejected", "🔒 Closed",
];

const STATUS_COLOR: Record<string, string> = {
  "💾 Saved": "bg-gray-700 text-gray-300",
  "📤 Applied": "bg-blue-900/50 text-blue-300",
  "📨 Outreach Sent": "bg-purple-900/50 text-purple-300",
  "🔁 Follow-Up Needed": "bg-yellow-900/50 text-yellow-300",
  "☕ Coffee Chat": "bg-orange-900/50 text-orange-300",
  "📞 Phone Screen": "bg-green-900/50 text-green-300",
  "🎯 Interview": "bg-emerald-900/50 text-emerald-300",
  "🏁 Final Round": "bg-teal-900/50 text-teal-300",
  "🎉 Offer": "bg-green-700/50 text-green-200",
  "❌ Rejected": "bg-red-900/30 text-red-400",
  "🔒 Closed": "bg-gray-800 text-gray-500",
};

function scoreColor(score: number) {
  if (score >= 8.5) return "text-emerald-400";
  if (score >= 7) return "text-yellow-400";
  return "text-red-400";
}

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterType, setFilterType] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"score" | "date">("score");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/jobs")
      .then(r => r.json())
      .then(data => { setJobs(Array.isArray(data) ? data : []); setLoading(false); });
  }, []);

  const filtered = jobs
    .filter(j => filterStatus === "all" || j.status === filterStatus)
    .filter(j => filterType === "all" || j.roleType === filterType)
    .filter(j =>
      !search ||
      j.company.toLowerCase().includes(search.toLowerCase()) ||
      j.roleTitle.toLowerCase().includes(search.toLowerCase())
    )
    .sort((a, b) =>
      sortBy === "score"
        ? b.fitScore - a.fitScore
        : (b.dateApplied || "").localeCompare(a.dateApplied || "")
    );

  const roleTypes = [...new Set(jobs.map(j => j.roleType).filter(Boolean))];

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#e8eaf0]">Job Pipeline</h1>
          <p className="text-sm text-[#6b7280]">{jobs.length} roles tracked · sorted by {sortBy}</p>
        </div>
        <Link href="/jobs/new" className="btn-primary">+ Add Role</Link>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2 items-center">
        <input
          className="input w-48"
          placeholder="Search company or role..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <select className="input w-40" value={filterStatus} onChange={e => setFilterStatus(e.target.value)}>
          <option value="all">All statuses</option>
          {ALL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="input w-44" value={filterType} onChange={e => setFilterType(e.target.value)}>
          <option value="all">All types</option>
          {roleTypes.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <div className="flex gap-1">
          <button onClick={() => setSortBy("score")} className={`px-3 py-2 text-xs rounded-lg transition-colors ${sortBy === "score" ? "bg-[#4f6ef7] text-white" : "btn-ghost"}`}>
            By Score
          </button>
          <button onClick={() => setSortBy("date")} className={`px-3 py-2 text-xs rounded-lg transition-colors ${sortBy === "date" ? "bg-[#4f6ef7] text-white" : "btn-ghost"}`}>
            By Date
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="text-center py-16 text-[#6b7280]">Loading jobs...</div>
      ) : (
        <div className="card p-0 overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#2a2d3a] text-left">
                <th className="px-4 py-3 text-xs text-[#6b7280] font-medium w-12">FIT</th>
                <th className="px-4 py-3 text-xs text-[#6b7280] font-medium">COMPANY · ROLE</th>
                <th className="px-4 py-3 text-xs text-[#6b7280] font-medium hidden md:table-cell">TYPE</th>
                <th className="px-4 py-3 text-xs text-[#6b7280] font-medium hidden lg:table-cell">SALARY</th>
                <th className="px-4 py-3 text-xs text-[#6b7280] font-medium">STATUS</th>
                <th className="px-4 py-3 text-xs text-[#6b7280] font-medium hidden lg:table-cell">NEXT ACTION</th>
                <th className="px-4 py-3 text-xs text-[#6b7280] font-medium w-16"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-[#6b7280]">
                    No roles match your filters.
                  </td>
                </tr>
              )}
              {filtered.map(job => (
                <tr key={job.id} className="border-b border-[#2a2d3a] hover:bg-[#2a2d3a]/30 transition-colors">
                  <td className="px-4 py-3">
                    <span className={`text-lg font-bold ${scoreColor(job.fitScore)}`}>{job.fitScore}</span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#e8eaf0]">{job.company}</p>
                    <p className="text-xs text-[#6b7280] mt-0.5 truncate max-w-xs">{job.roleTitle}</p>
                  </td>
                  <td className="px-4 py-3 hidden md:table-cell">
                    <span className="text-xs text-[#6b7280]">{job.roleType || "—"}</span>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell">
                    <span className="text-xs text-[#6b7280]">{job.salary || "—"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`badge ${STATUS_COLOR[job.status] ?? "bg-gray-700 text-gray-300"}`}>
                      {job.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 hidden lg:table-cell max-w-xs">
                    <span className="text-xs text-[#4f6ef7] truncate block">{job.nextAction || "—"}</span>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/jobs/${job.id}`} className="btn-ghost text-xs py-1">
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
