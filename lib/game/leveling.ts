import { EXP_PER_LEVEL } from "./constants";

export function applyExp(
  level: number,
  exp: number,
  add: number,
): { level: number; exp: number; leveledUp: number } {
  let newLevel = level;
  let newExp = exp + add;
  let leveledUp = 0;
  while (newExp >= EXP_PER_LEVEL) {
    newExp -= EXP_PER_LEVEL;
    newLevel += 1;
    leveledUp += 1;
  }
  return { level: newLevel, exp: newExp, leveledUp };
}

// Per-level passive growth: every level grants +2 HP base, +1 to one stat
// (rotating to keep it simple).
export function levelUpDelta(newLevel: number) {
  const idx = newLevel % 3;
  return {
    hpBase: 5,
    atk: idx === 0 ? 1 : 0,
    def: idx === 1 ? 1 : 0,
    spd: idx === 2 ? 1 : 0,
  };
}
