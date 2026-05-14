"use client";

import { useState, useTransition } from "react";
import type { FormDef } from "@/lib/game/forms";
import { chooseCharacterAction } from "../actions/character";

export default function OnboardingClient({
  forms,
  nickname,
  rescueCode,
}: {
  forms: FormDef[];
  nickname: string;
  rescueCode: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const [petName, setPetName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function onConfirm() {
    setError(null);
    if (!selected) {
      setError("请先选一个形象");
      return;
    }
    if (!petName.trim()) {
      setError("给它起个名字");
      return;
    }
    const fd = new FormData();
    fd.set("form", selected);
    fd.set("name", petName.trim());
    startTransition(async () => {
      const r = await chooseCharacterAction(fd);
      if (r && "error" in r && r.error) setError(r.error);
    });
  }

  return (
    <div className="flex-1 px-4 py-8 max-w-4xl mx-auto w-full">
      <div className="mb-6 text-center">
        <h1 className="text-3xl font-bold">嗨，{nickname}</h1>
        <p className="muted mt-1">选一个小伙伴，开始你们的故事</p>
      </div>

      <div className="card p-4 mb-5 flex items-center gap-3 border-[var(--accent)]/40">
        <div className="text-2xl">🔑</div>
        <div className="flex-1 text-sm">
          <div className="font-medium mb-0.5">这是你的救援码，请保存好</div>
          <div className="muted text-xs">
            换设备 / 清浏览器后用它就能回来。也能在右上角找到。
          </div>
        </div>
        <div className="font-mono text-lg tracking-widest text-accent">
          {rescueCode}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-6">
        {forms.map((f) => {
          const active = selected === f.key;
          return (
            <button
              key={f.key}
              onClick={() => setSelected(f.key)}
              className={`card p-4 text-left transition-all ${
                active
                  ? "ring-2 ring-[var(--accent)] scale-[1.02]"
                  : "hover:bg-white/3"
              }`}
            >
              <div className="text-5xl mb-2 text-center">{f.emoji}</div>
              <div className="font-bold text-center mb-1">
                {f.label}
                <span className="chip ml-1">{f.archetype}</span>
              </div>
              <div className="text-xs muted text-center mb-3">{f.tagline}</div>
              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-xs">
                <span className="muted">HP</span>
                <span className="text-right">{f.hpBase}</span>
                <span className="muted">攻</span>
                <span className="text-right">{f.atk}</span>
                <span className="muted">防</span>
                <span className="text-right">{f.def}</span>
                <span className="muted">速</span>
                <span className="text-right">{f.spd}</span>
              </div>
            </button>
          );
        })}
      </div>

      {selected && (
        <div className="card p-5 mb-4">
          <div className="text-sm muted mb-1">天赋技能</div>
          <div className="text-sm">
            ✨ {forms.find((f) => f.key === selected)?.innateSkill}
          </div>
        </div>
      )}

      <div className="card p-5 flex flex-col gap-3">
        <label className="text-sm muted">给它起个名字</label>
        <input
          className="input"
          placeholder="比如 旺财、布丁、小可爱..."
          value={petName}
          onChange={(e) => setPetName(e.target.value)}
          maxLength={12}
        />
        {error && <div className="text-bad text-sm">{error}</div>}
        <button
          className="btn btn-primary"
          onClick={onConfirm}
          disabled={pending || !selected || !petName.trim()}
        >
          {pending ? "创建中..." : "就是它了 →"}
        </button>
      </div>
    </div>
  );
}
