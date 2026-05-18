"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Job, JobStatus, RoleType, ResumeVersion, AIScoreResult } from "@/lib/types";

const ROLE_TYPES: RoleType[] = [
  "Growth Analytics", "Paid Social / Performance", "Marketing Analytics",
  "Sales Strategy / GTM", "Revenue / Biz Ops", "Partnerships / CS Strategy", "Product / AI Operator",
];

const RESUME_VERSIONS: ResumeVersion[] = [
  "Growth / Paid Media", "Analytics / Strategy", "GTM / Partnerships", "Product / AI Operator",
];

const DECISION_COLOR = {
  "Go hard": "text-emerald-400 bg-emerald-900/30",
  "Apply quickly": "text-yellow-400 bg-yellow-900/30",
  "Skip": "text-red-400 bg-red-900/30",
};

export default function NewJobPage() {
  const router = useRouter();
  const [form, setForm] = useState<Partial<Job>>({
    status: "💾 Saved",
    fitScore: 0,
    outreachSent: false,
    visaFriendly: "",
  });
  const [jd, setJd] = useState("");
  const [scoring, setScoring] = useState(false);
  const [scoreResult, setScoreResult] = useState<AIScoreResult | null>(null);
  const [saving, setSaving] = useState(false);

  function set(field: keyof Job, value: unknown) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function scoreRole() {
    if (!jd || !form.company || !form.roleTitle) {
      alert("Fill in company, role title, and paste the job description first.");
      return;
    }
    setScoring(true);
    try {
      const res = await fetch("/api/ai/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription: jd, company: form.company, role: form.roleTitle }),
      });
      const result: AIScoreResult = await res.json();
      setScoreResult(result);
      set("fitScore", result.total);
      set("resumeVersion", result.recommendedArchetype as ResumeVersion);
      set("notes", result.roleTesis.map((b, i) => `${i + 1}. ${b}`).join("\n"));
    } catch {
      alert("AI scoring failed — check your API key.");
    }
    setScoring(false);
  }

  async function save() {
    if (!form.company || !form.roleTitle) {
      alert("Company and role title are required.");
      return;
    }
    setSaving(true);
    try {
      await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: form.company ?? "",
          roleTitle: form.roleTitle ?? "",
          fitScore: form.fitScore ?? 0,
          salary: form.salary ?? "",
          applyUrl: form.applyUrl ?? "",
          dateApplied: form.dateApplied ?? "",
          status: form.status ?? "💾 Saved",
          notes: form.notes ?? "",
          roleType: form.roleType ?? "",
          location: form.location ?? "",
          visaFriendly: form.visaFriendly ?? "",
          resumeVersion: form.resumeVersion ?? "",
          contact1: form.contact1 ?? "",
          contact2: form.contact2 ?? "",
          contact3: form.contact3 ?? "",
          outreachSent: form.outreachSent ?? false,
          followUpDate: form.followUpDate ?? "",
          nextAction: form.nextAction ?? "",
        }),
      });
      router.push("/jobs");
    } catch {
      alert("Failed to save.");
    }
    setSaving(false);
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#e8eaf0]">Add New Role</h1>
        <p className="text-sm text-[#6b7280]">Paste the JD and let AI score it before you apply.</p>
      </div>

      {/* Core info */}
      <div className="card space-y-4">
        <h2 className="text-sm font-semibold text-[#e8eaf0]">Role Info</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-[#6b7280] mb-1 block">Company *</label>
            <input className="input" placeholder="Rippling" value={form.company ?? ""} onChange={e => set("company", e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-[#6b7280] mb-1 block">Role Title *</label>
            <input className="input" placeholder="Paid Social Growth Analyst" value={form.roleTitle ?? ""} onChange={e => set("roleTitle", e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-[#6b7280] mb-1 block">Salary Range</label>
            <input className="input" placeholder="$80K–$95K" value={form.salary ?? ""} onChange={e => set("salary", e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-[#6b7280] mb-1 block">Location</label>
            <input className="input" placeholder="NYC Hybrid" value={form.location ?? ""} onChange={e => set("location", e.target.value)} />
          </div>
          <div className="col-span-2">
            <label className="text-xs text-[#6b7280] mb-1 block">Apply URL</label>
            <input className="input" placeholder="https://..." value={form.applyUrl ?? ""} onChange={e => set("applyUrl", e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="text-xs text-[#6b7280] mb-1 block">Status</label>
            <select className="input" value={form.status ?? "💾 Saved"} onChange={e => set("status", e.target.value as JobStatus)}>
              {["💾 Saved", "📤 Applied", "📨 Outreach Sent", "🔁 Follow-Up Needed", "☕ Coffee Chat", "📞 Phone Screen", "🎯 Interview", "🏁 Final Round", "🎉 Offer", "❌ Rejected", "🔒 Closed"].map(s => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-[#6b7280] mb-1 block">Date Applied</label>
            <input type="date" className="input" value={form.dateApplied ?? ""} onChange={e => set("dateApplied", e.target.value)} />
          </div>
          <div>
            <label className="text-xs text-[#6b7280] mb-1 block">Visa Friendly?</label>
            <select className="input" value={form.visaFriendly ?? ""} onChange={e => set("visaFriendly", e.target.value as Job["visaFriendly"])}>
              <option value="">Unknown</option>
              <option value="Yes">Yes</option>
              <option value="No">No</option>
            </select>
          </div>
        </div>
      </div>

      {/* AI Scoring */}
      <div className="card space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-[#e8eaf0]">⚡ AI Fit Score</h2>
          <span className="text-xs text-[#6b7280]">Paste JD → AI scores /10 and picks your angle</span>
        </div>
        <textarea
          className="input h-40 resize-none font-mono text-xs"
          placeholder="Paste the full job description here..."
          value={jd}
          onChange={e => setJd(e.target.value)}
        />
        <button onClick={scoreRole} disabled={scoring} className="btn-primary">
          {scoring ? "Scoring..." : "⚡ Score This Role"}
        </button>

        {scoreResult && (
          <div className="space-y-4 pt-2 border-t border-[#2a2d3a]">
            {/* Decision banner */}
            <div className={`rounded-lg p-3 ${DECISION_COLOR[scoreResult.decision]}`}>
              <div className="flex items-center justify-between">
                <span className="font-bold text-lg">{scoreResult.total}/10</span>
                <span className="font-semibold">{scoreResult.decision}</span>
              </div>
              <p className="text-sm mt-1 opacity-80">{scoreResult.decisionReason}</p>
            </div>

            {/* Score breakdown */}
            <div className="grid grid-cols-1 gap-2">
              {Object.entries(scoreResult.breakdown).map(([key, val]) => {
                const labels: Record<string, string> = {
                  roleAlignment: "Role Alignment",
                  companyValue: "Company Value",
                  salary: "Salary",
                  visaTiming: "Visa / OPT Timing",
                  warmContact: "Warm Contact",
                };
                return (
                  <div key={key} className="flex items-start gap-3 p-2 bg-[#0f1117] rounded-lg">
                    <div className="flex items-center gap-1 shrink-0 w-20">
                      <span className={`text-sm font-bold ${val.score >= 1.5 ? "text-emerald-400" : val.score >= 1 ? "text-yellow-400" : "text-red-400"}`}>
                        {val.score}/2
                      </span>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-[#e8eaf0]">{labels[key]}</p>
                      <p className="text-xs text-[#6b7280]">{val.reason}</p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Archetype + thesis */}
            <div className="bg-[#0f1117] rounded-lg p-3 space-y-2">
              <p className="text-xs font-semibold text-[#4f6ef7]">
                Recommended Angle: {scoreResult.recommendedArchetype}
              </p>
              <ul className="space-y-1">
                {scoreResult.roleTesis.map((b, i) => (
                  <li key={i} className="text-xs text-[#6b7280]">· {b}</li>
                ))}
              </ul>
            </div>
          </div>
        )}
      </div>

      {/* Manual score & archetype */}
      <div className="card space-y-4">
        <h2 className="text-sm font-semibold text-[#e8eaf0]">Positioning</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-[#6b7280] mb-1 block">Fit Score /10</label>
            <input type="number" min="0" max="10" step="0.5" className="input" value={form.fitScore ?? 0} onChange={e => set("fitScore", parseFloat(e.target.value))} />
          </div>
          <div>
            <label className="text-xs text-[#6b7280] mb-1 block">Resume Version</label>
            <select className="input" value={form.resumeVersion ?? ""} onChange={e => set("resumeVersion", e.target.value as ResumeVersion)}>
              <option value="">Select...</option>
              {RESUME_VERSIONS.map(v => <option key={v}>{v}</option>)}
            </select>
          </div>
          <div className="col-span-2">
            <label className="text-xs text-[#6b7280] mb-1 block">Role Type</label>
            <select className="input" value={form.roleType ?? ""} onChange={e => set("roleType", e.target.value as RoleType)}>
              <option value="">Select...</option>
              {ROLE_TYPES.map(t => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Contacts */}
      <div className="card space-y-4">
        <h2 className="text-sm font-semibold text-[#e8eaf0]">Key Contacts (optional)</h2>
        <div className="space-y-2">
          <input className="input" placeholder="Contact 1 — e.g. Jane Smith (Recruiter)" value={form.contact1 ?? ""} onChange={e => set("contact1", e.target.value)} />
          <input className="input" placeholder="Contact 2 — e.g. John Doe (Hiring Manager)" value={form.contact2 ?? ""} onChange={e => set("contact2", e.target.value)} />
          <input className="input" placeholder="Contact 3 — e.g. Alumni name" value={form.contact3 ?? ""} onChange={e => set("contact3", e.target.value)} />
        </div>
      </div>

      {/* Next action */}
      <div className="card space-y-4">
        <h2 className="text-sm font-semibold text-[#e8eaf0]">Tracking</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-[#6b7280] mb-1 block">Follow-Up Date</label>
            <input type="date" className="input" value={form.followUpDate ?? ""} onChange={e => set("followUpDate", e.target.value)} />
          </div>
          <div className="flex items-center gap-2 mt-5">
            <input type="checkbox" id="outreach" checked={form.outreachSent ?? false} onChange={e => set("outreachSent", e.target.checked)} className="w-4 h-4" />
            <label htmlFor="outreach" className="text-sm text-[#e8eaf0]">Outreach sent</label>
          </div>
        </div>
        <div>
          <label className="text-xs text-[#6b7280] mb-1 block">Next Action</label>
          <input className="input" placeholder="e.g. Message recruiter on LinkedIn by May 22" value={form.nextAction ?? ""} onChange={e => set("nextAction", e.target.value)} />
        </div>
        <div>
          <label className="text-xs text-[#6b7280] mb-1 block">Notes</label>
          <textarea className="input h-24 resize-none" placeholder="Notes, role thesis bullets, referral info..." value={form.notes ?? ""} onChange={e => set("notes", e.target.value)} />
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={save} disabled={saving} className="btn-primary">
          {saving ? "Saving..." : "Save to Tracker"}
        </button>
        <button onClick={() => router.push("/jobs")} className="btn-ghost">Cancel</button>
      </div>
    </div>
  );
}
