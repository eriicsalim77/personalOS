import { NextRequest, NextResponse } from "next/server";
import { createJob } from "@/lib/sheets";
import { SignalAccount, Job } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const { account, icpSummary } = (await req.json()) as {
      account: SignalAccount;
      icpSummary?: string;
    };

    if (!account?.company) {
      return NextResponse.json({ error: "account.company required" }, { status: 400 });
    }

    const notesParts = [
      icpSummary ? `ICP: ${icpSummary}` : null,
      `Fit reason: ${account.fitReason}`,
      account.buyingSignals.length ? `Signals: ${account.buyingSignals.join(" | ")}` : null,
      `Reason now: ${account.reasonNowHook}`,
      account.sourceUrls.length ? `Sources: ${account.sourceUrls.join(" | ")}` : null,
      account.needsVerification.length
        ? `Verify: ${account.needsVerification.join(" | ")}`
        : null,
      `\n— Cold opener draft —\n${account.firstTouchDraft}`,
    ].filter(Boolean);

    const applyUrl = account.sourceUrls[0] || (account.domain ? `https://${account.domain}` : "");

    const jobPayload: Omit<Job, "id"> = {
      company: account.company,
      roleTitle: account.persona.title || "GTM contact",
      // Sheet stores fit as /10; SignalAccount is /100 → scale down.
      fitScore: Math.round((account.fitScore / 10) * 10) / 10,
      salary: "",
      applyUrl,
      dateApplied: "",
      status: "💾 Saved",
      notes: notesParts.join("\n"),
      roleType: "Sales Strategy / GTM",
      location: account.hqLocation,
      visaFriendly: "Unknown",
      resumeVersion: "GTM / Partnerships",
      contact1: "",
      contact2: "",
      contact3: "",
      outreachSent: false,
      followUpDate: "",
      nextAction: "Signal Search: send first-touch draft",
    };

    const job = await createJob(jobPayload);
    return NextResponse.json(job, { status: 201 });
  } catch (err) {
    console.error("save-to-jobs error:", err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save" },
      { status: 500 }
    );
  }
}
