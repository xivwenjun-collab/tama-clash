import "server-only";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { getDb } from "./db";
import { users, characters } from "./schema";

const SESSION_COOKIE = "tama_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 365;

export function randomId() {
  return crypto.randomUUID();
}

export function randomRescueCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  for (let i = 0; i < 8; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s.slice(0, 4) + "-" + s.slice(4);
}

export function randomToken(len = 24) {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let s = "";
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}

export async function getSessionUserId(): Promise<string | null> {
  const c = await cookies();
  return c.get(SESSION_COOKIE)?.value ?? null;
}

export async function setSession(userId: string) {
  const c = await cookies();
  c.set(SESSION_COOKIE, userId, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: SESSION_MAX_AGE,
    path: "/",
  });
}

export async function clearSession() {
  const c = await cookies();
  c.delete(SESSION_COOKIE);
}

export async function getCurrentUser() {
  const uid = await getSessionUserId();
  if (!uid) return null;
  const db = await getDb();
  const rows = await db.select().from(users).where(eq(users.id, uid));
  return rows[0] ?? null;
}

export async function requireUser() {
  const u = await getCurrentUser();
  if (!u) throw new Error("Unauthorized");
  return u;
}

export async function getCurrentCharacter() {
  const uid = await getSessionUserId();
  if (!uid) return null;
  const db = await getDb();
  const rows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, uid));
  return rows[0] ?? null;
}
