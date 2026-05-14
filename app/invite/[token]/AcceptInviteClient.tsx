"use client";

import { useTransition, useState } from "react";
import { acceptInviteAction } from "../../actions/friends";

export default function AcceptInviteClient({ token }: { token: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function accept() {
    setError(null);
    const fd = new FormData();
    fd.set("token", token);
    startTransition(async () => {
      const r = await acceptInviteAction(fd);
      if (r?.error) setError(r.error);
    });
  }

  return (
    <>
      <button className="btn btn-primary w-full" disabled={pending} onClick={accept}>
        {pending ? "处理中..." : "接受邀请，加为好友"}
      </button>
      {error && <div className="text-bad text-sm mt-3">{error}</div>}
    </>
  );
}
