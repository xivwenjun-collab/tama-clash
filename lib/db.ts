import "server-only";
import { createClient, type Client } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import * as schema from "./schema";

declare global {
  // eslint-disable-next-line no-var
  var __tama_db: ReturnType<typeof drizzle<typeof schema>> | undefined;
  // eslint-disable-next-line no-var
  var __tama_client: Client | undefined;
  // eslint-disable-next-line no-var
  var __tama_initialized: boolean | undefined;
}

const SCHEMA_SQL = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    nickname TEXT NOT NULL,
    rescue_code TEXT NOT NULL UNIQUE,
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS characters (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id),
    form TEXT NOT NULL,
    name TEXT NOT NULL,
    level INTEGER NOT NULL DEFAULT 1,
    exp INTEGER NOT NULL DEFAULT 0,
    hp_base INTEGER NOT NULL,
    atk INTEGER NOT NULL,
    def INTEGER NOT NULL,
    spd INTEGER NOT NULL,
    money INTEGER NOT NULL DEFAULT 0,
    skill_points INTEGER NOT NULL DEFAULT 0,
    ap_current INTEGER NOT NULL,
    ap_max INTEGER NOT NULL,
    ap_last_refresh_at INTEGER NOT NULL,
    eat_count_today INTEGER NOT NULL DEFAULT 0,
    rank_points INTEGER NOT NULL DEFAULT 1000,
    wins INTEGER NOT NULL DEFAULT 0,
    losses INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS characters_user_id_unique ON characters(user_id);

  CREATE TABLE IF NOT EXISTS active_tasks (
    id TEXT PRIMARY KEY,
    character_id TEXT NOT NULL REFERENCES characters(id),
    task_type TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    completes_at INTEGER NOT NULL,
    claimed INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS active_tasks_char ON active_tasks(character_id);

  CREATE TABLE IF NOT EXISTS friendships (
    id TEXT PRIMARY KEY,
    user_a_id TEXT NOT NULL REFERENCES users(id),
    user_b_id TEXT NOT NULL REFERENCES users(id),
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS friendships_a ON friendships(user_a_id);
  CREATE INDEX IF NOT EXISTS friendships_b ON friendships(user_b_id);

  CREATE TABLE IF NOT EXISTS invite_links (
    token TEXT PRIMARY KEY,
    inviter_user_id TEXT NOT NULL REFERENCES users(id),
    used_by_user_id TEXT REFERENCES users(id),
    created_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS battles (
    id TEXT PRIMARY KEY,
    attacker_char_id TEXT NOT NULL REFERENCES characters(id),
    defender_char_id TEXT NOT NULL REFERENCES characters(id),
    winner_char_id TEXT REFERENCES characters(id),
    log_json TEXT NOT NULL,
    points_delta INTEGER NOT NULL,
    created_at INTEGER NOT NULL,
    viewed_by_defender INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS battles_attacker ON battles(attacker_char_id);
  CREATE INDEX IF NOT EXISTS battles_defender ON battles(defender_char_id);
`;

function getClient(): Client {
  if (global.__tama_client) return global.__tama_client;
  const url = process.env.TURSO_DATABASE_URL ?? "file:data.db";
  const authToken = process.env.TURSO_AUTH_TOKEN;
  const client = createClient({ url, authToken });
  global.__tama_client = client;
  return client;
}

let initPromise: Promise<void> | null = null;

async function ensureInit() {
  if (global.__tama_initialized) return;
  if (!initPromise) {
    initPromise = (async () => {
      const client = getClient();
      try {
        // 一次性发完整段 schema，避免每个 cold start 多个 RTT
        await client.executeMultiple(SCHEMA_SQL);
        global.__tama_initialized = true;
      } catch (e) {
        // 让下次再试，不要把失败 promise 永久缓存
        initPromise = null;
        throw e;
      }
    })();
  }
  await initPromise;
}

export async function getDb() {
  await ensureInit();
  if (!global.__tama_db) {
    global.__tama_db = drizzle(getClient(), { schema });
  }
  return global.__tama_db;
}

export { schema };
