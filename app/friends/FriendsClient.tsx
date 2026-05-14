"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { createInviteLinkAction } from "../actions/friends";
import { challengeFriendAction } from "../actions/battle";

interface Friend {
  userId: string;
  nickname: string;
  char: {
    id: string;
    name: string;
    form: string;
    level: number;
    rankPoints: number;
    wins: number;
    losses: number;
    formEmoji: string;
    formLabel: string;
  } | null;
  challengedToday: number;
}

interface RecentReceived {
  id: string;
  attackerName: string;
  attackerEmoji: string;
  winnerCharId: string | null;
  myCharId: string;
  createdAt: number;
}

export default function FriendsClient({
  friends,
  perFriendLimit,
  recentReceived,
}: {
  friends: Friend[];
  myCharId: string;
  perFriendLimit: number;
  recentReceived: RecentReceived[];
}) {
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function genInvite() {
    setError(null);
    startTransition(async () => {
      const r = await createInviteLinkAction();
      if (r?.token) {
        const url = `${window.location.origin}/invite/${r.token}`;
        setInviteUrl(url);
        setCopied(false);
      }
    });
  }

  function copyInvite() {
    if (!inviteUrl) return;
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function challenge(opponentUserId: string) {
    setError(null);
    const fd = new FormData();
    fd.set("opponent_user_id", opponentUserId);
    startTransition(async () => {
      const r = await challengeFriendAction(fd);
      if (r?.error) setError(r.error);
    });
  }

  return (
    <div className="flex-1 px-4 py-6 max-w-3xl mx-auto w-full">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-bold">好友</h1>
        <Link href="/play" className="btn btn-ghost text-sm py-1.5 px-3">
          ← 返回
        </Link>
      </div>

      <div className="card p-5 mb-4">
        <div className="text-sm muted mb-2">📩 邀请朋友</div>
        <p className="text-sm mb-3">
          生成一个邀请链接，发给朋友。Ta 打开后会自动加你为好友。
        </p>
        {!inviteUrl ? (
          <button
            className="btn btn-primary"
            onClick={genInvite}
            disabled={pending}
          >
            {pending ? "生成中..." : "生成邀请链接"}
          </button>
        ) : (
          <div className="flex gap-2 items-center">
            <input
              className="input flex-1 font-mono text-xs"
              value={inviteUrl}
              readOnly
            />
            <button className="btn btn-primary text-sm py-2 px-3" onClick={copyInvite}>
              {copied ? "已复制 ✓" : "复制"}
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="card p-3 mb-3 text-sm text-bad border-bad/30">
          {error}
        </div>
      )}

      {recentReceived.length > 0 && (
        <div className="card p-4 mb-4">
          <div className="text-sm muted mb-3">📬 最近被挑战</div>
          <div className="flex flex-col gap-2">
            {recentReceived.map((b) => {
              const youWon = b.winnerCharId === b.myCharId;
              const draw = b.winnerCharId === null;
              return (
                <Link
                  key={b.id}
                  href={`/battle/${b.id}`}
                  className="flex items-center justify-between bg-black/20 rounded-xl p-3 border border-[var(--border)] hover:bg-black/30"
                >
                  <div className="flex items-center gap-2 text-sm">
                    <span className="text-2xl">{b.attackerEmoji}</span>
                    <span>{b.attackerName} 来踢馆</span>
                  </div>
                  <span
                    className={`chip ${
                      youWon
                        ? "text-good border-good/40"
                        : draw
                          ? "text-muted"
                          : "text-bad border-bad/40"
                    }`}
                  >
                    {youWon ? "你赢了" : draw ? "平局" : "你输了"}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      <div className="card p-4">
        <div className="text-sm muted mb-3">
          👥 我的好友 ({friends.length})
        </div>
        {friends.length === 0 ? (
          <div className="text-sm muted py-6 text-center">
            还没有好友，生成邀请链接发给朋友吧 ↑
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {friends.map((f) => {
              const c = f.char;
              const remaining = c ? perFriendLimit - f.challengedToday : 0;
              return (
                <div
                  key={f.userId}
                  className="flex items-center gap-3 bg-black/20 rounded-xl p-3 border border-[var(--border)]"
                >
                  <div className="text-3xl">{c?.formEmoji ?? "❓"}</div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium truncate">
                      {f.nickname}
                      {c && (
                        <span className="muted text-xs ml-2">
                          {c.name} · Lv {c.level}
                        </span>
                      )}
                    </div>
                    {c && (
                      <div className="text-xs muted">
                        🏆 {c.rankPoints}分 · {c.wins}胜 {c.losses}负
                      </div>
                    )}
                  </div>
                  <button
                    className="btn btn-primary text-sm py-1.5 px-3"
                    disabled={pending || !c || remaining <= 0}
                    onClick={() => challenge(f.userId)}
                  >
                    {!c
                      ? "对方未选角"
                      : remaining <= 0
                        ? "今日额度满"
                        : `挑战 (${remaining}/${perFriendLimit})`}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
