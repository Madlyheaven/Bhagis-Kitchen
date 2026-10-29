/**
 * ─── BHAGI'S KITCHEN — FEATURE FLAGS ────────────────────────────────────────
 *
 * Flip a flag to `true` when you are ready to launch that category.
 * Each flag is independent so categories can go live at different times.
 *
 * IMPORTANT: After changing a flag, restart the dev server
 * (`npm run dev`) so Next.js picks up the new value.
 */

/** Non-Veg Pickles launch flag — keep false until stock is ready */
export const SHOW_NON_VEG_PICKLES = true;

/** Mixtures launch flag — set true when ready to show on the site */
export const SHOW_MIXTURES = false;

/** Hair Oils launch flag — keep false until inventory is confirmed */
export const SHOW_HAIR_OILS = false;

/** Shop by Reels section (Instagram embeds) — set true when ready to re-enable */
export const SHOW_REELS = false;
