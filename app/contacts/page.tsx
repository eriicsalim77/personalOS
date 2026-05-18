"use client";

import { useEffect, useState } from "react";
import { Contact, ContactType, ResponseStatus } from "@/lib/types";

const RESPONSE_COLOR: Record<ResponseStatus, string> = {
  Pending: "bg-yellow-900/40 text-yellow-300",
  Responded: "bg-green-900/40 text-green-300",
  "No Response": "bg-red-900/30 text-red-400",
};

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

function daysSince(date: string) {
  if (!date) return null;
  const diff = Date.now() - new Date(date).getTime();
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}

const CONTACT_TYPES: ContactType[] = ["Recruiter", "Hiring Manager", "Team Member", "Warm Contact", "Alumni"];

const BLANK_CONTACT: Omit<Contact, "id"> = {
  name: "", title: "", company: "", linkedinUrl: "", contactType: "Recruiter",
  relatedJobId: "", relatedJobTitle: "", messageType: "",
  messageSentDate: "", responseStatus: "Pending", responseDate: "",
  followUpDate: "", followUpSent: false, thankYouSent: false, notes: "",
};

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>("all");
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState<Omit<Contact, "id">>({ ...BLANK_CONTACT });
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState<string | null>(null);
  const [followUpDraft, setFollowUpDraft] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/contacts").then(r => r.json()).then(data => {
      setContacts(Array.isArray(data) ? data : []);
      setLoading(false);
    });
  }, []);

  function setF(field: keyof Omit<Contact, "id">, value: unknown) {
    setForm(prev => ({ ...prev, [field]: value }));
  }

  async function addContact() {
    setSaving(true);
    const res = await fetch("/api/contacts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const created: Contact = await res.json();
    setContacts(prev => [...prev, created]);
    setForm({ ...BLANK_CONTACT });
    setShowAdd(false);
    setSaving(false);
  }

  async function updateContact(id: string, updates: Partial<Contact>) {
    const res = await fetch("/api/contacts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, ...updates }),
    });
    const updated: Contact = await res.json();
    setContacts(prev => prev.map(c => c.id === id ? updated : c));
  }

  async function generateFollowUp(contact: Contact) {
    setGenerating(contact.id);
    const days = daysSince(contact.messageSentDate) ?? 4;
    const res = await fetch("/api/ai/followup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contactName: contact.name,
        company: contact.company,
        role: contact.relatedJobTitle,
        contactType: contact.contactType,
        daysSinceOutreach: days,
        previousMessage: contact.messageType,
      }),
    });
    const data = await res.json();
    setFollowUpDraft(prev => ({ ...prev, [contact.id]: data.message }));
    setGenerating(null);
  }

  function copy(text: string) {
    navigator.clipboard.writeText(text);
  }

  const followUpsDue = contacts.filter(c =>
    c.followUpDate && c.followUpDate <= todayStr() && !c.followUpSent && c.responseStatus === "Pending"
  );

  const filtered = contacts.filter(c => {
    if (filter === "followup") return c.followUpDate && c.followUpDate <= todayStr() && !c.followUpSent;
    if (filter === "pending") return c.responseStatus === "Pending";
    if (filter === "responded") return c.responseStatus === "Responded";
    if (filter === "thankyou") return c.responseStatus === "Responded" && !c.thankYouSent;
    return true;
  });

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-[#e8eaf0]">Contacts</h1>
          <p className="text-sm text-[#6b7280]">{contacts.length} contacts · {followUpsDue.length} follow-ups due</p>
        </div>
        <button onClick={() => setShowAdd(!showAdd)} className="btn-primary">+ Add Contact</button>
      </div>

      {/* Alert: follow-ups due */}
      {followUpsDue.length > 0 && (
        <div className="card border-yellow-500/30 bg-yellow-900/10">
          <p className="text-sm font-semibold text-yellow-400 mb-1">
            ⚡ {followUpsDue.length} follow-up{followUpsDue.length > 1 ? "s" : ""} due today
          </p>
          <p className="text-xs text-[#6b7280]">Use the AI Follow-Up button to generate each message.</p>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: "All" },
          { key: "followup", label: "⚡ Follow-Up Due" },
          { key: "pending", label: "⏳ Pending Reply" },
          { key: "responded", label: "✅ Responded" },
          { key: "thankyou", label: "🙏 Need Thank-You" },
        ].map(f => (
          <button
            key={f.key}
            onClick={() => setFilter(f.key)}
            className={`px-3 py-1.5 text-xs rounded-lg transition-colors ${filter === f.key ? "bg-[#4f6ef7] text-white" : "btn-ghost"}`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Add contact form */}
      {showAdd && (
        <div className="card space-y-4 border-[#4f6ef7]/30">
          <h2 className="text-sm font-semibold text-[#e8eaf0]">Add Contact</h2>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-[#6b7280] mb-1 block">Name *</label>
              <input className="input" placeholder="Jane Smith" value={form.name} onChange={e => setF("name", e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#6b7280] mb-1 block">Title</label>
              <input className="input" placeholder="Senior Recruiter" value={form.title} onChange={e => setF("title", e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#6b7280] mb-1 block">Company *</label>
              <input className="input" placeholder="Rippling" value={form.company} onChange={e => setF("company", e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#6b7280] mb-1 block">Contact Type</label>
              <select className="input" value={form.contactType} onChange={e => setF("contactType", e.target.value as ContactType)}>
                {CONTACT_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-[#6b7280] mb-1 block">LinkedIn URL</label>
              <input className="input" placeholder="https://linkedin.com/in/..." value={form.linkedinUrl} onChange={e => setF("linkedinUrl", e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#6b7280] mb-1 block">Related Job Title</label>
              <input className="input" placeholder="Paid Social Growth Analyst" value={form.relatedJobTitle} onChange={e => setF("relatedJobTitle", e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#6b7280] mb-1 block">Message Sent Date</label>
              <input type="date" className="input" value={form.messageSentDate} onChange={e => setF("messageSentDate", e.target.value)} />
            </div>
            <div>
              <label className="text-xs text-[#6b7280] mb-1 block">Follow-Up Date</label>
              <input type="date" className="input" value={form.followUpDate} onChange={e => setF("followUpDate", e.target.value)} />
            </div>
            <div className="col-span-2">
              <label className="text-xs text-[#6b7280] mb-1 block">Message Sent (for follow-up context)</label>
              <textarea className="input h-16 resize-none text-xs" placeholder="Paste or summarize the message you sent..." value={form.messageType} onChange={e => setF("messageType", e.target.value)} />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={addContact} disabled={saving} className="btn-primary">
              {saving ? "Saving..." : "Add Contact"}
            </button>
            <button onClick={() => setShowAdd(false)} className="btn-ghost">Cancel</button>
          </div>
        </div>
      )}

      {/* Contacts list */}
      {loading ? (
        <div className="text-center py-16 text-[#6b7280]">Loading contacts...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-[#6b7280] text-sm">
          No contacts here yet. <button onClick={() => setShowAdd(true)} className="text-[#4f6ef7] hover:underline">Add one →</button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map(contact => {
            const days = daysSince(contact.messageSentDate);
            const followUpOverdue = contact.followUpDate && contact.followUpDate <= todayStr() && !contact.followUpSent && contact.responseStatus === "Pending";
            return (
              <div key={contact.id} className={`card ${followUpOverdue ? "border-yellow-500/30" : ""}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-[#e8eaf0]">{contact.name}</span>
                      {contact.title && <span className="text-xs text-[#6b7280]">{contact.title}</span>}
                      <span className="badge bg-[#2a2d3a] text-[#6b7280]">{contact.contactType}</span>
                      <span className={`badge ${RESPONSE_COLOR[contact.responseStatus]}`}>
                        {contact.responseStatus}
                      </span>
                    </div>
                    <p className="text-xs text-[#6b7280] mt-1">
                      {contact.company}
                      {contact.relatedJobTitle && ` · ${contact.relatedJobTitle}`}
                    </p>
                    {days !== null && (
                      <p className="text-xs text-[#6b7280] mt-1">
                        Messaged {days === 0 ? "today" : `${days}d ago`}
                        {contact.followUpDate && ` · Follow-up: ${contact.followUpDate}`}
                      </p>
                    )}
                  </div>
                  <div className="flex gap-2 ml-3">
                    {contact.linkedinUrl && (
                      <a href={contact.linkedinUrl} target="_blank" rel="noopener noreferrer" className="btn-ghost text-xs py-1">
                        LinkedIn →
                      </a>
                    )}
                  </div>
                </div>

                {/* Follow-up section */}
                {followUpOverdue && (
                  <div className="mt-3 pt-3 border-t border-[#2a2d3a]">
                    {followUpDraft[contact.id] ? (
                      <div className="bg-[#0f1117] rounded-lg p-3 space-y-2">
                        <p className="text-xs font-medium text-yellow-400">AI Follow-Up Draft</p>
                        <p className="text-xs text-[#e8eaf0] whitespace-pre-wrap">{followUpDraft[contact.id]}</p>
                        <div className="flex gap-2">
                          <button onClick={() => copy(followUpDraft[contact.id])} className="btn-ghost text-xs py-1">Copy</button>
                          <button
                            onClick={() => updateContact(contact.id, { followUpSent: true })}
                            className="btn-primary text-xs py-1"
                          >
                            Mark Sent
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        onClick={() => generateFollowUp(contact)}
                        disabled={generating === contact.id}
                        className="btn-primary text-xs"
                      >
                        {generating === contact.id ? "Generating..." : "⚡ Generate Follow-Up"}
                      </button>
                    )}
                  </div>
                )}

                {/* Status updaters */}
                <div className="flex gap-2 mt-3 flex-wrap">
                  {contact.responseStatus === "Pending" && (
                    <button
                      onClick={() => updateContact(contact.id, { responseStatus: "Responded", responseDate: todayStr() })}
                      className="btn-ghost text-xs py-1 text-green-400 hover:text-green-300"
                    >
                      ✅ Mark Responded
                    </button>
                  )}
                  {contact.responseStatus === "Responded" && !contact.thankYouSent && (
                    <button
                      onClick={() => updateContact(contact.id, { thankYouSent: true })}
                      className="btn-ghost text-xs py-1 text-blue-400 hover:text-blue-300"
                    >
                      🙏 Mark Thank-You Sent
                    </button>
                  )}
                  {contact.responseStatus === "Pending" && !contact.followUpSent && (
                    <button
                      onClick={() => updateContact(contact.id, { followUpSent: true })}
                      className="btn-ghost text-xs py-1"
                    >
                      Mark Follow-Up Sent
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
