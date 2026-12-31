import { ChatWidget } from "@/components/chat-widget";
import { SmartsuppWidget } from "@/components/smartsupp-widget";
import { TawkWidget } from "@/components/tawk-widget";
import { getChatProvider } from "@/lib/chat-provider";
import { SMARTSUPP_CHAT_KEY } from "@/lib/smartsupp/const";
import { TAWK_PROPERTY_ID, TAWK_WIDGET_ID } from "@/lib/tawk/const";
import { tawkOwnFormEnabled } from "@/lib/tawk/server";

/**
 * Renders the live chat chosen by the system admin (/admin/system). It reads the setting on every request
 * (inside <Suspense> in the layout), so a change applies to each visitor's next page load without a redeploy.
 */
export async function ChatProviderWidget() {
  const provider = await getChatProvider();
  if (provider === "smartsupp") return <SmartsuppWidget chatKey={SMARTSUPP_CHAT_KEY} />;
  if (provider === "tawk") {
    return <TawkWidget propertyId={TAWK_PROPERTY_ID} widgetId={TAWK_WIDGET_ID} ownForm={tawkOwnFormEnabled()} />;
  }
  return <ChatWidget />;
}
