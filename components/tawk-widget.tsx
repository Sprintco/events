"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { tawkScriptUrl } from "@/lib/tawk/const";
import type { TawkApi } from "@/lib/tawk/api";
import { identifyVisitor, readVisitor, saveVisitor, type StoredVisitor } from "@/lib/tawk/visitor";
import { TawkLauncherPill } from "./tawk-launcher-pill";
import { TawkVisitorForm } from "./tawk-visitor-form";

type Job = (api: TawkApi) => void;

/**
 * tawk.to does not queue calls made before the widget has rendered, so we do: a job runs at once when the widget
 * is loaded, otherwise it waits for the `tawk:load` event that the embed snippet below fires from `Tawk_API.onLoad`.
 */
const waiting: Job[] = [];

function run(job: Job) {
  try {
    if (window.Tawk_API) job(window.Tawk_API);
  } catch {
    /* the widget is not ready or was blocked: never break the page */
  }
}

function tawk(job: Job) {
  if (window.__tawkLoaded) run(job);
  else waiting.push(job);
}

const clip = (v: string, max = 255) => v.slice(0, max);

/**
 * tawk.to live chat. Two modes, chosen on the server by whether `TAWK_API_KEY` is set (lib/tawk/server.ts):
 *
 * Standard (`ownForm` off)
 *  - Name and email are collected by tawk.to's own pre-chat form (set it up in the tawk.to dashboard).
 *  - tawk.to's round button stays visible, with the "Chat Support" pill beside it.
 *
 * Own form (`ownForm` on)
 *  - tawk.to's pre-chat form must be switched off in the dashboard. A new visitor sees our one-time details form first;
 *    the details are kept in their browser and given to tawk.to signed, so a returning visitor goes straight to chatting.
 *  - tawk.to's round button is kept hidden (it would let people skip our form); the pill opens the chat instead.
 *
 * Both modes: every "Reservation" / "Messages" button on the site fires `open-support-chat`, the page each visitor is on
 * is sent as a visitor attribute, and the chat is hidden on the admin screens.
 */
export function TawkWidget({ propertyId, widgetId, ownForm = false }: { propertyId: string; widgetId: string; ownForm?: boolean }) {
  const pathname = usePathname();
  const inAdmin = pathname.startsWith("/admin");
  const [asking, setAsking] = useState(false);

  const openChat = useCallback(
    (visitor?: StoredVisitor | null) =>
      tawk((api) => {
        if (visitor) identifyVisitor(api, visitor);
        api.showWidget?.();
        api.maximize?.();
      }),
    [],
  );

  useEffect(() => {
    const flush = () => {
      while (waiting.length) {
        const job = waiting.shift();
        if (job) run(job);
      }
    };
    if (window.__tawkLoaded) flush();
    window.addEventListener("tawk:load", flush);

    const open = () => {
      if (!ownForm) return openChat();
      const known = readVisitor();
      if (known) openChat(known);
      else setAsking(true);
    };
    window.addEventListener("open-support-chat", open);
    return () => {
      window.removeEventListener("tawk:load", flush);
      window.removeEventListener("open-support-chat", open);
    };
  }, [ownForm, openChat]);

  // A returning visitor: hand their saved details over as soon as the widget is up, so a new chat already knows who they are.
  useEffect(() => {
    if (!ownForm) return;
    const known = readVisitor();
    if (known) tawk((api) => identifyVisitor(api, known));
  }, [ownForm]);

  useEffect(() => {
    if (inAdmin) tawk((api) => api.hideWidget?.());
    else if (!ownForm) tawk((api) => api.showWidget?.());
    // In own-form mode the round button stays hidden: the pill and the site's buttons open the chat.
  }, [inAdmin, ownForm]);

  // Tell the team which page the visitor is on (friendly page title).
  useEffect(() => {
    if (inAdmin) return;
    const t = setTimeout(() => {
      const title = document.title.replace(/\s*\|\s*AdultFriendFinder.*$/i, "").trim() || "Home";
      tawk((api) => api.setAttributes?.({ Page: clip(title), Path: clip(pathname) || "/" }, () => {}));
    }, 600); // the title updates a moment after navigation
    return () => clearTimeout(t);
  }, [pathname, inAdmin]);

  const closeForm = useCallback(() => setAsking(false), []);
  const formDone = useCallback(
    (v: StoredVisitor) => {
      saveVisitor(v);
      setAsking(false);
      openChat(v);
    },
    [openChat],
  );

  // Standard tawk.to embed. `Tawk_API.onLoad` must exist before the script downloads, so it is set here.
  return (
    <>
      <TawkLauncherPill ownForm={ownForm} />
      {ownForm && asking && !inAdmin && <TawkVisitorForm onDone={formDone} onClose={closeForm} />}
      <Script id="tawk-loader" strategy="afterInteractive">
      {`var Tawk_API = Tawk_API || {}, Tawk_LoadStart = new Date();
window.__tawkOwn = ${ownForm ? "true" : "false"};
Tawk_API.onLoad = function () {
  window.__tawkLoaded = true;
  // Own-form mode: keep tawk.to's round button out of the way (unless a chat is already open after a page change).
  if (window.__tawkOwn) {
    try { if (!Tawk_API.isChatMaximized()) Tawk_API.hideWidget(); } catch (e) {}
  }
  window.dispatchEvent(new Event("tawk:load"));
};
// Set before the script downloads (tawk.to reads its callbacks at start-up): tells the "Chat Support" pill the chat opened or closed.
Tawk_API.onChatMaximized = function () {
  window.__tawkMax = true;
  window.dispatchEvent(new Event("tawk:state"));
};
Tawk_API.onChatMinimized = function () {
  window.__tawkMax = false;
  // Own-form mode: once the visitor minimizes the chat, put the round button away again so only the pill is left.
  if (window.__tawkOwn) setTimeout(function () { try { Tawk_API.hideWidget(); } catch (e) {} }, 150);
  window.dispatchEvent(new Event("tawk:state"));
};
Tawk_API.onChatHidden = function () {
  window.__tawkMax = false;
  window.dispatchEvent(new Event("tawk:state"));
};
(function () {
  var s1 = document.createElement("script"), s0 = document.getElementsByTagName("script")[0];
  s1.async = true;
  s1.src = ${JSON.stringify(tawkScriptUrl(propertyId, widgetId))};
  s1.charset = "UTF-8";
  s1.setAttribute("crossorigin", "*");
  s0.parentNode.insertBefore(s1, s0);
})();`}
      </Script>
    </>
  );
}
