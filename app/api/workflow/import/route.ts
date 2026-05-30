import { NextRequest, NextResponse } from "next/server";
import { createJob } from "@/lib/sheets";
import { Job, WorkflowJob } from "@/lib/types";

function archetypeToRoleType(archetype: string): Job["roleType"] {
  const map: Record<string, Job["roleType"]> = {
    "Growth / Paid Media": "Paid Social / Performance",
    "Analytics / Strategy": "Marketing Analytics",
    "GTM / Partnerships": "Partnerships / CS Strategy",
    "Product / AI Operator": "Product / AI Operator",
  };
  return map[archetype] ?? "";
}

function decisionToNextAction(decision: string): string {
  if (decision === "Go hard") return "Apply immediately + outreach";
  if (decision === "Apply quickly") return "Apply this week";
  return "Review before applying";
}

export async function POST(req: NextRequest) {
  try {
    const { jobs }: { jobs: WorkflowJob[] } = await req.json();

    let imported = 0;
    for (const job of jobs) {
      await createJob({
        company: job.company,
        roleTitle: job.title,
        fitScore: job.fitScore,
        salary: job.salary,
        applyUrl: job.applyUrl,
        dateApplied: "",
        status: "💾 Saved",
        notes: job.scoreReason,
        roleType: archetypeToRoleType(job.recommendedArchetype),
        location: job.location,
        visaFriendly: "Unknown",
        resumeVersion: job.recommendedArchetype as Job["resumeVersion"],
        contact1: "",
        contact2: "",
        contact3: "",
        outreachSent: false,
        followUpDate: "",
        nextAction: decisionToNextAction(job.decision),
      });
      imported++;
    }

    return NextResponse.json({ imported });
  } catch (err) {
    console.error("Import error:", err);
    return NextResponse.json({ error: "Import failed" }, { status: 500 });
  }
}
