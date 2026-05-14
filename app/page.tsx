import { redirect } from "next/navigation";
import { getCurrentCharacter, getCurrentUser } from "@/lib/auth";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const char = await getCurrentCharacter();
  if (!char) redirect("/onboarding");
  redirect("/play");
}
