import { NextResponse } from "next/server";
import { ACCESS_COOKIE, ACCESS_MAX_AGE_S, codeMatches, gateState, signAccessToken } from "@/server/accessToken";

export const dynamic = "force-dynamic";

/**
 * Demo access gate sign-in / sign-out. Does not touch the store, so it doesn't use handle()/withStore().
 *   POST   /api/access {"code": "..."} → sets the signed vh_access cookie
 *   DELETE /api/access                 → clears it
 */
const WRONG_CODE_DELAY_MS = 1000;

function cookieOptions(maxAge: number) {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge };
}

export async function POST(req: Request) {
  const gate = gateState();
  if (gate.mode === "misconfigured") {
    return NextResponse.json(
      { error: "access_not_configured", message: "The demo access code is not set up. Please contact your system administrator." },
      { status: 503 },
    );
  }
  if (gate.mode === "off") return NextResponse.json({ ok: true });

  const body = (await req.json().catch(() => ({}))) as { code?: unknown };
  const entered = typeof body.code === "string" ? body.code.trim() : "";
  if (!entered || !(await codeMatches(entered, gate.code))) {
    // Slow down guessing.
    await new Promise((r) => setTimeout(r, WRONG_CODE_DELAY_MS));
    return NextResponse.json({ error: "wrong_code", message: "That access code isn't right.", field: "code" }, { status: 401 });
  }
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ACCESS_COOKIE, await signAccessToken(gate.code), cookieOptions(ACCESS_MAX_AGE_S));
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(ACCESS_COOKIE, "", cookieOptions(0));
  return res;
}
