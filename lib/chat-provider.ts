import { db } from "@/lib/db";
import { SMARTSUPP_CHAT_KEY } from "@/lib/smartsupp/const";
import { TAWK_ENABLED } from "@/lib/tawk/const";

/**
 * Which live chat the site runs. The system admin picks it at /admin/system; it is stored in the `settings` table,
 * so changing it needs no redeploy. Keys and ids stay in the environment (they are never stored in the database).
 */
export type ChatProvider = "smartsupp" | "tawk" | "builtin";

const KEY = "chat_provider";

/** The order used when nothing is saved, or the saved provider is no longer configured. */
const FALLBACK_ORDER: ChatProvider[] = ["smartsupp", "tawk", "builtin"];

export const PROVIDER_INFO: Record<ChatProvider, { label: string; description: string; env: string[] }> = {
  smartsupp: {
    label: "Smartsupp",
    description: "Smartsupp chat box. Answer in the Smartsupp app, with its contact form and automated messages.",
    env: ["NEXT_PUBLIC_SMARTSUPP_KEY"],
  },
  tawk: {
    label: "tawk.to",
    description: "tawk.to chat box. Answer in the tawk.to dashboard or app. tawk.to ends idle chats by itself after about 20 minutes.",
    env: ["NEXT_PUBLIC_TAWK_PROPERTY_ID"],
  },
  builtin: {
    label: "Built-in chat",
    description: "The chat built into this site. Answer in the Support inbox in this admin area.",
    env: [],
  },
};

const isProvider = (v: unknown): v is ChatProvider => v === "smartsupp" || v === "tawk" || v === "builtin";

function isAvailable(p: ChatProvider) {
  if (p === "smartsupp") return !!SMARTSUPP_CHAT_KEY;
  if (p === "tawk") return TAWK_ENABLED;
  return true;
}

/** Providers that are configured in the environment. The built-in chat is always available. */
export function availableProviders(): ChatProvider[] {
  return FALLBACK_ORDER.filter(isAvailable);
}

/** The saved choice (even if it is no longer available), or null when nothing is saved or the database is down. */
export async function getSavedChatProvider(): Promise<ChatProvider | null> {
  try {
    const sql = await db();
    const rows = await sql<{ value: string }[]>`select value from settings where key = ${KEY}`;
    return isProvider(rows[0]?.value) ? rows[0].value : null;
  } catch {
    return null;
  }
}

/**
 * The provider the site uses right now. Never throws: if nothing is saved, the saved provider is not configured,
 * or the database cannot be reached, it falls back to Smartsupp, then tawk.to, then the built-in chat.
 */
export async function getChatProvider(): Promise<ChatProvider> {
  const saved = await getSavedChatProvider();
  if (saved && isAvailable(saved)) return saved;
  return FALLBACK_ORDER.find(isAvailable) ?? "builtin";
}

/** Saves the choice. Throws if the provider is not configured or the database fails (the caller shows the error). */
export async function setChatProvider(p: ChatProvider) {
  if (!isProvider(p) || !isAvailable(p)) throw new Error(`${PROVIDER_INFO[p]?.label ?? "That provider"} is not set up.`);
  const sql = await db();
  await sql`
    insert into settings (key, value) values (${KEY}, ${p})
    on conflict (key) do update set value = excluded.value, updated_at = now()`;
}

export { isProvider };
