"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { users } from "@/lib/schema";
import {
  clearSession,
  randomId,
  randomRescueCode,
  setSession,
} from "@/lib/auth";

export async function createAccountAction(formData: FormData) {
  const raw = String(formData.get("nickname") ?? "").trim();
  if (!raw) return { error: "请输入昵称" };
  if (raw.length > 20) return { error: "昵称太长（≤ 20 字）" };

  const db = await getDb();
  const id = randomId();
  let rescueCode = randomRescueCode();
  for (let i = 0; i < 5; i++) {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.rescueCode, rescueCode));
    if (existing.length === 0) break;
    rescueCode = randomRescueCode();
  }

  await db.insert(users).values({
    id,
    nickname: raw,
    rescueCode,
    createdAt: Date.now(),
  });

  await setSession(id);
  return { ok: true, rescueCode };
}

export async function restoreAccountAction(formData: FormData) {
  const raw = String(formData.get("rescue_code") ?? "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  if (!raw) return { error: "请输入救援码" };

  const db = await getDb();
  const rows = await db.select().from(users).where(eq(users.rescueCode, raw));
  const row = rows[0];
  if (!row) return { error: "救援码无效" };
  await setSession(row.id);
  return { ok: true };
}

export async function logoutAction() {
  await clearSession();
  redirect("/login");
}
