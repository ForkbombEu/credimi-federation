/**
 * Lucide icons (lucide-static 1.85.0, ISC licence), inline so pages make no
 * third-party request. Stroke width is the brand's 1.5px (DESIGN.md §9); the
 * colour is inherited through currentColor.
 */
import { SafeHtml } from "./html.js";

function lucide(body: string, className?: string): SafeHtml {
  const classAttribute = className === undefined ? "" : ` class="${className}"`;
  return new SafeHtml(
    `<svg${classAttribute} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" ` +
      `stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" ` +
      `aria-hidden="true">${body}</svg>`,
  );
}

/** Hero flow card: the registry of pinned members. */
export const ICON_LIST_CHECKS = lucide(
  '<path d="M13 5h8"/><path d="M13 12h8"/><path d="M13 19h8"/><path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/>',
);

/** Hero flow card: the Trust Anchor's signing key. */
export const ICON_KEY_ROUND = lucide(
  '<path d="M2.586 17.414A2 2 0 0 0 2 18.828V21a1 1 0 0 0 1 1h3a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h1a1 1 0 0 0 1-1v-1a1 1 0 0 1 1-1h.172a2 2 0 0 0 1.414-.586l.814-.814a6.5 6.5 0 1 0-4-4z"/><circle cx="16.5" cy="7.5" r=".5" fill="currentColor"/>',
);

/** Hero flow card: the Trust Chain a relying party verifies. */
export const ICON_SHIELD_CHECK = lucide(
  '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
);

/** Info alert. */
export const ICON_INFO = lucide(
  '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/>',
  "alert-icon",
);

/** Success alert. */
export const ICON_CHECK_CHECK = lucide(
  '<path d="M18 6 7 17l-5-5"/><path d="m22 10-7.5 7.5L13 16"/>',
  "alert-icon",
);

/** Destructive alert. */
export const ICON_TRIANGLE_ALERT = lucide(
  '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  "alert-icon",
);
