"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { Character, ActiveTask } from "@/lib/schema";
import type { FormDef } from "@/lib/game/forms";
import type { TaskDef, TaskType } from "@/lib/game/constants";
import { claimTaskAction, startTaskAction } from "../actions/tasks";
import { logoutAction } from "../actions/auth";
import { EXP_PER_LEVEL } from "@/lib/game/constants";

function fmtRemain(sec: number) {
  if (sec <= 0) return "可领取";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m ${s}s`;
  return `${s}s`;
}

export default function PlayClient({
  user,
  char,
  form,
  tasks,
  taskDefs,
}: {
  user: { nickname: string; rescueCode: string };
  char: Character;
  form: FormDef;
  tasks: ActiveTask[];
  taskDefs: Record<TaskType, TaskDef>;
}) {
  const router = useRouter();
  const [now, setNow] = useState(() => Date.now());
  const [toast, setToast] = useState<string | null>(null);
  const [showRescue, setShowRescue] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const apPct = Math.min(100, (char.apCurrent / char.apMax) * 100);
  const expPct = Math.min(100, (char.exp / EXP_PER_LEVEL) * 100);

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  }

  function start(task: TaskType) {
    const fd = new FormData();
    fd.set("task", task);
    startTransition(async () => {
      const r = await startTaskAction(fd);
      if (r?.error) flash(r.error);
      else if (task === "cultivate" && r?.ok) {
        flash(`修炼成功！技能点 +1${r.leveledUp ? `（升 ${r.leveledUp} 级！）` : ""}`);
        router.refresh();
      } else if (r?.ok) {
        router.refresh();
      }
    });
  }

  function claim(id: string) {
    const fd = new FormData();
    fd.set("id", id);
    startTransition(async () => {
      const r = await claimTaskAction(fd);
      if (r?.error) flash(r.error);
      else {
        if (r?.summary) flash(r.summary);
        router.refresh();
      }
    });
  }

  return (
    <div className="flex-1 px-4 py-6 max-w-3xl mx-auto w-full">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 card px-4 py-2 text-sm shadow-lg">
          {toast}
        </div>
      )}

      {/* 顶栏 */}
      <div className="flex items-center justify-between mb-5 gap-2 flex-wrap">
        <div className="text-sm muted flex items-center gap-2 min-w-0">
          <span className="truncate max-w-[8em]">👤 {user.nickname}</span>
          <button
            className="chip hover:bg-white/10 shrink-0"
            onClick={() => setShowRescue(true)}
            title="查看救援码"
          >
            🔑
          </button>
        </div>
        <div className="flex gap-2 shrink-0">
          <Link href="/friends" className="btn btn-ghost text-sm py-1.5 px-3">
            好友
          </Link>
          <Link href="/ranking" className="btn btn-ghost text-sm py-1.5 px-3">
            排行榜
          </Link>
          <form action={logoutAction}>
            <button className="btn btn-ghost text-sm py-1.5 px-3" type="submit">
              退出
            </button>
          </form>
        </div>
      </div>

      {showRescue && (
        <div
          className="fixed inset-0 z-40 bg-black/60 flex items-center justify-center px-4"
          onClick={() => setShowRescue(false)}
        >
          <div
            className="card p-6 max-w-sm w-full text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="text-3xl mb-2">🔑</div>
            <h3 className="font-bold mb-1">救援码</h3>
            <p className="muted text-sm mb-4">
              保存好它。换设备 / 清浏览器后用它就能回来。
            </p>
            <div className="bg-black/40 border border-[var(--border)] rounded-xl p-3 mb-4 font-mono text-xl tracking-widest">
              {user.rescueCode}
            </div>
            <button
              className="btn btn-primary w-full"
              onClick={() => setShowRescue(false)}
            >
              知道啦
            </button>
          </div>
        </div>
      )}

      {/* 角色卡 */}
      <div className="card p-5 mb-4">
        <div className="flex items-center gap-4">
          <div className="text-7xl">{form.emoji}</div>
          <div className="flex-1">
            <div className="flex items-baseline gap-2">
              <h2 className="text-2xl font-bold">{char.name}</h2>
              <span className="chip">{form.label}</span>
              <span className="chip">Lv {char.level}</span>
            </div>
            <div className="muted text-sm mt-1">{form.tagline}</div>
            <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm">
              <span>💰 金币 {char.money}</span>
              <span>✨ 技能点 {char.skillPoints}</span>
              <span>⚔️ 攻 {char.atk}</span>
              <span>🛡️ 防 {char.def}</span>
              <span>💨 速 {char.spd}</span>
              <span>❤️ HP {char.hpBase + char.level * 5}</span>
            </div>
          </div>
        </div>

        <div className="mt-4">
          <div className="flex justify-between text-xs muted mb-1">
            <span>行动力 AP</span>
            <span>
              {char.apCurrent} / {char.apMax}
            </span>
          </div>
          <div className="bar bar-ap">
            <span style={{ width: `${apPct}%` }} />
          </div>
        </div>
        <div className="mt-2">
          <div className="flex justify-between text-xs muted mb-1">
            <span>经验</span>
            <span>
              {char.exp} / {EXP_PER_LEVEL}
            </span>
          </div>
          <div className="bar bar-exp">
            <span style={{ width: `${expPct}%` }} />
          </div>
        </div>
        <div className="mt-3 text-xs muted">
          🏆 战绩 {char.wins}胜 {char.losses}负 · 段位分 {char.rankPoints}
        </div>
      </div>

      {/* 进行中的任务 */}
      {tasks.length > 0 && (
        <div className="card p-4 mb-4">
          <div className="text-sm muted mb-3">进行中</div>
          <div className="flex flex-col gap-2">
            {tasks.map((t) => {
              const def = taskDefs[t.taskType as TaskType];
              const remainSec = Math.max(
                0,
                Math.ceil((t.completesAt - now) / 1000),
              );
              const totalSec = Math.max(
                1,
                Math.ceil((t.completesAt - t.startedAt) / 1000),
              );
              const pct = Math.min(
                100,
                ((totalSec - remainSec) / totalSec) * 100,
              );
              const ready = remainSec === 0;
              return (
                <div
                  key={t.id}
                  className="flex items-center gap-3 bg-black/20 rounded-xl p-3 border border-[var(--border)]"
                >
                  <div className="text-3xl">{def.emoji}</div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{def.label}</div>
                    <div className="bar mt-1.5" style={{ height: 6 }}>
                      <span
                        style={{
                          width: `${pct}%`,
                          background: ready
                            ? "linear-gradient(90deg,#6ee7b7,#34d399)"
                            : "linear-gradient(90deg,#60a5fa,#a78bfa)",
                        }}
                      />
                    </div>
                    <div className="text-xs muted mt-1">
                      {fmtRemain(remainSec)}
                    </div>
                  </div>
                  <button
                    className="btn btn-primary text-sm py-1.5 px-3"
                    disabled={!ready || pending}
                    onClick={() => claim(t.id)}
                  >
                    领取
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 任务列表 */}
      <div className="card p-4">
        <div className="text-sm muted mb-3">今日任务</div>
        <div className="grid grid-cols-2 gap-3">
          {(Object.keys(taskDefs) as TaskType[]).map((k) => {
            const t = taskDefs[k];
            const insufficientAp = char.apCurrent < t.apCost;
            return (
              <div key={k} className="bg-black/20 rounded-xl p-3 border border-[var(--border)] flex flex-col">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-2xl">{t.emoji}</span>
                  <span className="font-medium">{t.label}</span>
                </div>
                <div className="text-xs muted mb-2 flex-1">{t.description}</div>
                <div className="flex items-center justify-between text-xs">
                  <span className="chip">⚡ {t.apCost} AP</span>
                  <button
                    className="btn btn-primary text-xs py-1.5 px-3"
                    disabled={pending || insufficientAp}
                    onClick={() => start(k)}
                  >
                    {insufficientAp ? "AP 不足" : "开始"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
        <div className="text-xs muted mt-3">
          🍱 今日还能吃 {Math.max(0, 3 - char.eatCountToday)} 次。每天 04:00 自动刷新行动力。
        </div>
      </div>
    </div>
  );
}
