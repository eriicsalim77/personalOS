import { NextRequest, NextResponse } from "next/server";
import { getContacts, createContact, updateContact } from "@/lib/sheets";
import { Contact } from "@/lib/types";

export async function GET() {
  try {
    const contacts = await getContacts();
    return NextResponse.json(contacts);
  } catch (err) {
    console.error("GET /api/contacts error:", err);
    return NextResponse.json({ error: "Failed to fetch contacts" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const contact = await createContact(body as Omit<Contact, "id">);
    return NextResponse.json(contact, { status: 201 });
  } catch (err) {
    console.error("POST /api/contacts error:", err);
    return NextResponse.json({ error: "Failed to create contact" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const { id, ...updates } = await req.json();
    const contact = await updateContact(id, updates as Partial<Contact>);
    if (!contact) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json(contact);
  } catch (err) {
    console.error("PATCH /api/contacts error:", err);
    return NextResponse.json({ error: "Failed to update contact" }, { status: 500 });
  }
}
