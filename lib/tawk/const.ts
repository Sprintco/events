/**
 * tawk.to live chat. There is no REST API for conversations (only a JavaScript API and webhooks), so this file
 * holds the widget settings and the URLs we link to. Everything is read from the environment, and the site falls
 * back to the built-in chat while the two IDs are empty.
 */
export const BASE_URLS = {
  TAWK_EMBED: "https://embed.tawk.to",
  TAWK_DASHBOARD: "https://dashboard.tawk.to",
} as const;

/** From tawk.to > Administration > Channels > Chat Widget (it is part of the embed code / Direct Chat Link). */
export const TAWK_PROPERTY_ID = process.env.NEXT_PUBLIC_TAWK_PROPERTY_ID || "";
/** The widget id from the same place. tawk.to uses "default" for the first widget of a property. */
export const TAWK_WIDGET_ID = process.env.NEXT_PUBLIC_TAWK_WIDGET_ID || "default";

/** The widget loads only when the property id is set. */
export const TAWK_ENABLED = !!TAWK_PROPERTY_ID;

/** Label on the pill beside the chat button (components/tawk-launcher-pill.tsx). tawk.to's own greeting bubble cannot show custom text. */
export const TAWK_PILL_TEXT = "Chat Support";

/**
 * Colour of the "Chat Support" pill. tawk.to has one fixed widget colour (Chat Widget > Widget Appearance > Widget Color),
 * so the pill ignores the site theme and uses this value. Enter the same hex there so the two always match.
 */
export const TAWK_COLOR = "#b10f32";

/** Where agents answer chats. */
export const TAWK_DASHBOARD_URL = BASE_URLS.TAWK_DASHBOARD;

/**
 * The embed script address, `https://embed.tawk.to/<propertyId>/<widgetId>`.
 * Check this against the snippet in your tawk.to dashboard: it is the only place the pattern lives.
 */
export const tawkScriptUrl = (propertyId: string, widgetId: string) =>
  `${BASE_URLS.TAWK_EMBED}/${encodeURIComponent(propertyId)}/${encodeURIComponent(widgetId)}`;
