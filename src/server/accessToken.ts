/**
 * Demo access gate: one shared access code (env DEMO_ACCESS_CODE) for everyone who may use the app.
 * After the code is entered, the browser holds a signed cookie `vh_access` = "<expiry ms>.<HMAC>".
 * The HMAC key is the access code itself, so changing the code signs everyone out.
 *
 * Uses only Web Crypto, because src/middleware.ts (Edge runtime) imports this module too.
 * It therefore does not import "server-only"; it is still only used on the server.
 */

export const ACCESS_COOKIE = "vh_access";
export const ACCESS_MAX_AGE_S = 7 * 24 * 60 * 60;

/** Paths reachable without the access cookie. The Opus webhook has its own secret (OPUS_WEBHOOK_SECRET). */
export const PUBLIC_PATHS = new Set(["/login", "/api/access", "/api/opus/webhook"]);

export type GateState = { mode: "off" } | { mode: "on"; code: string } | { mode: "misconfigured" };

/** Off when no code is set locally; on Vercel a missing code fails closed instead of leaving the app open. */
export function gateState(): GateState {
  const code = process.env.DEMO_ACCESS_CODE?.trim();
  if (code) return { mode: "on", code };
  return process.env.VERCEL ? { mode: "misconfigured" } : { mode: "off" };
}

const enc = new TextEncoder();

function b64url(buf: ArrayBuffer): string {
  let s = "";
  for (const b of new Uint8Array(buf)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function hmac(key: string, msg: string): Promise<string> {
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return b64url(await crypto.subtle.sign("HMAC", k, enc.encode(msg)));
}

/** Constant-time for equal lengths; both inputs are fixed-length digests here. */
function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** Compares an entered code with the configured one without leaking timing (both sides hashed first). */
export async function codeMatches(entered: string, code: string): Promise<boolean> {
  const [a, b] = await Promise.all([hmac("vh_access_compare", entered), hmac("vh_access_compare", code)]);
  return sameString(a, b);
}

export async function signAccessToken(code: string, now = Date.now()): Promise<string> {
  const exp = now + ACCESS_MAX_AGE_S * 1000;
  return `${exp}.${await hmac(code, `vh_access|${exp}`)}`;
}

export async function verifyAccessToken(token: string | undefined, code: string, now = Date.now()): Promise<boolean> {
  if (!token) return false;
  const dot = token.indexOf(".");
  if (dot <= 0) return false;
  const exp = Number(token.slice(0, dot));
  if (!Number.isFinite(exp) || exp <= now) return false;
  return sameString(token.slice(dot + 1), await hmac(code, `vh_access|${exp}`));
}
