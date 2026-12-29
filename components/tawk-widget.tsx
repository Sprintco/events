"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";
import { tawkScriptUrl } from "@/lib/tawk/const";
import type { TawkApi } from "@/lib/tawk/api";
import { TawkLauncherPill } from "./tawk-launcher-pill";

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
 * tawk.to live chat.
 *  - Name and email are collected by tawk.to's own pre-chat form (set it up in the tawk.to dashboard).
 *  - Every "Reservation" / "Messages" button on the site fires `open-support-chat`, which opens the chat box.
 *  - The page each visitor is on is sent as a visitor attribute, so agents see where they came from.
 *  - The chat is hidden on the admin screens.
 */
export function TawkWidget({ propertyId, widgetId }: { propertyId: string; widgetId: string }) {
  const pathname = usePathname();
  const inAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    const flush = () => {
      while (waiting.length) {
        const job = waiting.shift();
        if (job) run(job);
      }
    };
    if (window.__tawkLoaded) flush();
    window.addEventListener("tawk:load", flush);

    const open = () =>
      tawk((api) => {
        api.showWidget?.();
        api.maximize?.();
      });
    window.addEventListener("open-support-chat", open);
    return () => {
      window.removeEventListener("tawk:load", flush);
      window.removeEventListener("open-support-chat", open);
    };
  }, []);

  useEffect(() => {
    tawk((api) => (inAdmin ? api.hideWidget?.() : api.showWidget?.()));
  }, [inAdmin]);

  // Tell the team which page the visitor is on (friendly page title).
  useEffect(() => {
    if (inAdmin) return;
    const t = setTimeout(() => {
      const title = document.title.replace(/\s*\|\s*AdultFriendFinder.*$/i, "").trim() || "Home";
      tawk((api) => api.setAttributes?.({ Page: clip(title), Path: clip(pathname) || "/" }, () => {}));
    }, 600); // the title updates a moment after navigation
    return () => clearTimeout(t);
  }, [pathname, inAdmin]);

  // Standard tawk.to embed. `Tawk_API.onLoad` must exist before the script downloads, so it is set here.
  return (
    <>
      <TawkLauncherPill />
      <Script id="tawk-loader" strategy="afterInteractive">
      {`var Tawk_API = Tawk_API || {}, Tawk_LoadStart = new Date();
Tawk_API.onLoad = function () {
  window.__tawkLoaded = true;
  window.dispatchEvent(new Event("tawk:load"));
};
// Set before the script downloads (tawk.to reads its callbacks at start-up): tells the "Chat Support" pill the chat opened or closed.
Tawk_API.onChatMaximized = function () {
  window.__tawkMax = true;
  window.dispatchEvent(new Event("tawk:state"));
};
Tawk_API.onChatMinimized = Tawk_API.onChatHidden = function () {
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
