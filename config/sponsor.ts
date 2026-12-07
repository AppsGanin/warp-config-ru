// Single source of truth for the ad / sponsor block.
//
// OFF by default. It can be enabled in two ways:
//   1. via the SPONSOR_ENABLED=1 env variable (no logic rebuild — handy on Vercel/Netlify);
//   2. by flipping DEFAULT_ENABLED to true below.
//
// Edit the copy and the link here — the block is picked up both by the site (result
// modal) and by the Telegram bot (caption of the config file).

export interface Sponsor {
  /** Short heading above the offer. */
  title: string;
  /** Offer copy. */
  text: string;
  /** Label on the button / link. */
  cta: string;
  /** Where the link points (affiliate / referral link). */
  url: string;
}

const DEFAULT_ENABLED = true;

// Placeholder: there is no advertiser yet, so we invite one to take the spot.
// Replace it with a real offer once an affiliate deal is in place.
export const SPONSOR: Sponsor = {
  title: "Реклама",
  text: "Хотите здесь рекламу? Напишите — место свободно.",
  cta: "Связаться",
  url: "https://t.me/duelist",
};

/**
 * Whether the sponsor block is on.
 * The SPONSOR_ENABLED env wins; "1" / "true" → on, "0" / "false" → off.
 */
export function isSponsorEnabled(): boolean {
  const env = process.env.SPONSOR_ENABLED;
  if (env === "1" || env === "true") return true;
  if (env === "0" || env === "false") return false;
  return DEFAULT_ENABLED;
}
