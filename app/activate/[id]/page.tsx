"use client";

import { use, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useHasHydrated, useStore } from "@/lib/store";

type SendResult = {
  ok: boolean;
  simulated?: boolean;
  note?: string;
  error?: string;
  authorization_url?: string;
};

export default function ActivatePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();

  const profile = useStore((s) => s.profile);
  const connections = useStore((s) => s.connections);
  const outreach = useStore((s) => s.outreach);
  const upsertOutreach = useStore((s) => s.upsertOutreach);
  const updateOutreachStatus = useStore((s) => s.updateOutreachStatus);
  const hydrated = useHasHydrated();

  const connection = useMemo(
    () => connections.find((c) => c.id === id) ?? null,
    [connections, id]
  );
  const existing = useMemo(
    () => outreach.find((o) => o.connectionId === id) ?? null,
    [outreach, id]
  );

  const [draft, setDraft] = useState<string>(existing?.draft ?? "");
  const [emailTo, setEmailTo] = useState<string>(connection?.email ?? "");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState<SendResult | null>(null);

  useEffect(() => {
    if (hydrated && !profile) router.replace("/");
  }, [hydrated, profile, router]);

  useEffect(() => {
    if (!connection || !profile) return;
    setEmailTo(connection.email ?? "");
    if (existing?.draft) {
      setDraft(existing.draft);
      return;
    }
    let cancelled = false;
    const generate = async () => {
      setLoading(true);
      try {
        const resp = await fetch("/api/ai/draft", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profile, connection }),
        });
        const data = (await resp.json()) as { draft?: string };
        if (cancelled) return;
        const d = data.draft ?? "";
        setDraft(d);
        upsertOutreach({
          connectionId: connection.id,
          draft: d,
          status: "draft",
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    generate();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection?.id]);

  if (!hydrated || !profile) return null;
  if (!connection) {
    return (
      <div className="max-w-2xl mx-auto">
        <p className="text-sm text-[#6b6b6b] mb-4">
          Connection not found.
        </p>
        <Link href="/rank" className="btn-secondary">
          ← Back to network
        </Link>
      </div>
    );
  }

  const saveDraft = () => {
    upsertOutreach({
      connectionId: connection.id,
      draft,
      status: "draft",
    });
  };

  const regenerate = async () => {
    setLoading(true);
    try {
      const resp = await fetch("/api/ai/draft", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile, connection }),
      });
      const data = (await resp.json()) as { draft?: string };
      const d = data.draft ?? "";
      setDraft(d);
      upsertOutreach({
        connectionId: connection.id,
        draft: d,
        status: "draft",
      });
    } finally {
      setLoading(false);
    }
  };

  const send = async () => {
    if (!emailTo) {
      setSendResult({
        ok: false,
        error: "Add a recipient email address to send.",
      });
      return;
    }
    setSending(true);
    setSendResult(null);
    try {
      const subject = `Hey from ${profile.name.split(" ")[0]}`;
      const resp = await fetch("/api/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: emailTo, subject, body: draft }),
      });
      const data = (await resp.json()) as SendResult;
      setSendResult(data);
      if (data.ok) {
        updateOutreachStatus(connection.id, "sent", {
          draft,
          sentAt: new Date().toISOString(),
        });
        // Simulated reply timer for demo continuity if Gmail read-back
        // isn't wired. Only for the flagged demo contact.
        if (connection.id === "c1") {
          setTimeout(() => {
            simulateReply(connection.id);
          }, 8000);
        }
      }
    } catch (e) {
      setSendResult({ ok: false, error: e instanceof Error ? e.message : "send failed" });
    } finally {
      setSending(false);
    }
  };

  const simulateReply = (connectionId: string) => {
    const reply = `Hey! Great timing — my roommate is moving out end of August and we're looking to fill her room in the Mission (Valencia & 21st). It's a 2BR flat, rent is $1350 for her room, sunny, close to BART. We're pretty low-key. Want to come see it next week?

— Maya`;
    updateOutreachStatus(connectionId, "replied", {
      reply,
      repliedAt: new Date().toISOString(),
    });
  };

  const isConnector = connection.type === "connector";

  return (
    <div className="max-w-2xl mx-auto">
      <Link href="/rank" className="text-sm text-[#6b6b6b] hover:text-[#1a1a1a]">
        ← Back to network
      </Link>

      <div className="mt-4 mb-6 flex items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-[#f5f5f0] flex items-center justify-center text-2xl">
          {isConnector ? "🔗" : "🏠"}
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            {connection.firstName} {connection.lastName}
          </h1>
          <p className="text-sm text-[#6b6b6b]">
            {connection.position}
            {connection.company ? ` · ${connection.company}` : ""}
          </p>
          <p className="text-xs text-[#6b6b6b] mt-0.5">
            {isConnector
              ? `${connection.sfConnectionCount} SF connections`
              : `${connection.neighborhood ?? "—"}, ${connection.city ?? "—"}`}
            {" · "}fit {connection.relevanceScore || "—"}
          </p>
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="label mb-0">Send to</label>
            <button
              className="text-xs text-[#ea580c] hover:underline"
              onClick={regenerate}
              disabled={loading || sending}
            >
              {loading ? "Drafting…" : "Regenerate draft"}
            </button>
          </div>
          <input
            className="input"
            type="email"
            value={emailTo}
            onChange={(e) => setEmailTo(e.target.value)}
            placeholder="name@example.com"
          />
        </div>

        <div>
          <label className="label">Message</label>
          <textarea
            className="input min-h-[240px] font-normal leading-relaxed"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={saveDraft}
            placeholder={loading ? "Drafting…" : ""}
          />
        </div>

        {sendResult && (
          <div
            className={`rounded-lg p-3 text-sm ${
              sendResult.ok
                ? "bg-[#f0fdf4] text-[#166534] border border-[#bbf7d0]"
                : "bg-[#fef2f2] text-[#991b1b] border border-[#fecaca]"
            }`}
          >
            {sendResult.ok && sendResult.simulated && (
              <>
                <p className="font-semibold">Simulated send.</p>
                <p className="text-xs mt-1">{sendResult.note}</p>
              </>
            )}
            {sendResult.ok && !sendResult.simulated && (
              <p className="font-semibold">Sent! 📬</p>
            )}
            {!sendResult.ok && (
              <>
                <p className="font-semibold">Could not send.</p>
                <p className="text-xs mt-1">{sendResult.error}</p>
                {sendResult.authorization_url && (
                  <a
                    className="text-xs underline mt-1 inline-block"
                    href={sendResult.authorization_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Authorize Gmail with Arcade →
                  </a>
                )}
              </>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-2">
          <Link href="/track" className="btn-ghost">
            View outreach →
          </Link>
          <div className="flex gap-2">
            <button className="btn-secondary" onClick={saveDraft}>
              Save draft
            </button>
            <button
              className="btn-primary"
              onClick={send}
              disabled={sending || !draft.trim()}
            >
              {sending ? "Sending…" : "Send email"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
