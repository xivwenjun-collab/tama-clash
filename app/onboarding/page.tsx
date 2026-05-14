import { redirect } from "next/navigation";
import { getCurrentCharacter, getCurrentUser } from "@/lib/auth";
import { FORM_LIST } from "@/lib/game/forms";
import OnboardingClient from "./OnboardingClient";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const char = await getCurrentCharacter();
  if (char) redirect("/play");

  return (
    <OnboardingClient
      forms={FORM_LIST}
      nickname={user.nickname}
      rescueCode={user.rescueCode}
    />
  );
}
