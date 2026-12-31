import type { TawkApi } from "./api";

/** The details a visitor gave once, kept in their own browser so they are never asked again. `hash` signs the email for tawk.to. */
export type StoredVisitor = { name: string; email: string; phone: string; hash: string };

const KEY = "aff-tawk-visitor";
const clip = (v: string, max = 255) => v.slice(0, max);

export function readVisitor(): StoredVisitor | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const v = JSON.parse(raw) as Partial<StoredVisitor>;
    if (v && typeof v.name === "string" && typeof v.email === "string" && typeof v.phone === "string" && typeof v.hash === "string" && v.name && v.email && v.hash) {
      return { name: v.name, email: v.email, phone: v.phone, hash: v.hash };
    }
  } catch {
    /* storage blocked or corrupted: treat as a new visitor */
  }
  return null;
}

export function saveVisitor(v: StoredVisitor) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage blocked: the visitor will be asked again next time */
  }
}

/**
 * Gives tawk.to the visitor's details. name, email and hash are tawk.to's reserved keys (they need Secure mode).
 * If tawk.to rejects them (wrong API key, Secure mode off), the same details are sent as plain attributes,
 * so the team still sees who they are talking to.
 */
export function identifyVisitor(api: TawkApi, v: StoredVisitor) {
  api.setAttributes?.({ name: clip(v.name), email: clip(v.email), hash: v.hash, Phone: clip(v.phone) }, (error) => {
    if (error) api.setAttributes?.({ Name: clip(v.name), Email: clip(v.email), Phone: clip(v.phone) }, () => {});
  });
}
