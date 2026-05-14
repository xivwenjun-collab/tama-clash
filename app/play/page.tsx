import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { activeTasks, characters } from "@/lib/schema";
import { refreshAp } from "@/lib/game/ap";
import { FORMS } from "@/lib/game/forms";
import { TASKS } from "@/lib/game/constants";
import PlayClient from "./PlayClient";

export default async function PlayPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const db = await getDb();
  const charRows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, user.id));
  const char0 = charRows[0];
  if (!char0) redirect("/onboarding");

  const char = await refreshAp(char0.id);

  const tasks = await db
    .select()
    .from(activeTasks)
    .where(
      and(eq(activeTasks.characterId, char.id), eq(activeTasks.claimed, false)),
    );

  return (
    <PlayClient
      user={{ nickname: user.nickname, rescueCode: user.rescueCode }}
      char={char}
      form={FORMS[char.form as keyof typeof FORMS]}
      tasks={tasks}
      taskDefs={TASKS}
    />
  );
}
