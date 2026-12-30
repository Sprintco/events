import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { currentAdmin } from "@/lib/auth";
import { PROVIDER_INFO, availableProviders, getChatProvider, getSavedChatProvider, type ChatProvider } from "@/lib/chat-provider";
import { ChatProviderForm, type ProviderOption } from "./system-client";

const ORDER: ChatProvider[] = ["smartsupp", "tawk", "builtin"];

async function System() {
  const me = await currentAdmin();
  if (!me) redirect("/admin/login");
  if (me.must_change) redirect("/admin/account");
  if (me.role !== "super") redirect("/admin"); // regular admins never see this page

  const [current, saved] = await Promise.all([getChatProvider(), getSavedChatProvider()]);
  const available = availableProviders();
  const options: ProviderOption[] = ORDER.map((id) => ({
    id,
    label: PROVIDER_INFO[id].label,
    description: PROVIDER_INFO[id].description,
    available: available.includes(id),
    missing: available.includes(id) ? [] : PROVIDER_INFO[id].env,
  }));

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Link href="/admin" className="text-sm text-muted-foreground hover:text-foreground">← Dashboard</Link>
      <h1 className="mt-2 text-3xl font-bold">System</h1>
      <p className="mt-1 text-sm text-muted-foreground">Settings only the system admin can change.</p>
      {saved && saved !== current && (
        <p className="mt-4 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm">
          The saved choice, {PROVIDER_INFO[saved].label}, is not set up any more, so the site is using{" "}
          {PROVIDER_INFO[current].label} instead.
        </p>
      )}
      <div className="mt-6">
        <ChatProviderForm key={current} options={options} current={current} />
      </div>
    </main>
  );
}

export default function SystemPage() {
  return (
    <Suspense fallback={<p className="px-4 py-10 text-muted-foreground sm:px-6">Loading…</p>}>
      <System />
    </Suspense>
  );
}
