export type FormKey = "cat" | "dog" | "rabbit" | "bear" | "fox";

export interface FormDef {
  key: FormKey;
  emoji: string;
  label: string;
  archetype: string;
  hpBase: number;
  atk: number;
  def: number;
  spd: number;
  tagline: string;
  innateSkill: string;
}

export const FORMS: Record<FormKey, FormDef> = {
  cat: {
    key: "cat",
    emoji: "🐱",
    label: "小猫",
    archetype: "平衡",
    hpBase: 100,
    atk: 10,
    def: 10,
    spd: 10,
    tagline: "属性均衡，不偏科。",
    innateSkill: "九命：HP 低于 20% 时，下一次受击伤害 -50%",
  },
  dog: {
    key: "dog",
    emoji: "🐶",
    label: "小狗",
    archetype: "攻击",
    hpBase: 90,
    atk: 14,
    def: 8,
    spd: 10,
    tagline: "牙尖嘴利，一口下去就是干。",
    innateSkill: "犬齿：每 3 回合造成一次 +50% 伤害的暴击",
  },
  rabbit: {
    key: "rabbit",
    emoji: "🐰",
    label: "小兔",
    archetype: "速度",
    hpBase: 80,
    atk: 10,
    def: 8,
    spd: 16,
    tagline: "蹦蹦跳跳，对手抓不到。",
    innateSkill: "跳跃：25% 几率闪避一次攻击",
  },
  bear: {
    key: "bear",
    emoji: "🐻",
    label: "小熊",
    archetype: "防御",
    hpBase: 130,
    atk: 8,
    def: 14,
    spd: 6,
    tagline: "皮糙肉厚，能抗能打。",
    innateSkill: "厚甲：受到的伤害额外 -2（最低 1）",
  },
  fox: {
    key: "fox",
    emoji: "🦊",
    label: "小狐",
    archetype: "法术",
    hpBase: 85,
    atk: 10,
    def: 9,
    spd: 11,
    tagline: "聪明绝顶，套路一堆。",
    innateSkill: "妖术：每回合 15% 几率让对手下回合无法行动",
  },
};

export const FORM_LIST: FormDef[] = Object.values(FORMS);
