import { ExternalLink, MessageCircle } from "lucide-react";
import { TAWK_DASHBOARD_URL } from "@/lib/tawk/const";

const statCard = "h-full rounded-2xl border bg-card p-4";
const statLabel = "flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground";

/** Dashboard stat card for the tawk.to chat. tawk.to has no API for listing chats, so this links to its dashboard. */
export function TawkStats() {
  return (
    <a href={TAWK_DASHBOARD_URL} target="_blank" rel="noreferrer" className="col-span-2">
      <div className={`${statCard} hover:border-primary/40`}>
        <div className={statLabel}><MessageCircle className="size-4" /> Live chat</div>
        <p className="mt-2 font-display text-xl font-bold">Open tawk.to</p>
        <p className="mt-1 text-xs text-muted-foreground">Answer messages in the tawk.to dashboard or app.</p>
      </div>
    </a>
  );
}

/** Replaces the built-in inbox while tawk.to is on: chats are answered in tawk.to, not here. */
export function TawkConversations({ heading = true }: { heading?: boolean }) {
  return (
    <section className="rounded-2xl border bg-card p-4">
      <div className="flex items-center gap-2">
        {heading && <h2 className="mr-auto font-semibold">Live chat</h2>}
        <a
          href={TAWK_DASHBOARD_URL}
          target="_blank"
          rel="noreferrer"
          className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground">
          Answer in tawk.to <ExternalLink className="size-3.5" />
        </a>
      </div>
      <p className="mt-3 text-sm text-muted-foreground">
        The website chat runs on tawk.to. Visitors&apos; messages arrive in the tawk.to dashboard and mobile app, where you
        reply, assign chats and see which page each visitor is on.
      </p>
    </section>
  );
}
