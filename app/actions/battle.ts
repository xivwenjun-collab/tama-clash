"use server";

import { and, eq, gte, or } from "drizzle-orm";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { battles, characters, friendships } from "@/lib/schema";
import { randomId, requireUser } from "@/lib/auth";
import {
  CHALLENGE_DAILY_PER_FRIEND,
  RANK_DELTA_LOSS,
  RANK_DELTA_WIN,
} from "@/lib/game/constants";
import { simulateBattle, type Combatant } from "@/lib/game/battle";
import { lastRefreshBoundary } from "@/lib/game/ap";
import type { FormKey } from "@/lib/game/forms";

export async function challengeFriendAction(formData: FormData) {
  const opponentUserId = String(formData.get("opponent_user_id") ?? "");
  if (!opponentUserId) return { error: "缺少对手" };

  const user = await requireUser();
  if (opponentUserId === user.id) return { error: "不能打自己" };

  const db = await getDb();
  const [a, b] = [user.id, opponentUserId].sort();
  const friendRows = await db
    .select()
    .from(friendships)
    .where(
      or(
        and(eq(friendships.userAId, a), eq(friendships.userBId, b)),
        and(eq(friendships.userAId, b), eq(friendships.userBId, a)),
      ),
    );
  if (friendRows.length === 0) return { error: "不是好友" };

  const myCharRows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, user.id));
  const oppCharRows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, opponentUserId));
  const myChar = myCharRows[0];
  const oppChar = oppCharRows[0];
  if (!myChar || !oppChar) return { error: "角色不存在" };

  const boundary = lastRefreshBoundary(Date.now());
  const today = await db
    .select()
    .from(battles)
    .where(
      and(
        eq(battles.attackerCharId, myChar.id),
        eq(battles.defenderCharId, oppChar.id),
        gte(battles.createdAt, boundary),
      ),
    );
  if (today.length >= CHALLENGE_DAILY_PER_FRIEND) {
    return {
      error: `今天已经挑战过这个对手 ${CHALLENGE_DAILY_PER_FRIEND} 次了`,
    };
  }

  const seed = Math.floor(Math.random() * 2 ** 31);
  const cA: Combatant = {
    id: myChar.id,
    name: myChar.name,
    form: myChar.form as FormKey,
    level: myChar.level,
    hpBase: myChar.hpBase,
    atk: myChar.atk,
    def: myChar.def,
    spd: myChar.spd,
  };
  const cB: Combatant = {
    id: oppChar.id,
    name: oppChar.name,
    form: oppChar.form as FormKey,
    level: oppChar.level,
    hpBase: oppChar.hpBase,
    atk: oppChar.atk,
    def: oppChar.def,
    spd: oppChar.spd,
  };
  const result = simulateBattle(cA, cB, seed);

  let pointsDelta = 0;
  if (result.winnerId === myChar.id) {
    pointsDelta = RANK_DELTA_WIN;
    await db
      .update(characters)
      .set({
        rankPoints: myChar.rankPoints + RANK_DELTA_WIN,
        wins: myChar.wins + 1,
      })
      .where(eq(characters.id, myChar.id));
    await db
      .update(characters)
      .set({
        rankPoints: Math.max(0, oppChar.rankPoints + RANK_DELTA_LOSS),
        losses: oppChar.losses + 1,
      })
      .where(eq(characters.id, oppChar.id));
  } else if (result.winnerId === oppChar.id) {
    pointsDelta = RANK_DELTA_LOSS;
    await db
      .update(characters)
      .set({
        rankPoints: Math.max(0, myChar.rankPoints + RANK_DELTA_LOSS),
        losses: myChar.losses + 1,
      })
      .where(eq(characters.id, myChar.id));
    await db
      .update(characters)
      .set({
        rankPoints: oppChar.rankPoints + RANK_DELTA_WIN,
        wins: oppChar.wins + 1,
      })
      .where(eq(characters.id, oppChar.id));
  }

  const battleId = randomId();
  await db.insert(battles).values({
    id: battleId,
    attackerCharId: myChar.id,
    defenderCharId: oppChar.id,
    winnerCharId: result.winnerId,
    logJson: JSON.stringify(result.log),
    pointsDelta,
    createdAt: Date.now(),
    viewedByDefender: false,
  });

  redirect(`/battle/${battleId}`);
}
