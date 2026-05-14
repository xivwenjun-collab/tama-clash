import Link from "next/link";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { battles, characters } from "@/lib/schema";
import { getCurrentUser } from "@/lib/auth";
import { FORMS } from "@/lib/game/forms";
import BattleClient from "./BattleClient";
import type { BattleLogEntry } from "@/lib/game/battle";

export default async function BattlePage(props: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await props.params;
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const db = await getDb();
  const bRows = await db.select().from(battles).where(eq(battles.id, id));
  const b = bRows[0];
  if (!b) {
    return (
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="card p-6 text-center max-w-sm">
          <div className="text-4xl mb-2">🤷</div>
          <p>没找到这场战斗</p>
          <Link href="/play" className="btn btn-primary mt-3">
            回去
          </Link>
        </div>
      </div>
    );
  }

  const myCharRows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, user.id));
  const myChar = myCharRows[0];
  if (!myChar) redirect("/onboarding");

  if (b.attackerCharId !== myChar.id && b.defenderCharId !== myChar.id) {
    return (
      <div className="flex-1 flex items-center justify-center px-4">
        <div className="card p-6 text-center max-w-sm">
          <div className="text-4xl mb-2">🚫</div>
          <p>没有权限看这场战斗</p>
          <Link href="/play" className="btn btn-primary mt-3">
            回去
          </Link>
        </div>
      </div>
    );
  }

  if (b.defenderCharId === myChar.id && !b.viewedByDefender) {
    await db
      .update(battles)
      .set({ viewedByDefender: true })
      .where(eq(battles.id, b.id));
  }

  const atkRows = await db
    .select()
    .from(characters)
    .where(eq(characters.id, b.attackerCharId));
  const defRows = await db
    .select()
    .from(characters)
    .where(eq(characters.id, b.defenderCharId));
  const atk = atkRows[0]!;
  const def = defRows[0]!;

  const log = JSON.parse(b.logJson) as BattleLogEntry[];

  return (
    <BattleClient
      log={log}
      attacker={{
        id: atk.id,
        name: atk.name,
        emoji: FORMS[atk.form as keyof typeof FORMS].emoji,
        formLabel: FORMS[atk.form as keyof typeof FORMS].label,
        level: atk.level,
        hp: atk.hpBase + atk.level * 5,
      }}
      defender={{
        id: def.id,
        name: def.name,
        emoji: FORMS[def.form as keyof typeof FORMS].emoji,
        formLabel: FORMS[def.form as keyof typeof FORMS].label,
        level: def.level,
        hp: def.hpBase + def.level * 5,
      }}
      winnerId={b.winnerCharId}
      myCharId={myChar.id}
    />
  );
}
