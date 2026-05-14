import { sqliteTable, text, integer, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  nickname: text("nickname").notNull(),
  rescueCode: text("rescue_code").notNull().unique(),
  createdAt: integer("created_at").notNull(),
});

export const characters = sqliteTable(
  "characters",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id),
    form: text("form").notNull(),
    name: text("name").notNull(),

    level: integer("level").notNull().default(1),
    exp: integer("exp").notNull().default(0),

    hpBase: integer("hp_base").notNull(),
    atk: integer("atk").notNull(),
    def: integer("def").notNull(),
    spd: integer("spd").notNull(),

    money: integer("money").notNull().default(0),
    skillPoints: integer("skill_points").notNull().default(0),

    apCurrent: integer("ap_current").notNull(),
    apMax: integer("ap_max").notNull(),
    apLastRefreshAt: integer("ap_last_refresh_at").notNull(),

    eatCountToday: integer("eat_count_today").notNull().default(0),

    rankPoints: integer("rank_points").notNull().default(1000),
    wins: integer("wins").notNull().default(0),
    losses: integer("losses").notNull().default(0),

    createdAt: integer("created_at").notNull(),
  },
  (table) => [uniqueIndex("characters_user_id_unique").on(table.userId)],
);

export const activeTasks = sqliteTable("active_tasks", {
  id: text("id").primaryKey(),
  characterId: text("character_id")
    .notNull()
    .references(() => characters.id),
  taskType: text("task_type").notNull(),
  startedAt: integer("started_at").notNull(),
  completesAt: integer("completes_at").notNull(),
  claimed: integer("claimed", { mode: "boolean" }).notNull().default(false),
});

export const friendships = sqliteTable("friendships", {
  id: text("id").primaryKey(),
  userAId: text("user_a_id")
    .notNull()
    .references(() => users.id),
  userBId: text("user_b_id")
    .notNull()
    .references(() => users.id),
  createdAt: integer("created_at").notNull(),
});

export const inviteLinks = sqliteTable("invite_links", {
  token: text("token").primaryKey(),
  inviterUserId: text("inviter_user_id")
    .notNull()
    .references(() => users.id),
  usedByUserId: text("used_by_user_id").references(() => users.id),
  createdAt: integer("created_at").notNull(),
});

export const battles = sqliteTable("battles", {
  id: text("id").primaryKey(),
  attackerCharId: text("attacker_char_id")
    .notNull()
    .references(() => characters.id),
  defenderCharId: text("defender_char_id")
    .notNull()
    .references(() => characters.id),
  winnerCharId: text("winner_char_id").references(() => characters.id),
  logJson: text("log_json").notNull(),
  pointsDelta: integer("points_delta").notNull(),
  createdAt: integer("created_at").notNull(),
  viewedByDefender: integer("viewed_by_defender", { mode: "boolean" })
    .notNull()
    .default(false),
});

export type User = typeof users.$inferSelect;
export type Character = typeof characters.$inferSelect;
export type ActiveTask = typeof activeTasks.$inferSelect;
export type Battle = typeof battles.$inferSelect;
