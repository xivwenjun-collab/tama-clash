import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "../db";
import { characters } from "../schema";
import type { Character } from "../schema";

// Refresh point: 04:00 Asia/Shanghai (UTC+8) every day.

export function lastRefreshBoundary(nowMs: number): number {
  const DAY = 86_400_000;
  const TARGET_UTC_MS_IN_DAY = 20 * 3_600_000; // 20:00 UTC == 04:00 +08:00 次日
  const dayStart = Math.floor(nowMs / DAY) * DAY;
  let boundary = dayStart + TARGET_UTC_MS_IN_DAY;
  if (boundary > nowMs) boundary -= DAY;
  return boundary;
}

export function applyApRefresh(
  char: Character,
  nowMs: number,
): { changed: boolean; apCurrent: number; eatCountToday: number; apLastRefreshAt: number } {
  const boundary = lastRefreshBoundary(nowMs);
  if (char.apLastRefreshAt < boundary) {
    return {
      changed: true,
      apCurrent: char.apMax,
      eatCountToday: 0,
      apLastRefreshAt: boundary,
    };
  }
  return {
    changed: false,
    apCurrent: char.apCurrent,
    eatCountToday: char.eatCountToday,
    apLastRefreshAt: char.apLastRefreshAt,
  };
}

export async function refreshAp(characterId: string): Promise<Character> {
  const db = await getDb();
  const nowMs = Date.now();
  const rows = await db
    .select()
    .from(characters)
    .where(eq(characters.id, characterId));
  const row = rows[0];
  if (!row) throw new Error("Character not found");

  const next = applyApRefresh(row, nowMs);
  if (!next.changed) return row;

  await db
    .update(characters)
    .set({
      apCurrent: next.apCurrent,
      eatCountToday: next.eatCountToday,
      apLastRefreshAt: next.apLastRefreshAt,
    })
    .where(eq(characters.id, characterId));

  return {
    ...row,
    apCurrent: next.apCurrent,
    eatCountToday: next.eatCountToday,
    apLastRefreshAt: next.apLastRefreshAt,
  };
}

export function addAp(current: number, add: number, max: number) {
  return Math.min(max, current + add);
}
