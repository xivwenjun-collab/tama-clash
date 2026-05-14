"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { BattleLogEntry } from "@/lib/game/battle";

interface Combatant {
  id: string;
  name: string;
  emoji: string;
  formLabel: string;
  level: number;
  hp: number;
}

export default function BattleClient({
  log,
  attacker,
  defender,
  winnerId,
  myCharId,
}: {
  log: BattleLogEntry[];
  attacker: Combatant;
  defender: Combatant;
  winnerId: string | null;
  myCharId: string;
}) {
  const [revealedCount, setRevealedCount] = useState(0);
  const [skipped, setSkipped] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (skipped) {
      setRevealedCount(log.length);
      return;
    }
    if (revealedCount >= log.length) return;
    // 第一条立即显示，其余每条 300ms
    const delay = revealedCount === 0 ? 0 : 300;
    const t = setTimeout(() => setRevealedCount((c) => c + 1), delay);
    return () => clearTimeout(t);
  }, [revealedCount, log.length, skipped]);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [revealedCount]);

  const finished = revealedCount >= log.length;
  const youWon = winnerId === myCharId;
  const draw = winnerId === null;
  // 段位分变化（从"我"的视角）：赢 +25 / 输 -20 / 平 0
  const myDelta = draw ? 0 : youWon ? 25 : -20;

  // 实时 HP（用 log 里的 remaining）
  let hpA = attacker.hp;
  let hpB = defender.hp;
  for (let i = 0; i < revealedCount; i++) {
    const r = log[i]?.remaining;
    if (r) {
      if (r[attacker.id] !== undefined) hpA = r[attacker.id];
      if (r[defender.id] !== undefined) hpB = r[defender.id];
    }
  }
  hpA = Math.max(0, hpA);
  hpB = Math.max(0, hpB);

  return (
    <div className="flex-1 px-4 py-6 max-w-2xl mx-auto w-full">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold">⚔️ 战斗记录</h1>
        <Link href="/play" className="btn btn-ghost text-sm py-1.5 px-3">
          ← 返回
        </Link>
      </div>

      {/* 双方面板 */}
      <div className="card p-4 mb-4">
        <div className="grid grid-cols-2 gap-3">
          {[attacker, defender].map((c, i) => {
            const hp = i === 0 ? hpA : hpB;
            const pct = (hp / c.hp) * 100;
            return (
              <div key={c.id} className="text-center">
                <div className="text-5xl">{c.emoji}</div>
                <div className="text-sm font-medium mt-1">
                  {c.name}
                  <span className="chip ml-1">Lv {c.level}</span>
                </div>
                <div className="text-xs muted">{c.formLabel}</div>
                <div className="bar bar-hp mt-2">
                  <span style={{ width: `${pct}%` }} />
                </div>
                <div className="text-xs muted mt-1">
                  HP {hp} / {c.hp}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 战斗 log */}
      <div
        ref={containerRef}
        className="card p-4 mb-4 max-h-[50vh] overflow-y-auto"
      >
        <div className="flex flex-col gap-1.5 text-sm">
          {log.slice(0, revealedCount).map((entry, i) => (
            <div
              key={i}
              className={`leading-relaxed ${
                entry.text.includes("🏆")
                  ? "text-accent font-bold mt-2"
                  : entry.text.includes("⚔️")
                    ? "muted text-xs uppercase tracking-wider mb-1"
                    : ""
              }`}
            >
              {entry.round > 0 && entry.text.includes("造成") && (
                <span className="chip mr-1">R{entry.round}</span>
              )}
              {entry.text}
            </div>
          ))}
        </div>
      </div>

      {!finished ? (
        <button
          className="btn btn-ghost w-full"
          onClick={() => setSkipped(true)}
        >
          跳过动画 →
        </button>
      ) : (
        <div className="card p-4 text-center">
          <div className="text-3xl mb-2">
            {draw ? "🤝" : youWon ? "🎉" : "😭"}
          </div>
          <div className="font-bold text-lg mb-1">
            {draw ? "平局" : youWon ? "你赢了！" : "你输了"}
          </div>
          <div className="text-sm muted mb-3">
            段位分 {myDelta > 0 ? "+" : ""}
            {myDelta}
          </div>
          <div className="flex gap-2 justify-center">
            <Link href="/friends" className="btn btn-ghost">
              再来一场
            </Link>
            <Link href="/play" className="btn btn-primary">
              回养成
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
