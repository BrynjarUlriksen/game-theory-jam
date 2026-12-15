// Signed access tokens for the site gate and admin cookies. Uses Web Crypto so
// it runs in proxy and server actions alike. A token is an HMAC over the scope
// and the current credential, so changing SITE_PIN or ADMIN_PIN logs
// everyone out.

export const SITE_COOKIE = "gtj_site";
export const ADMIN_COOKIE = "gtj_admin";
export const PLAYER_COOKIE = "gtj_player";
export const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

export type Scope = "site" | "admin";

export function sitePin(): string {
  return process.env.SITE_PIN || "1337";
}

export function adminPin(): string {
  return process.env.ADMIN_PIN || "42069";
}

function credential(scope: Scope): string | null {
  return scope === "site" ? sitePin() : adminPin();
}

async function hmac(message: string): Promise<string> {
  const secret = process.env.COOKIE_SECRET || (process.env.NODE_ENV === "production" ? null : "gtj-dev-secret");
  if (!secret) throw new Error("COOKIE_SECRET mangler");
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function makeToken(scope: Scope): Promise<string | null> {
  const cred = credential(scope);
  return cred ? hmac(`${scope}:${cred}`) : null;
}

export async function verifyToken(scope: Scope, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const expected = await makeToken(scope);
  return expected !== null && safeEqual(token, expected);
}

/** Only allow local paths as post-login redirect targets. */
export function safeNext(next: unknown, fallback = "/"): string {
  return typeof next === "string" && next.startsWith("/") && !next.startsWith("//") && !next.includes("\\") && !/\s/.test(next)
    ? next
    : fallback;
}

/** A personal login can only resume the input screen for a specific meeting. */
export function playerNext(next: unknown): string {
  return typeof next === "string" && /^\/meg\?mote=[1-9]\d*$/.test(next) ? next : "/meg";
}

/** Player cookie value: "<id>.<hmac over id and PIN>". A new PIN logs the player out. */
export async function makePlayerToken(id: string, pin: string): Promise<string> {
  return `${id}.${await hmac(`player:${id}:${pin}`)}`;
}

export function playerIdFromToken(token: string | undefined): string | null {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  return i > 0 ? token.slice(0, i) : null;
}
