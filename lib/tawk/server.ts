/**
 * Server-only tawk.to settings (never import this from a client component).
 *
 * `TAWK_API_KEY` is the property's "JavaScript API" key from tawk.to (Administration > Overview > JavaScript API, with Secure mode on).
 * When it is set, the site shows its own one-time details form and hands the details to tawk.to signed,
 * so tawk.to's own pre-chat form must be switched off in the dashboard. When it is empty, nothing changes:
 * tawk.to's pre-chat form is used as before.
 */
export const tawkOwnFormEnabled = () => !!process.env.TAWK_API_KEY;
