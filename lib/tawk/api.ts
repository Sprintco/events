/** The parts of tawk.to's `Tawk_API` that this site uses (https://developer.tawk.to/jsapi/). */
export type TawkApi = {
  onLoad?: () => void;
  onChatMaximized?: () => void;
  onChatMinimized?: () => void;
  onChatHidden?: () => void;
  showWidget?: () => void;
  hideWidget?: () => void;
  maximize?: () => void;
  isChatMaximized?: () => boolean;
  isChatHidden?: () => boolean;
  setAttributes?: (attributes: Record<string, string>, callback?: (error?: unknown) => void) => void;
};

declare global {
  interface Window {
    Tawk_API?: TawkApi;
    Tawk_LoadStart?: Date;
    /** Set by the embed snippet (components/tawk-widget.tsx) from `Tawk_API.onLoad`. */
    __tawkLoaded?: boolean;
    /** Set once our state callbacks are wrapped around tawk.to's, so they are never wrapped twice. */
    __tawkStateBound?: boolean;
    /** Last chat state announced by tawk.to's callbacks (true while the chat window is open). */
    __tawkMax?: boolean;
    /** True when the site's own details form is used (tawk.to's round button is then kept hidden and the pill opens the chat). */
    __tawkOwn?: boolean;
  }
}
