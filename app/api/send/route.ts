import { NextResponse } from "next/server";

// Arcade.dev Gmail send. This is the demo's judged moment.
//
// Arcade's Node SDK moves quickly; instead of hard-coding an SDK import that
// might drift, this route posts directly to their REST API. Set:
//   ARCADE_API_KEY      — your Arcade API key
//   ARCADE_USER_ID      — the end-user id you authorized (usually an email)
//   ARCADE_TOOL         — override tool name; defaults to "Google.SendEmail"
// If ARCADE_API_KEY is missing, the route falls back to a simulated success so
// the rest of the demo still works.

const ARCADE_BASE = process.env.ARCADE_BASE_URL || "https://api.arcade.dev/v1";
const TOOL_NAME = process.env.ARCADE_TOOL || "Google.SendEmail";

export async function POST(req: Request) {
  const { to, subject, body } = (await req.json()) as {
    to: string;
    subject: string;
    body: string;
  };

  if (!to || !body) {
    return NextResponse.json({ error: "missing to/body" }, { status: 400 });
  }

  const apiKey = process.env.ARCADE_API_KEY;
  const userId = process.env.ARCADE_USER_ID;

  if (!apiKey || !userId) {
    return NextResponse.json({
      ok: true,
      simulated: true,
      note: "ARCADE_API_KEY / ARCADE_USER_ID not set — email was NOT actually sent.",
    });
  }

  try {
    const resp = await fetch(`${ARCADE_BASE}/tools/execute`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        tool_name: TOOL_NAME,
        user_id: userId,
        inputs: {
          recipient: to,
          subject: subject || "Hey from a friend",
          body,
        },
      }),
    });

    const data = await resp.json().catch(() => ({}));

    if (!resp.ok) {
      // Common case: user needs to authorize the Google connector once.
      const authUrl =
        (data as { authorization_url?: string }).authorization_url ||
        (data as { auth_url?: string }).auth_url;
      return NextResponse.json(
        {
          ok: false,
          status: resp.status,
          error: (data as { message?: string }).message || "Arcade error",
          authorization_url: authUrl,
        },
        { status: 200 }
      );
    }

    return NextResponse.json({ ok: true, arcade: data });
  } catch (e) {
    console.error("arcade send error", e);
    return NextResponse.json(
      { ok: false, error: e instanceof Error ? e.message : "unknown" },
      { status: 200 }
    );
  }
}
