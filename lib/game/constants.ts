export const AP_MAX_DEFAULT = 100;

// Daily refresh boundary: 04:00 local time (Asia/Shanghai). Use UTC+8 offset.
export const REFRESH_HOUR_UTC = 20; // 04:00 +08:00 == 20:00 UTC the previous day
// 实际上：UTC 20:00 == 北京时间次日 04:00。

export type TaskType = "work" | "eat" | "exercise" | "cultivate";

export interface TaskDef {
  type: TaskType;
  label: string;
  emoji: string;
  apCost: number;
  durationSec: number;
  description: string;
}

export const TASKS: Record<TaskType, TaskDef> = {
  work: {
    type: "work",
    label: "打工",
    emoji: "💼",
    apCost: 20,
    durationSec: 4 * 60 * 60,
    description: "工作 4 小时，赚 80~140 块",
  },
  eat: {
    type: "eat",
    label: "吃饭",
    emoji: "🍱",
    apCost: 10,
    durationSec: 30 * 60,
    description: "30 分钟后回复 30 点行动力（每天最多 3 次）",
  },
  exercise: {
    type: "exercise",
    label: "锻炼",
    emoji: "🏋️",
    apCost: 25,
    durationSec: 2 * 60 * 60,
    description: "2 小时后，随机一项属性永久 +1",
  },
  cultivate: {
    type: "cultivate",
    label: "修炼",
    emoji: "🧘",
    apCost: 30,
    durationSec: 1, // 即时
    description: "立刻消耗 50 金币获得 1 点技能点",
  },
};

export const EAT_DAILY_LIMIT = 3;
export const EAT_AP_RESTORE = 30;
export const CULTIVATE_MONEY_COST = 50;
export const CHALLENGE_DAILY_PER_FRIEND = 3;

// Reward ranges
export const WORK_MONEY_MIN = 80;
export const WORK_MONEY_MAX = 140;
export const WORK_EXP = 8;
export const EXERCISE_EXP = 6;
export const CULTIVATE_EXP = 5;

export const EXP_PER_LEVEL = 100;

// Battle
export const BATTLE_MAX_ROUNDS = 30;
export const RANK_DELTA_WIN = 25;
export const RANK_DELTA_LOSS = -20;
