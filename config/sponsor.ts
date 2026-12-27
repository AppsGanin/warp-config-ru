// Single source of truth for the ad / sponsor block.
//
// Enabled by default. Set SPONSOR_ENABLED=0 to hide the block.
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

// Offer details: https://app9204462247.tgcloud.ai/about
export const SPONSOR: Sponsor = {
  title: "Реклама",
  text: "Ведёте чат в Telegram? Бот удаляет явный спам, а спорные сообщения присылает вам в личку на проверку.",
  cta: "Попробовать бота",
  url: "https://t.me/spamstop_ai?start=src_warp",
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
