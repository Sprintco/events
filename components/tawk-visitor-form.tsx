"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Send, X } from "lucide-react";
import { signTawkVisitor } from "@/lib/tawk/actions";
import { TAWK_COLOR } from "@/lib/tawk/const";
import type { StoredVisitor } from "@/lib/tawk/visitor";

/* ------------------------------------------------------------------------------------------------
 * The form is drawn to look like tawk.to's own chat window (red panel, white card, outlined fields),
 * so the visitor feels one continuous chat. It sits where tawk's window opens.
 * ---------------------------------------------------------------------------------------------- */

/** Above the "Chat Support" pill, below tawk.to's own chat window. */
const Z_INDEX = 2147482500;
/** Same corner as tawk's window (see components/tawk-launcher-pill.tsx: round button is 60 high, 20 from the bottom, 25 from the right). */
const DESKTOP_RIGHT = 25;
const DESKTOP_BOTTOM = 20 + 60 + 40;
const DESKTOP_WIDTH = 400;

const CSS = `
.tawk-form{position:fixed;z-index:${Z_INDEX};left:12px;right:12px;bottom:12px;max-height:calc(100dvh - 24px)}
@media (min-width:640px){.tawk-form{left:auto;right:${DESKTOP_RIGHT}px;bottom:${DESKTOP_BOTTOM}px;width:${DESKTOP_WIDTH}px;max-height:calc(100dvh - ${DESKTOP_BOTTOM + 16}px)}}
@media (prefers-reduced-motion:no-preference){.tawk-form{animation:tawk-form-in .25s ease-out both}}
@keyframes tawk-form-in{from{opacity:0;transform:translateY(12px)}to{opacity:1;transform:none}}
`;

function Field({
  label,
  value,
  onChange,
  ...rest
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "className" | "id">) {
  const id = useId();
  return (
    <div className="relative">
      <label htmlFor={id} className="absolute -top-2 left-3 bg-white px-1 text-xs text-neutral-600">
        * {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full rounded-lg border border-neutral-400 bg-white px-3 py-3 text-sm text-neutral-900 outline-none placeholder:text-neutral-400 focus:border-2 focus:border-[var(--tawk-color)] focus:px-[11px] focus:py-[11px]"
        {...rest}
      />
    </div>
  );
}

/**
 * The one-time "who are you" form shown before a new visitor's first chat. It replaces tawk.to's own pre-chat form,
 * so the details are collected once, kept in the visitor's browser, and never posted into the conversation as a message.
 */
export function TawkVisitorForm({ onDone, onClose }: { onDone: (v: StoredVisitor) => void; onClose: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const panel = useRef<HTMLFormElement>(null);

  useEffect(() => {
    panel.current?.querySelector("input")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await signTawkVisitor({ name, email, phone });
      if (!r.ok) {
        setError(r.error);
        return;
      }
      onDone({ name: r.name, email: r.email, phone: r.phone, hash: r.hash });
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <style>{CSS}</style>
      <form
        ref={panel}
        onSubmit={submit}
        noValidate
        role="dialog"
        aria-labelledby="tawk-form-title"
        className="tawk-form flex flex-col overflow-y-auto rounded-2xl text-white shadow-2xl shadow-black/40"
        style={{ backgroundColor: TAWK_COLOR, ["--tawk-color" as string]: TAWK_COLOR }}>
        <div className="flex justify-end px-3 pt-3">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="grid size-9 place-items-center rounded-full hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
            <X className="size-5" aria-hidden="true" />
          </button>
        </div>
        <div className="px-6 pb-5 pt-1">
          <p id="tawk-form-title" className="text-lg font-semibold">
            <span aria-hidden="true">👋 </span>Chat with customer support
          </p>
          <p className="mt-3 text-[15px] leading-relaxed text-white/95">
            Tell us who you are so we can reach you by email or phone if you&apos;re offline. You only need to do this once.
          </p>
        </div>
        <div className="mx-4 mb-4 flex flex-col gap-5 rounded-xl bg-white p-4 pt-5">
          <Field
            label="Name"
            value={name}
            onChange={setName}
            maxLength={80}
            autoComplete="name"
            placeholder="Your name"
          />
          <Field
            label="Email"
            value={email}
            onChange={setEmail}
            type="email"
            maxLength={200}
            autoComplete="email"
            placeholder="Your email"
          />
          <Field
            label="Phone"
            value={phone}
            onChange={setPhone}
            type="tel"
            inputMode="tel"
            maxLength={30}
            autoComplete="tel"
            placeholder="e.g. +31 6 12345678"
          />
          {error && (
            <p role="alert" className="-mt-2 text-sm text-red-600">
              {error}
            </p>
          )}
          <button
            disabled={busy}
            className="flex items-center justify-center gap-2 rounded-lg py-3 text-[15px] font-semibold text-white hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60"
            style={{ backgroundColor: TAWK_COLOR }}>
            <Send className="size-4" aria-hidden="true" />
            {busy ? "One moment…" : "Start Chat"}
          </button>
        </div>
      </form>
    </>
  );
}
