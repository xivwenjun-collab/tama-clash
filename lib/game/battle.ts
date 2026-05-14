import { FORMS, type FormKey } from "./forms";
import { BATTLE_MAX_ROUNDS } from "./constants";

export interface Combatant {
  id: string;
  name: string;
  form: FormKey;
  level: number;
  hpBase: number;
  atk: number;
  def: number;
  spd: number;
}

export interface BattleLogEntry {
  round: number;
  text: string;
  attackerId?: string;
  defenderId?: string;
  damage?: number;
  remaining?: { [combatantId: string]: number };
}

export interface BattleResult {
  winnerId: string | null;
  log: BattleLogEntry[];
  rounds: number;
}

// Seeded RNG (mulberry32) so battles are deterministic given a seed.
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface State {
  hp: number;
  maxHp: number;
  skipNext: boolean;
  dogTurnCount: number;
  catNineLivesUsed: boolean;
}

function effectiveHp(c: Combatant) {
  return c.hpBase + c.level * 5;
}

function stateFor(c: Combatant): State {
  const maxHp = effectiveHp(c);
  return {
    hp: maxHp,
    maxHp,
    skipNext: false,
    dogTurnCount: 0,
    catNineLivesUsed: false,
  };
}

function rollDamage(
  atkVal: number,
  defVal: number,
  rng: () => number,
): { damage: number; variance: string } {
  const raw = Math.max(1, atkVal - Math.floor(defVal * 0.6));
  const jitter = 0.85 + rng() * 0.3; // 0.85 ~ 1.15
  const damage = Math.max(1, Math.round(raw * jitter));
  const variance = jitter > 1.05 ? " （手感不错）" : jitter < 0.95 ? " （手滑）" : "";
  return { damage, variance };
}

/**
 * Pure battle engine. Returns full log + winner.
 * Deterministic given (a, b, seed).
 */
export function simulateBattle(
  a: Combatant,
  b: Combatant,
  seed: number,
): BattleResult {
  const rng = mulberry32(seed);
  const stA = stateFor(a);
  const stB = stateFor(b);
  const log: BattleLogEntry[] = [];
  const formA = FORMS[a.form];
  const formB = FORMS[b.form];

  log.push({
    round: 0,
    text: `⚔️ ${formA.emoji} ${a.name}（${formA.label}・Lv ${a.level}） vs ${formB.emoji} ${b.name}（${formB.label}・Lv ${b.level}）开战！`,
    remaining: { [a.id]: stA.hp, [b.id]: stB.hp },
  });

  // Speed decides turn order; tie -> A first.
  const aFirst = a.spd >= b.spd;

  let round = 0;
  while (round < BATTLE_MAX_ROUNDS && stA.hp > 0 && stB.hp > 0) {
    round += 1;
    const order = aFirst ? [a, b] : [b, a];
    for (const attacker of order) {
      if (stA.hp <= 0 || stB.hp <= 0) break;
      const defender = attacker === a ? b : a;
      const atkSt = attacker === a ? stA : stB;
      const defSt = defender === a ? stA : stB;
      const atkForm = FORMS[attacker.form];
      const defForm = FORMS[defender.form];

      atkSt.dogTurnCount += 1;

      if (atkSt.skipNext) {
        atkSt.skipNext = false;
        log.push({
          round,
          text: `${atkForm.emoji} ${attacker.name} 被妖术定住了，这回合发不出招！`,
        });
        continue;
      }

      // 兔的闪避
      if (defender.form === "rabbit" && rng() < 0.25) {
        log.push({
          round,
          text: `${atkForm.emoji} ${attacker.name} 出招，但 ${defForm.emoji} ${defender.name} 一蹦闪开了！`,
        });
        continue;
      }

      const { damage: rawDmg, variance } = rollDamage(attacker.atk, defender.def, rng);
      let dmg = rawDmg;
      let critNote = "";

      // 狗的暴击
      if (attacker.form === "dog" && atkSt.dogTurnCount % 3 === 0) {
        dmg = Math.round(dmg * 1.5);
        critNote = "（犬齿暴击！）";
      }

      // 熊的厚甲
      if (defender.form === "bear") {
        dmg = Math.max(1, dmg - 2);
      }

      // 猫的九命：HP <= 20% 时，一次性减半本次伤害
      if (
        defender.form === "cat" &&
        !defSt.catNineLivesUsed &&
        defSt.hp / defSt.maxHp <= 0.2
      ) {
        dmg = Math.max(1, Math.floor(dmg * 0.5));
        defSt.catNineLivesUsed = true;
        critNote += "（九命发动！）";
      }

      defSt.hp = Math.max(0, defSt.hp - dmg);

      log.push({
        round,
        attackerId: attacker.id,
        defenderId: defender.id,
        damage: dmg,
        text: `${atkForm.emoji} ${attacker.name} 出招，对 ${defForm.emoji} ${defender.name} 造成 ${dmg} 点伤害${variance}${critNote}`,
        remaining: { [a.id]: stA.hp, [b.id]: stB.hp },
      });

      // 狐的妖术（在攻击之后判定）
      if (attacker.form === "fox" && rng() < 0.15 && defSt.hp > 0) {
        defSt.skipNext = true;
        log.push({
          round,
          text: `${atkForm.emoji} ${attacker.name} 念了句咒语，${defForm.emoji} ${defender.name} 下回合无法行动！`,
        });
      }

      if (defSt.hp <= 0) break;
    }
  }

  let winnerId: string | null;
  if (stA.hp <= 0 && stB.hp <= 0) winnerId = null;
  else if (stA.hp <= 0) winnerId = b.id;
  else if (stB.hp <= 0) winnerId = a.id;
  else {
    // 平局：超过 30 回合，按剩余血量比例判
    winnerId =
      stA.hp / stA.maxHp > stB.hp / stB.maxHp
        ? a.id
        : stB.hp / stB.maxHp > stA.hp / stA.maxHp
          ? b.id
          : null;
  }

  log.push({
    round,
    text: winnerId
      ? `🏆 ${winnerId === a.id ? formA.emoji + " " + a.name : formB.emoji + " " + b.name} 获胜！`
      : `🤝 难分胜负，双方握手言和。`,
    remaining: { [a.id]: stA.hp, [b.id]: stB.hp },
  });

  return { winnerId, log, rounds: round };
}
