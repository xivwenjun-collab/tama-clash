"use server";

import { and, eq, or } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { friendships, inviteLinks, users } from "@/lib/schema";
import { randomId, randomToken, requireUser } from "@/lib/auth";

export async function createInviteLinkAction() {
  const user = await requireUser();
  const db = await getDb();
  const token = randomToken(20);
  await db.insert(inviteLinks).values({
    token,
    inviterUserId: user.id,
    createdAt: Date.now(),
  });
  return { token };
}

export async function acceptInviteAction(formData: FormData) {
  const token = String(formData.get("token") ?? "");
  if (!token) return { error: "缺少邀请 token" };
  const user = await requireUser();

  const db = await getDb();
  const linkRows = await db
    .select()
    .from(inviteLinks)
    .where(eq(inviteLinks.token, token));
  const link = linkRows[0];
  if (!link) return { error: "邀请链接无效" };
  if (link.inviterUserId === user.id) return { error: "不能加自己" };

  const inviterRows = await db
    .select()
    .from(users)
    .where(eq(users.id, link.inviterUserId));
  if (inviterRows.length === 0) return { error: "邀请者不存在" };

  const [a, b] = [user.id, link.inviterUserId].sort();
  const existing = await db
    .select()
    .from(friendships)
    .where(
      or(
        and(eq(friendships.userAId, a), eq(friendships.userBId, b)),
        and(eq(friendships.userAId, b), eq(friendships.userBId, a)),
      ),
    );
  if (existing.length === 0) {
    await db.insert(friendships).values({
      id: randomId(),
      userAId: a,
      userBId: b,
      createdAt: Date.now(),
    });
  }

  await db
    .update(inviteLinks)
    .set({ usedByUserId: user.id })
    .where(eq(inviteLinks.token, token));

  redirect("/friends");
}
