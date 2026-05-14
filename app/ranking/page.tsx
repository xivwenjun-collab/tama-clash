import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { characters, users } from "@/lib/schema";
import { getCurrentUser } from "@/lib/auth";
import { FORMS } from "@/lib/game/forms";

export default async function RankingPage() {
  const me = await getCurrentUser();
  if (!me) redirect("/login");

  const db = await getDb();
  const top = await db
    .select()
    .from(characters)
    .orderBy(desc(characters.rankPoints))
    .limit(50);

  const userMap: Record<string, string> = {};
  if (top.length > 0) {
    const us = await db
      .select()
      .from(users)
      .where(
        inArray(
          users.id,
          top.map((c) => c.userId),
        ),
      );
    for (const u of us) userMap[u.id] = u.nickname;
  }

  return (
    <div className="flex-1 px-4 py-6 max-w-3xl mx-auto w-full">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-bold">🏆 排行榜</h1>
        <Link href="/play" className="btn btn-ghost text-sm py-1.5 px-3">
          ← 返回
        </Link>
      </div>

      {top.length === 0 ? (
        <div className="card p-6 text-center muted">还没有人上榜</div>
      ) : (
        <div className="card overflow-hidden">
          {top.map((c, i) => {
            const isMe = c.userId === me.id;
            const form = FORMS[c.form as keyof typeof FORMS];
            return (
              <div
                key={c.id}
                className={`flex items-center gap-3 px-4 py-3 border-b border-[var(--border)] last:border-0 ${
                  isMe ? "bg-[var(--accent)]/10" : ""
                }`}
              >
                <div className="w-8 text-center font-bold text-lg">
                  {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                </div>
                <div className="text-3xl">{form.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className="truncate">
                    <span className="font-medium">{c.name}</span>
                    <span className="muted text-xs ml-2">
                      @{userMap[c.userId] ?? "?"}
                    </span>
                    {isMe && <span className="chip ml-2">我</span>}
                  </div>
                  <div className="text-xs muted">
                    Lv {c.level} · {c.wins}胜 {c.losses}负
                  </div>
                </div>
                <div className="font-bold text-accent">{c.rankPoints}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
