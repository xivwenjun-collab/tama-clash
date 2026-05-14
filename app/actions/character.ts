"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { characters } from "@/lib/schema";
import { requireUser, randomId } from "@/lib/auth";
import { FORMS, type FormKey } from "@/lib/game/forms";
import { AP_MAX_DEFAULT } from "@/lib/game/constants";
import { lastRefreshBoundary } from "@/lib/game/ap";

export async function chooseCharacterAction(formData: FormData) {
  const user = await requireUser();
  const formKey = String(formData.get("form") ?? "") as FormKey;
  const name = String(formData.get("name") ?? "").trim();

  if (!FORMS[formKey]) return { error: "请选择形象" };
  if (!name) return { error: "请给宠物起个名字" };
  if (name.length > 12) return { error: "名字太长（≤ 12 字）" };

  const db = await getDb();
  const existing = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, user.id));
  if (existing.length > 0) return { error: "你已经选好啦" };

  const def = FORMS[formKey];
  const now = Date.now();
  await db.insert(characters).values({
    id: randomId(),
    userId: user.id,
    form: formKey,
    name,
    hpBase: def.hpBase,
    atk: def.atk,
    def: def.def,
    spd: def.spd,
    apCurrent: AP_MAX_DEFAULT,
    apMax: AP_MAX_DEFAULT,
    apLastRefreshAt: lastRefreshBoundary(now),
    createdAt: now,
  });

  redirect("/play");
}
