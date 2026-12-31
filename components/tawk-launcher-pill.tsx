"use client";

import { useEffect, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { MessageCircle, X } from "lucide-react";
import { TAWK_COLOR, TAWK_PILL_TEXT } from "@/lib/tawk/const";

/* ------------------------------------------------------------------------------------------------
 * POSITIONING: tune these numbers. All are pixels. The pill is a fixed element placed next to tawk.to's
 * round chat button, so the values must match what is set in the tawk.to dashboard
 * (Administration > Channels > Chat Widget > Widget Appearance > Widget position / offsets).
 * ---------------------------------------------------------------------------------------------- */

/** Desktop: how far tawk's button is from the right edge. Measured on screen (the dashboard's "Width 35" value does not match what is drawn). */
const TAWK_RIGHT = 25;
/** Desktop: how far tawk's button is from the bottom edge. Measured on screen (the dashboard's "Height 52" value does not match what is drawn). */
const TAWK_BOTTOM = 20;
/** Diameter of tawk's round button. tawk.to's default is about 60. If the pill looks off-centre, change this first. */
const TAWK_BUTTON = 60;
/** Space between the pill and tawk's button. */
const GAP = 8;
/** Height of the pill. It is centred on tawk's button using this and TAWK_BUTTON. */
const PILL_HEIGHT = 44;

/** Mobile: same two offsets as the tawk.to dashboard's mobile settings (tawk.to's default is 20 and 20). */
const MOBILE_TAWK_RIGHT = 20;
const MOBILE_TAWK_BOTTOM = 20;
/** Height of the fixed bottom navigation bar on mobile (components/app-shell.tsx, `pb-16` = 64). */
const MOBILE_NAV_HEIGHT = 64;
/** Minimum space kept between the pill and the mobile nav bar. */
const MOBILE_NAV_CLEARANCE = 12;
/** Width where the mobile nav bar disappears (Tailwind `lg`). Desktop numbers above apply from here up. */
const DESKTOP_MIN_WIDTH = 1024;

/** Just below tawk.to's own widget (its z-index is around 2147483000), above everything on the page. */
const PILL_Z_INDEX = 2147482000;

/**
 * On mobile, if tawk's button sits clear of the nav bar the pill goes beside it, centred, like on desktop.
 * If tawk's button overlaps the nav bar (its default), the pill stacks above the button and above the nav bar instead,
 * so it never covers a nav button.
 */
const MOBILE_BESIDE_BUTTON = MOBILE_TAWK_BOTTOM >= MOBILE_NAV_HEIGHT;

const centred = (bottom: number) => `${bottom + (TAWK_BUTTON - PILL_HEIGHT) / 2}px`;
const beside = (right: number) => `${right + TAWK_BUTTON + GAP}px`;

const mobileRight = MOBILE_BESIDE_BUTTON ? beside(MOBILE_TAWK_RIGHT) : `${MOBILE_TAWK_RIGHT}px`;
const mobileBottom = MOBILE_BESIDE_BUTTON
  ? centred(MOBILE_TAWK_BOTTOM)
  : `max(${MOBILE_TAWK_BOTTOM + TAWK_BUTTON + GAP}px, calc(${MOBILE_NAV_HEIGHT + MOBILE_NAV_CLEARANCE}px + env(safe-area-inset-bottom, 0px)))`;

const ANIMATION = `
@media (prefers-reduced-motion:no-preference){.tawk-pill{animation:tawk-pill-in .35s ease-out both}}
@keyframes tawk-pill-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
`;

const CSS = `
.tawk-pill{position:fixed;z-index:${PILL_Z_INDEX};height:${PILL_HEIGHT}px;right:${mobileRight};bottom:${mobileBottom}}
@media (min-width:${DESKTOP_MIN_WIDTH}px){.tawk-pill{right:${beside(TAWK_RIGHT)};bottom:${centred(TAWK_BOTTOM)}}}
${ANIMATION}`;

/**
 * Own-form mode: tawk's round button is hidden, so the pill takes its place (same corner, same vertical centre)
 * instead of sitting beside it. On mobile it stays above the nav bar.
 */
const OWN_MOBILE_BOTTOM = `calc(${MOBILE_NAV_HEIGHT + MOBILE_NAV_CLEARANCE}px + env(safe-area-inset-bottom, 0px))`;
const CSS_OWN = `
.tawk-pill{position:fixed;z-index:${PILL_Z_INDEX};height:${PILL_HEIGHT}px;right:${MOBILE_TAWK_RIGHT}px;bottom:${OWN_MOBILE_BOTTOM}}
@media (min-width:${DESKTOP_MIN_WIDTH}px){.tawk-pill{right:${TAWK_RIGHT}px;bottom:${centred(TAWK_BOTTOM)}}}
${ANIMATION}`;

/* ------------------------------------------------------------------------------------------------ */

const DISMISS_KEY = "aff-tawk-pill-dismissed";
let dismissedInMemory = false; // used when sessionStorage is blocked

function readDismissed() {
  if (dismissedInMemory) return true;
  try {
    return sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

function dismiss() {
  dismissedInMemory = true;
  try {
    sessionStorage.setItem(DISMISS_KEY, "1");
  } catch {
    /* storage blocked: the in-memory flag still hides it until the page is reloaded */
  }
  window.dispatchEvent(new Event("tawk:state"));
}

/**
 * Wraps tawk's chat state callbacks (keeping any existing handler) so they announce a change with `tawk:state`.
 * Runs once the widget has loaded, whether that is before or after this component mounts.
 */
function bindStateCallbacks() {
  const api = window.Tawk_API;
  if (!api || window.__tawkStateBound) return;
  window.__tawkStateBound = true;
  for (const name of ["onChatMaximized", "onChatMinimized", "onChatHidden"] as const) {
    const previous = api[name];
    api[name] = () => {
      try {
        previous?.();
      } finally {
        setTimeout(() => window.dispatchEvent(new Event("tawk:state")), 50);
      }
    };
  }
}

/** One string so useSyncExternalStore sees a stable value: "<chat state>|<dismissed>". */
function snapshot() {
  if (!window.__tawkLoaded) return "waiting|0";
  let state = "min|shown";
  try {
    const api = window.Tawk_API;
    // Open if either tawk.to's own getter or its last callback says so.
    const open = !!api?.isChatMaximized?.() || window.__tawkMax === true;
    state = `${open ? "max" : "min"}|${api?.isChatHidden?.() ? "hidden" : "shown"}`;
  } catch {
    /* keep the default */
  }
  return `${state}|${readDismissed() ? "1" : "0"}`;
}

function subscribe(onChange: () => void) {
  const loaded = () => {
    bindStateCallbacks();
    onChange();
    setTimeout(onChange, 300); // the widget's own show/hide settles just after load
  };
  if (window.__tawkLoaded) loaded();
  window.addEventListener("tawk:load", loaded);
  window.addEventListener("tawk:state", onChange);
  // Safety net: if tawk.to ever misses a callback, re-read the chat state a few times a second (cheap: React only re-renders on a change).
  const poll = setInterval(onChange, 300);
  return () => {
    clearInterval(poll);
    window.removeEventListener("tawk:load", loaded);
    window.removeEventListener("tawk:state", onChange);
  };
}

/**
 * A "Chat Support" label beside tawk.to's round button (tawk.to's own Attention Grabber only offers preset images).
 * Shown only while the widget is loaded, minimized and visible, on public pages, and until the visitor dismisses it.
 * Clicking it fires `open-support-chat`, which TawkWidget turns into showWidget() + maximize().
 */
export function TawkLauncherPill({ ownForm = false }: { ownForm?: boolean }) {
  const pathname = usePathname();
  const inAdmin = pathname.startsWith("/admin");
  const state = useSyncExternalStore(subscribe, snapshot, () => "server|0");

  // After a route change tawk may show/hide its button without a callback (we call showWidget/hideWidget on /admin), so re-read.
  useEffect(() => {
    const t = setTimeout(() => window.dispatchEvent(new Event("tawk:state")), 400);
    return () => clearTimeout(t);
  }, [pathname]);

  const [chat, visibility, dismissed] = state.split("|");
  // In own-form mode tawk's button is kept hidden on purpose, so "hidden" does not mean "do not show the pill".
  const show = !inAdmin && chat === "min" && (ownForm || visibility === "shown") && dismissed === "0";
  if (!show) return null;

  const focus =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";
  return (
    <>
      <style>{ownForm ? CSS_OWN : CSS}</style>
      <div
        className="tawk-pill inline-flex items-stretch rounded-full shadow-lg shadow-black/25"
        style={{ backgroundColor: TAWK_COLOR, color: "#ffffff" }}>
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event("open-support-chat"))}
          className={`inline-flex items-center gap-2 rounded-l-full pl-4 pr-2 text-sm font-semibold whitespace-nowrap hover:brightness-110 ${focus}`}>
          <MessageCircle className="size-4" aria-hidden="true" />
          {TAWK_PILL_TEXT}
        </button>
        <button
          type="button"
          onClick={dismiss}
          aria-label={`Hide the ${TAWK_PILL_TEXT} label`}
          className={`grid w-9 place-items-center rounded-r-full opacity-80 hover:opacity-100 ${focus}`}>
          <X className="size-3.5" aria-hidden="true" />
        </button>
      </div>
    </>
  );
}
