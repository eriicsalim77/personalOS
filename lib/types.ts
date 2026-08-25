export type JobStatus =
  | "💾 Saved"
  | "📤 Applied"
  | "📨 Outreach Sent"
  | "🔁 Follow-Up Needed"
  | "☕ Coffee Chat"
  | "📞 Phone Screen"
  | "🎯 Interview"
  | "🏁 Final Round"
  | "🎉 Offer"
  | "❌ Rejected"
  | "🔒 Closed";

export type RoleType =
  | "Growth Analytics"
  | "Paid Social / Performance"
  | "Marketing Analytics"
  | "Sales Strategy / GTM"
  | "Revenue / Biz Ops"
  | "Partnerships / CS Strategy"
  | "Product / AI Operator";

export type ResumeVersion =
  | "Growth / Paid Media"
  | "Analytics / Strategy"
  | "GTM / Partnerships"
  | "Product / AI Operator";

export type ContactType =
  | "Recruiter"
  | "Hiring Manager"
  | "Team Member"
  | "Warm Contact"
  | "Alumni";

export type ResponseStatus = "Pending" | "Responded" | "No Response";

export interface Job {
  id: string;             // row number as string
  company: string;
  roleTitle: string;
  fitScore: number;
  salary: string;
  applyUrl: string;
  dateApplied: string;
  status: JobStatus;
  notes: string;
  // Extended fields
  roleType: RoleType | "";
  location: string;
  visaFriendly: "Yes" | "No" | "Unknown" | "";
  resumeVersion: ResumeVersion | "";
  contact1: string;
  contact2: string;
  contact3: string;
  outreachSent: boolean;
  followUpDate: string;
  nextAction: string;
}

export interface Contact {
  id: string;
  name: string;
  title: string;
  company: string;
  linkedinUrl: string;
  contactType: ContactType;
  relatedJobId: string;
  relatedJobTitle: string;
  messageType: string;
  messageSentDate: string;
  responseStatus: ResponseStatus;
  responseDate: string;
  followUpDate: string;
  followUpSent: boolean;
  thankYouSent: boolean;
  notes: string;
}

export interface AIScoreResult {
  total: number;
  breakdown: {
    roleAlignment: { score: number; reason: string };
    companyValue: { score: number; reason: string };
    salary: { score: number; reason: string };
    visaTiming: { score: number; reason: string };
    warmContact: { score: number; reason: string };
  };
  recommendedArchetype: ResumeVersion;
  roleTesis: string[];
  decision: "Go hard" | "Apply quickly" | "Skip";
  decisionReason: string;
}

export type SignalFit = "High" | "Medium" | "Low";

export interface SignalPersona {
  title: string;
  seniority: string;
  whyThem: string;
}

export interface SignalAccount {
  company: string;
  domain: string;
  industry: string;
  hqLocation: string;
  employees: string;
  fitScore: number;
  fitTier: SignalFit;
  fitReason: string;
  buyingSignals: string[];
  sourceUrls: string[];
  persona: SignalPersona;
  reasonNowHook: string;
  firstTouchDraft: string;
  confidence: "High" | "Medium" | "Low";
  needsVerification: string[];
}

export interface SignalSearchResult {
  icpSummary: string;
  accounts: SignalAccount[];
  sourceMode?: "exa" | "claude-only";
  groundedSourceCount?: number;
}

export interface WeeklyStats {
  applied: number;
  outreachSent: number;
  followUps: number;
  replies: number;
  interviews: number;
  topRoleType: string;
}
