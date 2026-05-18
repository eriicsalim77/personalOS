"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Job, JobStatus, RoleType, ResumeVersion } from "@/lib/types";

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

const ROLE_TYPES: RoleType[] = [
  "Growth Analytics", "Paid Social / Performance", "Marketing Analytics",
  "Sales Strategy / GTM", "Revenue / Biz Ops", "Partnerships / CS Strategy", "Product / AI Operator",
];

const RESUME_VERSIONS: ResumeVersion[] = [
  "Growth / Paid Media", "Analytics / Strategy", "GTM / Partnerships", "Product / AI Operator",
];

type Tab = "overview" | "resume" | "email";

export default function JobDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const [job, setJob] = useState<Job | null>(null);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Partial<Job>>({});
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<Tab>("overview");

  // AI states
  const [jd, setJd] = useState("");
  const [resumeResult, setResumeResult] = useState<Record<string, unknown> | null>(null);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [emailForm, setEmailForm] = useState({ contactName: "", contactTitle: "", contactType: "Recruiter", applied: true });
  const [emailResult, setEmailResult] = useState<Record<string, string> | null>(null);
  const [emailLoading, setEmailLoading] = useState(false);
  const [copied, setCopied] = useState("");

  useEffect(() => {
    fetch(`/api/jobs/${id}`)
      .then(r => r.json())
      .then(data => { setJob(data); setForm(data); });
  }, [id]);

  function setF(field: keyof Job, value: unknown) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function save() {
    setSaving(true);
    const updated = await fetch(`/api/jobs/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    }).then(r => r.json());
    setJob(updated);
    setEditing(false);
    setSaving(false);
  }

  async function generateResume() {
    if (!jd) { alert("Paste the job description first."); return; }
    setResumeLoading(true);
    const res = await fetch("/api/ai/resume", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobDescription: jd, company: job?.company, role: job?.roleTitle, archetype: job?.resumeVersion || "Analytics / Strategy" }),
    });
    setResumeResult(await res.json());
    setResumeLoading(false);
  }

  async function generateEmail() {
    if (!emailForm.contactName) { alert("Enter the contact's name first."); return; }
    setEmailLoading(true);
    const res = await fetch("/api/ai/email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...emailForm, company: job?.company, role: job?.roleTitle, archetype: job?.resumeVersion || "Analytics / Strategy" }),
    });
    setEmailResult(await res.json());
    setEmailLoading(false);
  }

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(""), 2000);
  }

  if (!job) return <div className="text-center py-16 text-[#6b7280]">Loading...</div>;

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <Link href="/jobs" className="text-xs text-[#6b7280] hover:text-[#e8eaf0]">← Jobs</Link>
          <h1 className="text-xl font-bold text-[#e8eaf0] mt-1">{job.company}</h1>
          <p className="text-sm text-[#6b7280]">{job.roleTitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`badge ${STATUS_COLOR[job.status] ?? "bg-gray-700 text-gray-300"} text-sm px-3 py-1`}>
            {job.status}
          </span>
          <span className={`text-2xl font-bold ${job.fitScore >= 8.5 ? "text-emerald-400" : job.fitScore >= 7 ? "text-yellow-400" : "text-red-400"}`}>
            {job.fitScore}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-[#2a2d3a]">
        {(["overview", "resume", "email"] as Tab[]).map(t => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 text-sm capitalize transition-colors border-b-2 -mb-px ${tab === t ? "border-[#4f6ef7] text-[#4f6ef7]" : "border-transparent text-[#6b7280] hover:text-[#e8eaf0]"}`}
          >
            {t === "overview" ? "Overview" : t === "resume" ? "✏️ Tailor Resume" : "📧 Draft Outreach"}
          </button>
        ))}
      </div>

      {/* Overview tab */}
      {tab === "overview" && (
        <div className="space-y-4">
          {job.nextAction && (
            <div className="card border-[#4f6ef7]/30 bg-[#4f6ef7]/5">
              <p className="text-xs text-[#4f6ef7] font-medium mb-1">Next Action</p>
              <p className="text-sm text-[#e8eaf0]">{job.nextAction}</p>
            </div>
          )}

          <div className="card space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#e8eaf0]">Details</h2>
              <button onClick={() => setEditing(!editing)} className="btn-ghost text-xs">
                {editing ? "Cancel" : "Edit"}
              </button>
            </div>

            {editing ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-[#6b7280] mb-1 block">Status</label>
                    <select className="input" value={form.status ?? job.status} onChange={e => setF("status", e.target.value as JobStatus)}>
                      {["💾 Saved","📤 Applied","📨 Outreach Sent","🔁 Follow-Up Needed","☕ Coffee Chat","📞 Phone Screen","🎯 Interview","🏁 Final Round","🎉 Offer","❌ Rejected","🔒 Closed"].map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[#6b7280] mb-1 block">Fit Score</label>
                    <input type="number" min="0" max="10" step="0.5" className="input" value={form.fitScore ?? job.fitScore} onChange={e => setF("fitScore", parseFloat(e.target.value))} />
                  </div>
                  <div>
                    <label className="text-xs text-[#6b7280] mb-1 block">Role Type</label>
                    <select className="input" value={form.roleType ?? ""} onChange={e => setF("roleType", e.target.value as RoleType)}>
                      <option value="">Select...</option>
                      {ROLE_TYPES.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[#6b7280] mb-1 block">Resume Version</label>
                    <select className="input" value={form.resumeVersion ?? ""} onChange={e => setF("resumeVersion", e.target.value as ResumeVersion)}>
                      <option value="">Select...</option>
                      {RESUME_VERSIONS.map(v => <option key={v}>{v}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs text-[#6b7280] mb-1 block">Follow-Up Date</label>
                    <input type="date" className="input" value={form.followUpDate ?? ""} onChange={e => setF("followUpDate", e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs text-[#6b7280] mb-1 block">Date Applied</label>
                    <input type="date" className="input" value={form.dateApplied ?? ""} onChange={e => setF("dateApplied", e.target.value)} />
                  </div>
                </div>
                <div>
                  <label className="text-xs text-[#6b7280] mb-1 block">Next Action</label>
                  <input className="input" value={form.nextAction ?? ""} onChange={e => setF("nextAction", e.target.value)} />
                </div>
                <div>
                  <label className="text-xs text-[#6b7280] mb-1 block">Notes</label>
                  <textarea className="input h-24 resize-none" value={form.notes ?? ""} onChange={e => setF("notes", e.target.value)} />
                </div>
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="out" checked={form.outreachSent ?? false} onChange={e => setF("outreachSent", e.target.checked)} className="w-4 h-4" />
                  <label htmlFor="out" className="text-sm text-[#e8eaf0]">Outreach sent</label>
                </div>
                <button onClick={save} disabled={saving} className="btn-primary">
                  {saving ? "Saving..." : "Save Changes"}
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-y-3 text-sm">
                {[
                  ["Salary", job.salary || "—"],
                  ["Location", job.location || "—"],
                  ["Visa Friendly", job.visaFriendly || "Unknown"],
                  ["Date Applied", job.dateApplied || "—"],
                  ["Role Type", job.roleType || "—"],
                  ["Resume Version", job.resumeVersion || "—"],
                  ["Outreach Sent", job.outreachSent ? "Yes" : "No"],
                  ["Follow-Up Date", job.followUpDate || "—"],
                  ["Contact 1", job.contact1 || "—"],
                  ["Contact 2", job.contact2 || "—"],
                  ["Contact 3", job.contact3 || "—"],
                ].map(([label, val]) => (
                  <div key={label}>
                    <p className="text-xs text-[#6b7280]">{label}</p>
                    <p className="text-[#e8eaf0]">{val}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {job.notes && (
            <div className="card">
              <p className="text-xs text-[#6b7280] mb-2">Notes / Role Thesis</p>
              <p className="text-sm text-[#e8eaf0] whitespace-pre-wrap">{job.notes}</p>
            </div>
          )}

          {job.applyUrl && (
            <a href={job.applyUrl} target="_blank" rel="noopener noreferrer" className="btn-primary inline-block">
              Open Application →
            </a>
          )}
        </div>
      )}

      {/* Resume Tailorer tab */}
      {tab === "resume" && (
        <div className="space-y-4">
          <div className="card">
            <p className="text-xs text-[#6b7280] mb-2">
              Paste the JD — AI will generate the exact summary, bullets, and skills to swap into your{" "}
              <strong className="text-[#4f6ef7]">{job.resumeVersion || "chosen"}</strong> resume variant.
            </p>
            <textarea
              className="input h-40 resize-none font-mono text-xs mb-3"
              placeholder="Paste full job description here..."
              value={jd}
              onChange={e => setJd(e.target.value)}
            />
            <button onClick={generateResume} disabled={resumeLoading} className="btn-primary">
              {resumeLoading ? "Generating..." : "✏️ Generate Resume Tweaks"}
            </button>
          </div>

          {resumeResult && (
            <div className="space-y-3">
              {/* Summary */}
              <div className="card">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-[#4f6ef7]">Summary (swap this in)</p>
                  <button onClick={() => copy(resumeResult.summary as string, "summary")} className="btn-ghost text-xs py-1">
                    {copied === "summary" ? "Copied!" : "Copy"}
                  </button>
                </div>
                <p className="text-sm text-[#e8eaf0]">{resumeResult.summary as string}</p>
              </div>

              {/* Top skills */}
              <div className="card">
                <p className="text-xs font-semibold text-[#4f6ef7] mb-2">Top Skills (reorder yours to match)</p>
                <div className="flex flex-wrap gap-2">
                  {(resumeResult.topSkills as string[]).map((s: string) => (
                    <span key={s} className="badge bg-[#2a2d3a] text-[#e8eaf0]">{s}</span>
                  ))}
                </div>
              </div>

              {/* Fox bullets */}
              <div className="card">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-[#4f6ef7]">Fox / OutKick Bullets</p>
                  <button onClick={() => copy((resumeResult.foxBullets as string[]).join("\n"), "fox")} className="btn-ghost text-xs py-1">
                    {copied === "fox" ? "Copied!" : "Copy"}
                  </button>
                </div>
                {(resumeResult.foxBullets as string[]).map((b: string, i: number) => (
                  <p key={i} className="text-sm text-[#e8eaf0] mb-1">· {b}</p>
                ))}
              </div>

              {/* Leaf bullets */}
              <div className="card">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-[#4f6ef7]">Leaf Home Bullets</p>
                  <button onClick={() => copy((resumeResult.leafBullets as string[]).join("\n"), "leaf")} className="btn-ghost text-xs py-1">
                    {copied === "leaf" ? "Copied!" : "Copy"}
                  </button>
                </div>
                {(resumeResult.leafBullets as string[]).map((b: string, i: number) => (
                  <p key={i} className="text-sm text-[#e8eaf0] mb-1">· {b}</p>
                ))}
              </div>

              {/* Portfolio note */}
              <div className="card bg-[#4f6ef7]/5 border-[#4f6ef7]/20">
                <p className="text-xs font-semibold text-[#4f6ef7] mb-1">Portfolio / Case Study Note</p>
                <p className="text-sm text-[#e8eaf0]">{resumeResult.portfolioNote as string}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Email Drafter tab */}
      {tab === "email" && (
        <div className="space-y-4">
          <div className="card space-y-4">
            <p className="text-xs text-[#6b7280]">
              Fill in the contact details — AI drafts the right message for their role + includes a follow-up.
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-[#6b7280] mb-1 block">Contact Name *</label>
                <input className="input" placeholder="Jane Smith" value={emailForm.contactName} onChange={e => setEmailForm(p => ({ ...p, contactName: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-[#6b7280] mb-1 block">Title</label>
                <input className="input" placeholder="Senior Recruiter" value={emailForm.contactTitle} onChange={e => setEmailForm(p => ({ ...p, contactTitle: e.target.value }))} />
              </div>
              <div>
                <label className="text-xs text-[#6b7280] mb-1 block">Contact Type</label>
                <select className="input" value={emailForm.contactType} onChange={e => setEmailForm(p => ({ ...p, contactType: e.target.value }))}>
                  {["Recruiter", "Hiring Manager", "Team Member", "Warm Contact", "Alumni"].map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2 mt-5">
                <input type="checkbox" id="applied" checked={emailForm.applied} onChange={e => setEmailForm(p => ({ ...p, applied: e.target.checked }))} className="w-4 h-4" />
                <label htmlFor="applied" className="text-sm text-[#e8eaf0]">Already applied</label>
              </div>
            </div>
            <button onClick={generateEmail} disabled={emailLoading} className="btn-primary">
              {emailLoading ? "Drafting..." : "📧 Draft Message"}
            </button>
          </div>

          {emailResult && (
            <div className="space-y-3">
              <div className="card">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-[#4f6ef7]">Initial Message</p>
                  <button onClick={() => copy(emailResult.message, "msg")} className="btn-ghost text-xs py-1">
                    {copied === "msg" ? "Copied!" : "Copy"}
                  </button>
                </div>
                <p className="text-sm text-[#e8eaf0] whitespace-pre-wrap">{emailResult.message}</p>
              </div>
              <div className="card">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-semibold text-[#6b7280]">Follow-Up (send if no reply in 4 days)</p>
                  <button onClick={() => copy(emailResult.followUpMessage, "fu")} className="btn-ghost text-xs py-1">
                    {copied === "fu" ? "Copied!" : "Copy"}
                  </button>
                </div>
                <p className="text-sm text-[#e8eaf0] whitespace-pre-wrap">{emailResult.followUpMessage}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
