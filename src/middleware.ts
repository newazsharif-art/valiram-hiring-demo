import { NextResponse, type NextRequest } from "next/server";
import { ACCESS_COOKIE, gateState, PUBLIC_PATHS, verifyAccessToken } from "@/server/accessToken";

/**
 * Demo access gate (see src/server/accessToken.ts). Every page and API route needs the signed
 * `vh_access` cookie, except /login, /api/access and the Opus webhook (which checks OPUS_WEBHOOK_SECRET).
 * Pages redirect to /login; API routes answer 401 `access_required` (src/lib/api.ts then redirects).
 */
export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const gate = gateState();
  if (gate.mode === "off") return NextResponse.next();
  if (gate.mode === "misconfigured") {
    console.error("[access] DEMO_ACCESS_CODE is not set; refusing all requests.");
    return NextResponse.json(
      { error: "access_not_configured", message: "The demo access code is not set up. Please contact your system administrator." },
      { status: 503 },
    );
  }

  if (await verifyAccessToken(req.cookies.get(ACCESS_COOKIE)?.value, gate.code)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "access_required", message: "Enter the demo access code to continue." }, { status: 401 });
  }
  const login = new URL("/login", req.url);
  if (pathname !== "/") login.searchParams.set("next", `${pathname}${search}`);
  return NextResponse.redirect(login);
}

export const config = {
  // Everything except Next's static assets and the favicon.
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
