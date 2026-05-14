import { redirect } from "next/navigation";
import LoginClient from "./LoginClient";
import { getCurrentCharacter, getCurrentUser } from "@/lib/auth";

function safeNext(raw: string | string[] | undefined): string {
  const s = Array.isArray(raw) ? raw[0] : raw;
  if (!s) return "";
  // 只允许相对路径，防 open redirect
  if (s.startsWith("/") && !s.startsWith("//")) return s;
  return "";
}

export default async function LoginPage(props: {
  searchParams: Promise<{ next?: string }>;
}) {
  const sp = await props.searchParams;
  const next = safeNext(sp.next);

  const user = await getCurrentUser();
  if (user) {
    const char = await getCurrentCharacter();
    if (next) redirect(next);
    if (char) redirect("/play");
    redirect("/onboarding");
  }
  return <LoginClient />;
}
