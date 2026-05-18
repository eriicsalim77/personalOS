import { google } from "googleapis";
import { Job, Contact, JobStatus, RoleType, ResumeVersion, ContactType, ResponseStatus } from "./types";

const SPREADSHEET_ID = process.env.GOOGLE_SHEET_ID!;

// Jobs sheet column order (matches Eric's existing tracker + extended columns)
const JOB_COLS = [
  "id", "company", "roleTitle", "fitScore", "salary", "applyUrl",
  "dateApplied", "status", "notes",
  // extended
  "roleType", "location", "visaFriendly", "resumeVersion",
  "contact1", "contact2", "contact3",
  "outreachSent", "followUpDate", "nextAction",
];

const CONTACT_COLS = [
  "id", "name", "title", "company", "linkedinUrl", "contactType",
  "relatedJobId", "relatedJobTitle", "messageType", "messageSentDate",
  "responseStatus", "responseDate", "followUpDate",
  "followUpSent", "thankYouSent", "notes",
];

function getAuth() {
  const credentials = JSON.parse(process.env.GOOGLE_SERVICE_ACCOUNT_JSON!);
  return new google.auth.GoogleAuth({
    credentials,
    scopes: ["https://www.googleapis.com/auth/spreadsheets"],
  });
}

async function getSheetsClient() {
  const auth = getAuth();
  return google.sheets({ version: "v4", auth });
}

function rowToJob(row: string[], index: number): Job {
  const get = (i: number) => row[i] ?? "";
  return {
    id: get(0) || String(index + 1),
    company: get(1),
    roleTitle: get(2),
    fitScore: parseFloat(get(3)) || 0,
    salary: get(4),
    applyUrl: get(5),
    dateApplied: get(6),
    status: (get(7) as JobStatus) || "💾 Saved",
    notes: get(8),
    roleType: (get(9) as RoleType) || "",
    location: get(10),
    visaFriendly: (get(11) as Job["visaFriendly"]) || "",
    resumeVersion: (get(12) as ResumeVersion) || "",
    contact1: get(13),
    contact2: get(14),
    contact3: get(15),
    outreachSent: get(16) === "TRUE" || get(16) === "Yes",
    followUpDate: get(17),
    nextAction: get(18),
  };
}

function jobToRow(job: Partial<Job>): string[] {
  return [
    job.id ?? "",
    job.company ?? "",
    job.roleTitle ?? "",
    String(job.fitScore ?? ""),
    job.salary ?? "",
    job.applyUrl ?? "",
    job.dateApplied ?? "",
    job.status ?? "💾 Saved",
    job.notes ?? "",
    job.roleType ?? "",
    job.location ?? "",
    job.visaFriendly ?? "",
    job.resumeVersion ?? "",
    job.contact1 ?? "",
    job.contact2 ?? "",
    job.contact3 ?? "",
    job.outreachSent ? "TRUE" : "FALSE",
    job.followUpDate ?? "",
    job.nextAction ?? "",
  ];
}

function rowToContact(row: string[], index: number): Contact {
  const get = (i: number) => row[i] ?? "";
  return {
    id: get(0) || String(index + 1),
    name: get(1),
    title: get(2),
    company: get(3),
    linkedinUrl: get(4),
    contactType: (get(5) as ContactType) || "Team Member",
    relatedJobId: get(6),
    relatedJobTitle: get(7),
    messageType: get(8),
    messageSentDate: get(9),
    responseStatus: (get(10) as ResponseStatus) || "Pending",
    responseDate: get(11),
    followUpDate: get(12),
    followUpSent: get(13) === "TRUE" || get(13) === "Yes",
    thankYouSent: get(14) === "TRUE" || get(14) === "Yes",
    notes: get(15),
  };
}

function contactToRow(c: Partial<Contact>): string[] {
  return [
    c.id ?? "",
    c.name ?? "",
    c.title ?? "",
    c.company ?? "",
    c.linkedinUrl ?? "",
    c.contactType ?? "",
    c.relatedJobId ?? "",
    c.relatedJobTitle ?? "",
    c.messageType ?? "",
    c.messageSentDate ?? "",
    c.responseStatus ?? "Pending",
    c.responseDate ?? "",
    c.followUpDate ?? "",
    c.followUpSent ? "TRUE" : "FALSE",
    c.thankYouSent ? "TRUE" : "FALSE",
    c.notes ?? "",
  ];
}

// Ensure headers exist on both sheets
async function ensureHeaders(sheets: ReturnType<typeof google.sheets>) {
  const jobHeaders = [
    "#", "COMPANY", "ROLE TITLE", "FIT /10", "SALARY", "SOURCE / APPLY URL",
    "DATE APPLIED", "STATUS", "NOTES",
    "ROLE TYPE", "LOCATION", "VISA FRIENDLY", "RESUME VERSION",
    "CONTACT 1", "CONTACT 2", "CONTACT 3",
    "OUTREACH SENT", "FOLLOW-UP DATE", "NEXT ACTION",
  ];

  const contactHeaders = [
    "ID", "NAME", "TITLE", "COMPANY", "LINKEDIN URL", "CONTACT TYPE",
    "RELATED JOB ID", "RELATED JOB TITLE", "MESSAGE TYPE", "MESSAGE SENT DATE",
    "RESPONSE STATUS", "RESPONSE DATE", "FOLLOW-UP DATE",
    "FOLLOW-UP SENT", "THANK YOU SENT", "NOTES",
  ];

  try {
    // Check if Contacts sheet exists, create if not
    const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
    const sheetNames = meta.data.sheets?.map(s => s.properties?.title) ?? [];

    if (!sheetNames.includes("Contacts")) {
      await sheets.spreadsheets.batchUpdate({
        spreadsheetId: SPREADSHEET_ID,
        requestBody: {
          requests: [{
            addSheet: { properties: { title: "Contacts" } }
          }]
        }
      });
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: "Contacts!A1",
        valueInputOption: "RAW",
        requestBody: { values: [contactHeaders] },
      });
    }

    // Update Jobs sheet header row to include extended columns if missing
    const headerRow = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "Sheet1!A1:S1",
    });
    const existing = headerRow.data.values?.[0] ?? [];
    if (existing.length < jobHeaders.length) {
      await sheets.spreadsheets.values.update({
        spreadsheetId: SPREADSHEET_ID,
        range: "Sheet1!A1",
        valueInputOption: "RAW",
        requestBody: { values: [jobHeaders] },
      });
    }
  } catch {
    // Sheet may use different tab name — proceed anyway
  }
}

// ── JOBS ──────────────────────────────────────────────────────────────────────

export async function getJobs(): Promise<Job[]> {
  const sheets = await getSheetsClient();
  await ensureHeaders(sheets);

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "Sheet1!A2:S",
  });

  const rows = res.data.values ?? [];
  return rows
    .filter(row => row[1]) // skip empty rows (no company)
    .map((row, i) => rowToJob(row as string[], i));
}

export async function getJob(id: string): Promise<Job | null> {
  const jobs = await getJobs();
  return jobs.find(j => j.id === id) ?? null;
}

export async function createJob(job: Omit<Job, "id">): Promise<Job> {
  const sheets = await getSheetsClient();
  const existing = await getJobs();
  const nextId = String(existing.length + 1);
  const newJob: Job = { ...job, id: nextId };

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "Sheet1!A:S",
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [jobToRow(newJob)] },
  });

  return newJob;
}

export async function updateJob(id: string, updates: Partial<Job>): Promise<Job | null> {
  const sheets = await getSheetsClient();
  const jobs = await getJobs();
  const rowIndex = jobs.findIndex(j => j.id === id);
  if (rowIndex === -1) return null;

  const updated = { ...jobs[rowIndex], ...updates };
  const sheetRow = rowIndex + 2; // +1 for 0-index, +1 for header row

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `Sheet1!A${sheetRow}:S${sheetRow}`,
    valueInputOption: "RAW",
    requestBody: { values: [jobToRow(updated)] },
  });

  return updated;
}

// ── CONTACTS ──────────────────────────────────────────────────────────────────

export async function getContacts(): Promise<Contact[]> {
  const sheets = await getSheetsClient();

  try {
    const res = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: "Contacts!A2:P",
    });
    const rows = res.data.values ?? [];
    return rows
      .filter(row => row[1])
      .map((row, i) => rowToContact(row as string[], i));
  } catch {
    return [];
  }
}

export async function createContact(contact: Omit<Contact, "id">): Promise<Contact> {
  const sheets = await getSheetsClient();
  const existing = await getContacts();
  const nextId = String(existing.length + 1);
  const newContact: Contact = { ...contact, id: nextId };

  await sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "Contacts!A:P",
    valueInputOption: "RAW",
    insertDataOption: "INSERT_ROWS",
    requestBody: { values: [contactToRow(newContact)] },
  });

  return newContact;
}

export async function updateContact(id: string, updates: Partial<Contact>): Promise<Contact | null> {
  const sheets = await getSheetsClient();
  const contacts = await getContacts();
  const rowIndex = contacts.findIndex(c => c.id === id);
  if (rowIndex === -1) return null;

  const updated = { ...contacts[rowIndex], ...updates };
  const sheetRow = rowIndex + 2;

  await sheets.spreadsheets.values.update({
    spreadsheetId: SPREADSHEET_ID,
    range: `Contacts!A${sheetRow}:P${sheetRow}`,
    valueInputOption: "RAW",
    requestBody: { values: [contactToRow(updated)] },
  });

  return updated;
}

// Unused but exported for potential future use
export { JOB_COLS, CONTACT_COLS };
