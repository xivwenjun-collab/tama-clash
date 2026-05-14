import { redirect } from "next/navigation";
import { and, desc, eq, inArray, or } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { battles, characters, friendships, users } from "@/lib/schema";
import { FORMS } from "@/lib/game/forms";
import FriendsClient from "./FriendsClient";
import { lastRefreshBoundary } from "@/lib/game/ap";
import { CHALLENGE_DAILY_PER_FRIEND } from "@/lib/game/constants";

export default async function FriendsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const db = await getDb();
  const myCharRows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, user.id));
  const myChar = myCharRows[0];
  if (!myChar) redirect("/onboarding");

  const fs = await db
    .select()
    .from(friendships)
    .where(or(eq(friendships.userAId, user.id), eq(friendships.userBId, user.id)));
  const friendIds = fs.map((f) => (f.userAId === user.id ? f.userBId : f.userAId));

  const friendUsers = friendIds.length
    ? await db.select().from(users).where(inArray(users.id, friendIds))
    : [];
  const friendChars = friendIds.length
    ? await db
        .select()
        .from(characters)
        .where(inArray(characters.userId, friendIds))
    : [];

  const boundary = lastRefreshBoundary(Date.now());
  const allMyAttacksRaw =
    friendIds.length && friendChars.length
      ? await db
          .select()
          .from(battles)
          .where(
            and(
              eq(battles.attackerCharId, myChar.id),
              inArray(
                battles.defenderCharId,
                friendChars.map((c) => c.id),
              ),
            ),
          )
      : [];
  const todayBattles = allMyAttacksRaw.filter((b) => b.createdAt >= boundary);
  const challengeCountMap: Record<string, number> = {};
  for (const b of todayBattles) {
    challengeCountMap[b.defenderCharId] =
      (challengeCountMap[b.defenderCharId] ?? 0) + 1;
  }

  const recentReceived = await db
    .select()
    .from(battles)
    .where(eq(battles.defenderCharId, myChar.id))
    .orderBy(desc(battles.createdAt))
    .limit(5);
  const recentReceivedAttackerChars =
    recentReceived.length > 0
      ? await db
          .select()
          .from(characters)
          .where(
            inArray(
              characters.id,
              recentReceived.map((b) => b.attackerCharId),
            ),
          )
      : [];

  const friends = friendUsers.map((u) => {
    const c = friendChars.find((ch) => ch.userId === u.id);
    return {
      userId: u.id,
      nickname: u.nickname,
      char: c
        ? {
            id: c.id,
            name: c.name,
            form: c.form,
            level: c.level,
            rankPoints: c.rankPoints,
            wins: c.wins,
            losses: c.losses,
            formEmoji: FORMS[c.form as keyof typeof FORMS].emoji,
            formLabel: FORMS[c.form as keyof typeof FORMS].label,
          }
        : null,
      challengedToday: c ? challengeCountMap[c.id] ?? 0 : 0,
    };
  });

  const recent = recentReceived.map((b) => {
    const atk = recentReceivedAttackerChars.find((c) => c.id === b.attackerCharId);
    return {
      id: b.id,
      attackerName: atk?.name ?? "未知",
      attackerEmoji: atk ? FORMS[atk.form as keyof typeof FORMS].emoji : "❓",
      winnerCharId: b.winnerCharId,
      myCharId: myChar.id,
      createdAt: b.createdAt,
    };
  });

  return (
    <FriendsClient
      friends={friends}
      myCharId={myChar.id}
      perFriendLimit={CHALLENGE_DAILY_PER_FRIEND}
      recentReceived={recent}
    />
  );
}
