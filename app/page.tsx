"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Job, Contact } from "@/lib/types";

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

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function isFollowUpDue(date: string) {
  if (!date) return false;
  return date <= todayStr();
}

export default function Dashboard() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/jobs").then(r => r.json()),
      fetch("/api/contacts").then(r => r.json()),
    ]).then(([j, c]) => {
      setJobs(Array.isArray(j) ? j : []);
      setContacts(Array.isArray(c) ? c : []);
      setLoading(false);
    });
  }, []);

  const active = jobs.filter(j => !["❌ Rejected", "🔒 Closed"].includes(j.status));
  const topJobs = [...active].sort((a, b) => b.fitScore - a.fitScore).slice(0, 5);
  const followUpsNeeded = contacts.filter(c => isFollowUpDue(c.followUpDate) && !c.followUpSent);
  const jobFollowUps = jobs.filter(j => isFollowUpDue(j.followUpDate) && j.nextAction);

  const stats = {
    applied: jobs.filter(j => j.dateApplied).length,
    active: active.length,
    phoneScreens: jobs.filter(j => j.status === "📞 Phone Screen").length,
    interviews: jobs.filter(j => j.status === "🎯 Interview").length,
    contactsPending: contacts.filter(c => c.responseStatus === "Pending").length,
    followUpsDue: followUpsNeeded.length + jobFollowUps.length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-[#6b7280]">Loading your pipeline...</div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[#e8eaf0]">Good morning, Eric 👋</h1>
        <p className="text-[#6b7280] text-sm mt-1">
          {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
          {" · "}Target: July 1, 2026 · OPT Authorized
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Applied", value: stats.applied, color: "text-blue-400" },
          { label: "Active", value: stats.active, color: "text-purple-400" },
          { label: "Phone Screens", value: stats.phoneScreens, color: "text-green-400" },
          { label: "Interviews", value: stats.interviews, color: "text-emerald-400" },
          { label: "Contacts Out", value: stats.contactsPending, color: "text-orange-400" },
          { label: "Follow-Ups Due", value: stats.followUpsDue, color: stats.followUpsDue > 0 ? "text-red-400" : "text-gray-400" },
        ].map(s => (
          <div key={s.label} className="card text-center">
            <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
            <p className="text-xs text-[#6b7280] mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Today's actions */}
      {(followUpsNeeded.length > 0 || jobFollowUps.length > 0) && (
        <div className="card border-yellow-500/30">
          <h2 className="text-sm font-semibold text-yellow-400 mb-3">
            ⚡ Action Required Today ({followUpsNeeded.length + jobFollowUps.length})
          </h2>
          <div className="space-y-2">
            {followUpsNeeded.map(c => (
              <div key={c.id} className="flex items-center justify-between py-2 border-b border-[#2a2d3a] last:border-0">
                <div>
                  <span className="text-sm text-[#e8eaf0]">{c.name}</span>
                  <span className="text-xs text-[#6b7280] ml-2">at {c.company}</span>
                  <span className="badge bg-yellow-900/40 text-yellow-300 ml-2">{c.contactType}</span>
                </div>
                <Link href="/contacts" className="btn-ghost text-xs">Follow up →</Link>
              </div>
            ))}
            {jobFollowUps.map(j => (
              <div key={j.id} className="flex items-center justify-between py-2 border-b border-[#2a2d3a] last:border-0">
                <div>
                  <span className="text-sm text-[#e8eaf0]">{j.company}</span>
                  <span className="text-xs text-[#6b7280] ml-2">· {j.nextAction}</span>
                </div>
                <Link href={`/jobs/${j.id}`} className="btn-ghost text-xs">View →</Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Top scored roles */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-[#e8eaf0]">🎯 Top Fits in Pipeline</h2>
          <Link href="/jobs" className="btn-ghost text-xs">View all →</Link>
        </div>
        <div className="space-y-2">
          {topJobs.length === 0 && (
            <div className="card text-center py-8 text-[#6b7280] text-sm">
              No active roles yet.{" "}
              <Link href="/jobs/new" className="text-[#4f6ef7] hover:underline">Add your first job →</Link>
            </div>
          )}
          {topJobs.map(job => (
            <Link key={job.id} href={`/jobs/${job.id}`}>
              <div className="card hover:border-[#4f6ef7]/40 transition-colors cursor-pointer">
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-[#e8eaf0]">{job.company}</span>
                      <span className="text-xs text-[#6b7280] truncate">{job.roleTitle}</span>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`badge ${STATUS_COLOR[job.status] ?? "bg-gray-700 text-gray-300"}`}>
                        {job.status}
                      </span>
                      {job.roleType && (
                        <span className="badge bg-[#2a2d3a] text-[#6b7280]">{job.roleType}</span>
                      )}
                      {job.salary && (
                        <span className="text-xs text-[#6b7280]">{job.salary}</span>
                      )}
                    </div>
                  </div>
                  <div className="text-right ml-4 shrink-0">
                    <span className={`text-xl font-bold ${scoreColor(job.fitScore)}`}>
                      {job.fitScore}
                    </span>
                    <span className="text-xs text-[#6b7280]">/10</span>
                  </div>
                </div>
                {job.nextAction && (
                  <p className="text-xs text-[#4f6ef7] mt-2">→ {job.nextAction}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Daily goals */}
      <div className="card">
        <h2 className="text-sm font-semibold text-[#e8eaf0] mb-3">📋 Daily Goals</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Applications", target: 5, min: 3 },
            { label: "Outreach Messages", target: 5, min: 3 },
            { label: "Follow-Ups", target: 2, min: 1 },
            { label: "Asset Improvement", target: 1, min: 1 },
          ].map(g => (
            <div key={g.label} className="text-center p-3 bg-[#0f1117] rounded-lg">
              <p className="text-lg font-bold text-[#4f6ef7]">{g.target}</p>
              <p className="text-xs text-[#6b7280] mt-1">{g.label}</p>
              <p className="text-xs text-[#6b7280]">min {g.min}</p>
            </div>
          ))}
        </div>
        <p className="text-xs text-[#6b7280] mt-3 text-center">No zero days.</p>
      </div>
    </div>
  );
}
