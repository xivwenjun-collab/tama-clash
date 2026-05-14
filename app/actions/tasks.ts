"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getDb } from "@/lib/db";
import { activeTasks, characters } from "@/lib/schema";
import { randomId, requireUser } from "@/lib/auth";
import {
  CULTIVATE_EXP,
  CULTIVATE_MONEY_COST,
  EAT_AP_RESTORE,
  EAT_DAILY_LIMIT,
  EXERCISE_EXP,
  TASKS,
  WORK_EXP,
  WORK_MONEY_MAX,
  WORK_MONEY_MIN,
  type TaskType,
} from "@/lib/game/constants";
import { addAp, refreshAp } from "@/lib/game/ap";
import { applyExp, levelUpDelta } from "@/lib/game/leveling";

async function getMyCharacter() {
  const user = await requireUser();
  const db = await getDb();
  const rows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, user.id));
  const char = rows[0];
  if (!char) throw new Error("No character");
  return char;
}

export async function startTaskAction(formData: FormData) {
  const taskType = String(formData.get("task") ?? "") as TaskType;
  const def = TASKS[taskType];
  if (!def) return { error: "未知任务" };

  const char0 = await getMyCharacter();
  const char = await refreshAp(char0.id);
  const db = await getDb();

  if (taskType === "cultivate") {
    if (char.apCurrent < def.apCost) return { error: "行动力不足" };
    if (char.money < CULTIVATE_MONEY_COST) return { error: "钱不够（需要 50 金币）" };
    const expRes = applyExp(char.level, char.exp, CULTIVATE_EXP);
    const delta = applyLevelGrowth(char, expRes.leveledUp);
    await db
      .update(characters)
      .set({
        apCurrent: char.apCurrent - def.apCost,
        money: char.money - CULTIVATE_MONEY_COST,
        skillPoints: char.skillPoints + 1,
        level: expRes.level,
        exp: expRes.exp,
        hpBase: char.hpBase + delta.hpBase,
        atk: char.atk + delta.atk,
        def: char.def + delta.def,
        spd: char.spd + delta.spd,
      })
      .where(eq(characters.id, char.id));
    revalidatePath("/play");
    return { ok: true, gainedSp: 1, leveledUp: expRes.leveledUp };
  }

  if (taskType === "eat" && char.eatCountToday >= EAT_DAILY_LIMIT) {
    return { error: `今天已经吃了 ${EAT_DAILY_LIMIT} 次啦` };
  }

  if (char.apCurrent < def.apCost) return { error: "行动力不足" };

  const running = await db
    .select()
    .from(activeTasks)
    .where(
      and(eq(activeTasks.characterId, char.id), eq(activeTasks.claimed, false)),
    );
  if (running.length >= 2) return { error: "同时最多进行 2 个任务" };

  const now = Date.now();
  await db.insert(activeTasks).values({
    id: randomId(),
    characterId: char.id,
    taskType,
    startedAt: now,
    completesAt: now + def.durationSec * 1000,
    claimed: false,
  });

  const updates: Record<string, number> = {
    apCurrent: char.apCurrent - def.apCost,
  };
  if (taskType === "eat") {
    updates.eatCountToday = char.eatCountToday + 1;
  }

  await db.update(characters).set(updates).where(eq(characters.id, char.id));

  revalidatePath("/play");
  return { ok: true };
}

function applyLevelGrowth(
  char: { hpBase: number; atk: number; def: number; spd: number },
  leveledUp: number,
) {
  let hpBase = 0,
    atk = 0,
    def = 0,
    spd = 0;
  for (let i = 1; i <= leveledUp; i++) {
    const d = levelUpDelta(i);
    hpBase += d.hpBase;
    atk += d.atk;
    def += d.def;
    spd += d.spd;
  }
  return { hpBase, atk, def, spd };
}

export async function claimTaskAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "缺少任务 ID" };

  const char0 = await getMyCharacter();
  const char = await refreshAp(char0.id);
  const db = await getDb();

  const taskRows = await db
    .select()
    .from(activeTasks)
    .where(eq(activeTasks.id, id));
  const task = taskRows[0];
  if (!task) return { error: "任务不存在" };
  if (task.characterId !== char.id) return { error: "无权限" };
  if (task.claimed) return { error: "已领取" };

  const now = Date.now();
  if (now < task.completesAt) return { error: "还没好哦" };

  const updates: Partial<typeof characters.$inferInsert> = {};
  let summary = "";

  if (task.taskType === "work") {
    const money =
      WORK_MONEY_MIN +
      Math.floor(Math.random() * (WORK_MONEY_MAX - WORK_MONEY_MIN + 1));
    const expRes = applyExp(char.level, char.exp, WORK_EXP);
    const delta = applyLevelGrowth(char, expRes.leveledUp);
    updates.money = char.money + money;
    updates.level = expRes.level;
    updates.exp = expRes.exp;
    updates.hpBase = char.hpBase + delta.hpBase;
    updates.atk = char.atk + delta.atk;
    updates.def = char.def + delta.def;
    updates.spd = char.spd + delta.spd;
    summary = `打工结束！获得 ${money} 金币 +${WORK_EXP} 经验${expRes.leveledUp ? `（升 ${expRes.leveledUp} 级！）` : ""}`;
  } else if (task.taskType === "eat") {
    updates.apCurrent = addAp(char.apCurrent, EAT_AP_RESTORE, char.apMax);
    summary = `吃饱啦！行动力 +${updates.apCurrent! - char.apCurrent}`;
  } else if (task.taskType === "exercise") {
    const which = Math.floor(Math.random() * 4);
    let what = "";
    if (which === 0) {
      updates.hpBase = char.hpBase + 3;
      what = "HP +3";
    } else if (which === 1) {
      updates.atk = char.atk + 1;
      what = "攻击 +1";
    } else if (which === 2) {
      updates.def = char.def + 1;
      what = "防御 +1";
    } else {
      updates.spd = char.spd + 1;
      what = "速度 +1";
    }
    const expRes = applyExp(char.level, char.exp, EXERCISE_EXP);
    const delta = applyLevelGrowth(char, expRes.leveledUp);
    updates.level = expRes.level;
    updates.exp = expRes.exp;
    updates.hpBase = (updates.hpBase ?? char.hpBase) + delta.hpBase;
    updates.atk = (updates.atk ?? char.atk) + delta.atk;
    updates.def = (updates.def ?? char.def) + delta.def;
    updates.spd = (updates.spd ?? char.spd) + delta.spd;
    summary = `锻炼完成！${what} +${EXERCISE_EXP} 经验${expRes.leveledUp ? `（升 ${expRes.leveledUp} 级！）` : ""}`;
  }

  await db.update(characters).set(updates).where(eq(characters.id, char.id));
  await db
    .update(activeTasks)
    .set({ claimed: true })
    .where(eq(activeTasks.id, task.id));

  revalidatePath("/play");
  return { ok: true, summary };
}
