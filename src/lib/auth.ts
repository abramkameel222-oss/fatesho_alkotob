import crypto from "node:crypto";
import { cookies } from "next/headers";
import { one } from "./db";
const secret = process.env.SESSION_SECRET || "dev-only-change-me";
export function signSession(email: string) {
  const payload = Buffer.from(JSON.stringify({ email, exp: Date.now() + 7 * 864e5 })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}
export async function currentAdmin() {
  const token = (await cookies()).get("admin_session")?.value;
  if (!token) return null;
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("base64url");
  if (sig.length !== expected.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    if (data.exp < Date.now()) return null;
    return await one("SELECT a.*, r.name role, r.permissions FROM admin_users a LEFT JOIN roles r ON r.id=a.role_id WHERE a.email=?", [data.email]) as any;
  } catch { return null; }
}
export const rateMap = new Map<string, number[]>();
export function rateLimit(key: string, max = 10, windowMs = 60000) {
  const now = Date.now();
  const arr = (rateMap.get(key) || []).filter(t => now - t < windowMs);
  if (arr.length >= max) return false;
  arr.push(now); rateMap.set(key, arr); return true;
}
export const visitorId = (req: Request) =>
  (req.headers.get("x-forwarded-for") || "local") + "|" + (req.headers.get("user-agent") || "");
