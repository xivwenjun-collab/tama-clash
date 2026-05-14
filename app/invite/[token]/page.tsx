import Link from "next/link";
import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { characters, inviteLinks, users } from "@/lib/schema";
import { getCurrentUser } from "@/lib/auth";
import { FORMS } from "@/lib/game/forms";
import AcceptInviteClient from "./AcceptInviteClient";

export default async function InvitePage(props: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await props.params;
  const db = await getDb();
  const linkRows = await db
    .select()
    .from(inviteLinks)
    .where(eq(inviteLinks.token, token));
  const link = linkRows[0];
  if (!link) {
    return (
      <Center>
        <div className="text-5xl mb-3">🤔</div>
        <h1 className="text-xl font-bold mb-2">邀请链接无效</h1>
        <p className="muted text-sm mb-4">可能是用错了链接？</p>
        <Link href="/" className="btn btn-primary">
          回首页
        </Link>
      </Center>
    );
  }

  const inviterRows = await db
    .select()
    .from(users)
    .where(eq(users.id, link.inviterUserId));
  const inviter = inviterRows[0];
  const inviterCharRows = await db
    .select()
    .from(characters)
    .where(eq(characters.userId, link.inviterUserId));
  const inviterChar = inviterCharRows[0];

  const me = await getCurrentUser();

  return (
    <Center>
      <div className="text-5xl mb-2">
        {inviterChar
          ? FORMS[inviterChar.form as keyof typeof FORMS].emoji
          : "🐾"}
      </div>
      <h1 className="text-xl font-bold mb-1">
        {inviter?.nickname ?? "朋友"} 邀请你来玩
      </h1>
      {inviterChar && (
        <p className="muted text-sm mb-4">
          Ta 的小宠物：{inviterChar.name} · Lv {inviterChar.level}
        </p>
      )}

      {me ? (
        <AcceptInviteClient token={token} />
      ) : (
        <>
          <p className="muted text-sm mb-4">
            先登录或注册一下，就能成为好友啦
          </p>
          <Link
            href={`/login?next=/invite/${token}`}
            className="btn btn-primary"
          >
            去登录
          </Link>
        </>
      )}
    </Center>
  );
}

function Center({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex-1 flex items-center justify-center px-4">
      <div className="card p-7 w-full max-w-md text-center">{children}</div>
    </div>
  );
}
