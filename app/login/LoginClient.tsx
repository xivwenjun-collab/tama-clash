"use client";

import { useState, useTransition } from "react";
import { createAccountAction, restoreAccountAction } from "../actions/auth";

export default function LoginClient() {
  const [tab, setTab] = useState<"new" | "restore">("new");
  const [nickname, setNickname] = useState("");
  const [rescueInput, setRescueInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const fd = new FormData();
    fd.set("nickname", nickname);
    startTransition(async () => {
      const r = await createAccountAction(fd);
      if (r?.error) setError(r.error);
      // 成功后服务端 cookie 写入会触发 /login 重新渲染并重定向到 /onboarding
    });
  }

  function onRestore(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const fd = new FormData();
    fd.set("rescue_code", rescueInput);
    startTransition(async () => {
      const r = await restoreAccountAction(fd);
      if (r?.error) setError(r.error);
      // cookie 写入会触发 /login 重新渲染并重定向
    });
  }

  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div className="card p-7 w-full max-w-md">
        <div className="text-center mb-5">
          <div className="text-5xl mb-2">🐾</div>
          <h1 className="text-2xl font-bold">Tama Clash</h1>
          <p className="muted text-sm mt-1">朋友养成对战</p>
        </div>

        <div className="flex gap-2 mb-5">
          <button
            className={`flex-1 py-2 rounded-lg text-sm font-medium ${
              tab === "new" ? "bg-white/10" : "muted"
            }`}
            onClick={() => setTab("new")}
          >
            新账号
          </button>
          <button
            className={`flex-1 py-2 rounded-lg text-sm font-medium ${
              tab === "restore" ? "bg-white/10" : "muted"
            }`}
            onClick={() => setTab("restore")}
          >
            用救援码恢复
          </button>
        </div>

        {tab === "new" ? (
          <form onSubmit={onCreate} className="flex flex-col gap-3">
            <label className="text-sm muted">起一个昵称</label>
            <input
              className="input"
              placeholder="比如 小明 / xiaoming"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              maxLength={20}
            />
            {error && <div className="text-bad text-sm">{error}</div>}
            <button className="btn btn-primary" disabled={pending}>
              {pending ? "创建中..." : "开始养宠物"}
            </button>
          </form>
        ) : (
          <form onSubmit={onRestore} className="flex flex-col gap-3">
            <label className="text-sm muted">输入救援码</label>
            <input
              className="input font-mono tracking-widest"
              placeholder="XXXX-XXXX"
              value={rescueInput}
              onChange={(e) => setRescueInput(e.target.value)}
              maxLength={9}
            />
            {error && <div className="text-bad text-sm">{error}</div>}
            <button className="btn btn-primary" disabled={pending}>
              {pending ? "恢复中..." : "恢复账号"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
