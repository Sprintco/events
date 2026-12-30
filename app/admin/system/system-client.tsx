"use client";

import { useActionState, useState } from "react";
import { saveChatProvider, type SystemState } from "./actions";

export type ProviderOption = {
  id: string;
  label: string;
  description: string;
  available: boolean;
  /** Names of the environment variables that are missing (never their values). */
  missing: string[];
};

export function ChatProviderForm({ options, current }: { options: ProviderOption[]; current: string }) {
  const [state, action, pending] = useActionState<SystemState, FormData>(saveChatProvider, {});
  const [choice, setChoice] = useState(current);
  return (
    <form action={action} className="space-y-4 rounded-2xl border bg-card p-5">
      <fieldset className="space-y-2">
        <legend className="font-semibold">Live chat on the website</legend>
        {options.map((o) => (
          <label
            key={o.id}
            className={`flex items-start gap-3 rounded-xl border p-4 ${
              o.available ? "cursor-pointer hover:border-primary/40" : "cursor-not-allowed opacity-60"
            } ${choice === o.id ? "border-primary bg-primary/5" : ""}`}>
            <input
              type="radio"
              name="provider"
              value={o.id}
              checked={choice === o.id}
              disabled={!o.available}
              onChange={() => setChoice(o.id)}
              className="mt-1 size-4 accent-[var(--primary)]"
            />
            <span className="min-w-0 flex-1">
              <span className="block font-medium">
                {o.label}
                {o.id === current && (
                  <span className="ml-2 rounded-full bg-secondary px-2 py-0.5 text-[11px] font-semibold">Active now</span>
                )}
              </span>
              <span className="mt-0.5 block text-sm text-muted-foreground">{o.description}</span>
              {!o.available && (
                <span className="mt-1 block text-xs font-medium text-destructive">
                  Not set up: add {o.missing.join(" and ")} to the server settings (environment), then redeploy.
                </span>
              )}
            </span>
          </label>
        ))}
      </fieldset>
      <p className="text-xs text-muted-foreground">
        Chats already open in another provider stay there. Visitors switch to the new one the next time they load a page.
      </p>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      {state.ok && <p className="text-sm font-medium text-green-600 dark:text-green-400">{state.ok}</p>}
      <button
        disabled={pending || choice === current}
        className="rounded-full bg-primary px-6 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}
