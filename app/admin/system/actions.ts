"use server";

import { revalidatePath } from "next/cache";
import { currentAdmin } from "@/lib/auth";
import { PROVIDER_INFO, isProvider, setChatProvider } from "@/lib/chat-provider";

export type SystemState = { error?: string; ok?: string };

/**
 * Saves which live chat the site runs. Only the system admin (role "super") may do this: the check is here,
 * on the server, so it does not depend on the link being hidden from other admins.
 */
export async function saveChatProvider(_prev: SystemState, form: FormData): Promise<SystemState> {
  const me = await currentAdmin();
  if (!me || me.role !== "super" || me.must_change) return { error: "Only the system admin can change this." };

  const choice = form.get("provider");
  if (!isProvider(choice)) return { error: "Choose one of the options." };

  try {
    await setChatProvider(choice);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Could not save. Try again." };
  }
  revalidatePath("/admin/system");
  revalidatePath("/admin");
  revalidatePath("/admin/chat");
  return { ok: `Saved. The site now uses ${PROVIDER_INFO[choice].label}.` };
}
