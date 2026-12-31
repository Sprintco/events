"use server";

import { createHmac } from "node:crypto";

export type TawkVisitorInput = { name: string; email: string; phone: string };
export type TawkVisitorResult =
  | { ok: true; name: string; email: string; phone: string; hash: string }
  | { ok: false; error: string };

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Signs a visitor's email for tawk.to "Secure mode" (HMAC-SHA256 of the email, keyed with the property's JavaScript API key).
 * tawk.to only accepts a visitor's name and email from the page when this hash matches, so the key stays on the server
 * (`TAWK_API_KEY`, never `NEXT_PUBLIC_`) and only the resulting hash reaches the browser.
 * The details are checked here too, so nothing odd is signed.
 */
export async function signTawkVisitor(input: TawkVisitorInput): Promise<TawkVisitorResult> {
  const key = process.env.TAWK_API_KEY;
  if (!key) return { ok: false, error: "Chat details are not set up yet." };

  const name = typeof input?.name === "string" ? input.name.trim().slice(0, 80) : "";
  const email = typeof input?.email === "string" ? input.email.trim().slice(0, 200) : "";
  const phone = typeof input?.phone === "string" ? input.phone.trim().slice(0, 30) : "";
  const digits = phone.replace(/\D/g, "").length;

  if (!name) return { ok: false, error: "Please enter your name." };
  if (!EMAIL_RE.test(email)) return { ok: false, error: "Please enter a valid email address." };
  if (digits < 7 || digits > 15) return { ok: false, error: "Please enter a valid phone number." };

  const hash = createHmac("sha256", key).update(email).digest("hex");
  return { ok: true, name, email, phone, hash };
}
