import { generateConfig } from "./warp";
import { WarpError } from "./errors";
import { errorText, withRetry } from "./error-text";
import { botLimiter, cloudflareCooldown } from "./guards";
import { SPONSOR, isSponsorEnabled } from "@/config/sponsor";
import { DONATE_URL } from "@/config/donate";
import { WARP_HOSTS, WARP_PORTS } from "@/config/endpoints";
import type { ConfigFormat, WarpHostChoice, WarpPort, WarpPortChoice } from "@/types";

/** Display label for the endpoint choice: auto or the host itself. */
const hostLabel = (choice: string): string => (choice === "auto" ? "Авто" : choice);
/** Display label for the port choice: auto or the number. */
const portLabel = (choice: WarpPortChoice): string => (choice === "auto" ? "Авто" : String(choice));

/** Converts a callback parameter into a port; anything but known ports means auto. */
function portOf(p: string | undefined): WarpPortChoice {
  const n = Number(p);
  return (WARP_PORTS as readonly number[]).includes(n) ? (n as WarpPort) : "auto";
}

// Shared Telegram-bot logic, used by the webhook route (app/api/telegram).
// Reuses generateConfig as-is; the UI is a small inline-keyboard wizard.
export const TELEGRAM_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
export const WEBHOOK_SECRET = process.env.TELEGRAM_WEBHOOK_SECRET;
const API = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;

type Btn = { text: string; callback_data: string } | { text: string; url: string };
type Menu = { text: string; rows: Btn[][] };
interface TgChat {
  id: number;
}
interface TgMessage {
  message_id: number;
  chat: TgChat;
  text?: string;
}
interface TgCallback {
  id: string;
  data?: string;
  message?: TgMessage;
}
export interface TgUpdate {
  update_id?: number;
  message?: TgMessage;
  callback_query?: TgCallback;
}

const FORMAT = {
  amneziawg: { emoji: "⚡", label: "AmneziaWG" },
  clash: { emoji: "🧩", label: "Clash" },
  xray: { emoji: "🔷", label: "Xray" },
} as const;

const kb = (rows: Btn[][]) => ({ inline_keyboard: rows });
const btn = (text: string, callback_data: string): Btn => ({ text, callback_data });
const link = (text: string, url: string): Btn => ({ text, url });
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");


// ── Telegram API helpers ──────────────────────────────────────────────────
/** A Telegram answer is quick; a hung request must not hold the whole update. */
const TG_TIMEOUT_MS = 10_000;
/** Uploading the config file takes longer than a plain call. */
const TG_UPLOAD_TIMEOUT_MS = 20_000;

/**
 * Calls the Bot API and logs a refusal (the API answers 200 with `ok: false` or
 * a 4xx), which would otherwise be silent: the user just gets no message. Only
 * the method name is logged — the URL carries the bot token.
 */
async function call(method: string, init: RequestInit, timeoutMs: number): Promise<{ ok?: boolean; description?: string }> {
  const res = await fetch(`${API}/${method}`, { ...init, signal: AbortSignal.timeout(timeoutMs) });
  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; description?: string };
  if (!res.ok || data.ok === false) {
    console.error(`telegram ${method} failed: HTTP ${res.status} ${data.description ?? ""}`.trim());
  }
  return data;
}

async function tg(method: string, body: unknown): Promise<void> {
  await call(
    method,
    { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) },
    TG_TIMEOUT_MS,
  );
}

async function answer(callbackId: string, text?: string): Promise<void> {
  await tg("answerCallbackQuery", { callback_query_id: callbackId, text });
}

async function send(chatId: number, text: string, rows?: Btn[][]): Promise<void> {
  await tg("sendMessage", {
    chat_id: chatId,
    text,
    parse_mode: "HTML",
    reply_markup: rows ? kb(rows) : undefined,
  });
}

async function edit(chatId: number, messageId: number, text: string, rows: Btn[][]): Promise<void> {
  await tg("editMessageText", {
    chat_id: chatId,
    message_id: messageId,
    text,
    parse_mode: "HTML",
    reply_markup: rows.length ? kb(rows) : undefined,
  });
}

async function sendDocument(
  chatId: number,
  fileName: string,
  content: string,
  caption: string,
  rows?: Btn[][],
): Promise<void> {
  const form = new FormData();
  form.append("chat_id", String(chatId));
  form.append("caption", caption);
  form.append("parse_mode", "HTML");
  if (rows) form.append("reply_markup", JSON.stringify(kb(rows)));
  form.append("document", new Blob([content], { type: "text/plain" }), fileName);
  await call("sendDocument", { method: "POST", body: form }, TG_UPLOAD_TIMEOUT_MS);
}

async function deleteMessage(chatId: number, messageId: number): Promise<void> {
  await tg("deleteMessage", { chat_id: chatId, message_id: messageId });
}

// ── Wizard menus ──────────────────────────────────────────────────────────

function formatMenu(): Menu {
  return {
    text:
      "👋 <b>WARP Config RU</b>\n\n" +
      "Сгенерирую рабочий конфиг Cloudflare WARP со свежими ключами.\n\n" +
      "Формат:",
    // Every format leads to the endpoint → port choice. IPv6 is off (it can be
    // enabled on the site).
    rows: [
      [btn(`${FORMAT.amneziawg.emoji} AmneziaWG`, "f:amneziawg"), btn(`${FORMAT.clash.emoji} Clash`, "f:clash")],
      [btn(`${FORMAT.xray.emoji} Xray`, "f:xray")],
    ],
  };
}

const HOST_CHOICES: WarpHostChoice[] = ["auto", ...WARP_HOSTS];
const PORT_CHOICES: WarpPortChoice[] = ["auto", ...WARP_PORTS];

// Host chosen → port step (h:format:host). Port chosen → generation.
function endpointMenu(format: ConfigFormat): Menu {
  const f = FORMAT[format];
  return {
    text: `${f.emoji} <b>${f.label}</b>\n\nЭндпоинт:`,
    rows: [
      ...HOST_CHOICES.map((h) => [btn(hostLabel(h), `h:${format}:${h}`)]),
      [btn("‹ Назад", "back:format")],
    ],
  };
}

function portMenu(format: ConfigFormat, host: string): Menu {
  const f = FORMAT[format];
  return {
    text: `${f.emoji} <b>${f.label}</b> · ${hostLabel(host)}\n\nПорт:`,
    rows: [
      ...PORT_CHOICES.map((p) => [btn(portLabel(p), `g:${format}:${host}:${p}`)]),
      [btn("‹ Назад", `f:${format}`)],
    ],
  };
}

function summary(format: ConfigFormat, host: string, port: WarpPortChoice): string {
  const f = FORMAT[format];
  return `${f.emoji} <b>${f.label}</b> · ${hostLabel(host)} · ${portLabel(port)}`;
}

/** An unknown callback format stays compatible with AmneziaWG. */
function formatOf(p1: string): ConfigFormat {
  switch (p1) {
    case "xray":
      return "xray";
    case "clash":
      return "clash";
    default:
      return "amneziawg";
  }
}

function captionFor(format: ConfigFormat): string {
  switch (format) {
    case "xray":
      return "📥 <b>Импорт:</b> добавьте .json целиком в Happ, v2rayN, Throne или v2rayNG (ядро Xray).";
    case "amneziawg":
      return "📥 <b>Импорт:</b> добавьте .conf в AmneziaVPN и выберите AmneziaWG. Обычный WireGuard-клиент не подойдёт.";
    case "clash":
      return "📥 <b>Импорт:</b> добавьте .yaml как профиль в Clash Mi, Clash Verge Rev, ClashFX или Clash Meta for Android и активируйте его.";
  }
}

/** Sponsor line for the file caption (empty when the block is off). */
function sponsorLine(): string {
  if (!isSponsorEnabled()) return "";
  return `\n\n💎 <b>${esc(SPONSOR.title)}:</b> ${esc(SPONSOR.text)}\n<a href="${esc(SPONSOR.url)}">${esc(SPONSOR.cta)}</a>`;
}

// ── Handlers ──────────────────────────────────────────────────────────────
async function onMessage(m: TgMessage): Promise<void> {
  if (m.text === "/help") {
    await send(
      m.chat.id,
      "Я генерирую рабочие конфиги <b>Cloudflare WARP</b> со свежими ключами.\n\n" +
        "• <b>AmneziaWG</b> (.conf) — для AmneziaVPN\n" +
        "• <b>Clash</b> (.yaml) — для Clash Mi, Clash Verge Rev, ClashFX и Clash Meta for Android\n\n" +
        "• <b>Xray</b> (.json) — полный конфиг Xray-core с noise-пакетами\n\n" +
        "Нажмите /start, чтобы начать.\n\n" +
        "❤️ Проект бесплатный — поддержать можно по кнопке ниже.",
      [[link("❤️ Поддержать проект", DONATE_URL)]],
    );
    return;
  }
  const menu = formatMenu();
  await send(m.chat.id, menu.text, menu.rows);
}

async function onCallback(cq: TgCallback): Promise<void> {
  const chatId = cq.message?.chat.id;
  const messageId = cq.message?.message_id;
  const data = cq.data;
  if (chatId === undefined || messageId === undefined || !data) {
    await answer(cq.id);
    return;
  }
  const [kind, p1, p2, p3] = data.split(":");
  const show = (menu: Menu) => edit(chatId, messageId, menu.text, menu.rows);

  // The "one more config" flow usually comes from a message with a file (its text cannot be
  // edited by editMessageText), so we start over with a new message.
  if (kind === "restart") {
    await answer(cq.id);
    const menu = formatMenu();
    await send(chatId, menu.text, menu.rows);
    return;
  }

  // Old messages may still hold buttons with a removed address.
  if ((kind === "h" || kind === "g") && !HOST_CHOICES.some((host) => host === p2)) {
    await answer(cq.id, "Этот адрес больше не используется. Выберите другой.");
    await show(endpointMenu(formatOf(p1)));
    return;
  }

  if (kind === "g") {
    await answer(cq.id);
    const format = formatOf(p1);
    // Same brake as on the site: a chat's own limit (generateConfig adds the Cloudflare pause).
    const quota = botLimiter.check(String(chatId));
    if (!quota.ok) {
      await edit(chatId, messageId, `⚠️ ${esc(withRetry(errorText("throttled", ""), quota.retryAfter))}`, [
        [btn("🔄 Заново", "restart")],
      ]);
      return;
    }
    await edit(chatId, messageId, "⏳ Генерирую конфиг…", []);
    const port = portOf(p3);
    try {
      const result = await generateConfig({
        format,
        host: p2 as WarpHostChoice,
        port,
        // IPv6 is not passed: the default is off (v4-only).
      });
      // The result is a single message: the file itself, with the summary and the hint
      // in the caption and the "one more config" button. The service "generating…" message is deleted.
      const caption = `✅ <b>Готово!</b>\n\n${summary(format, p2, port)}\n\n${captionFor(format)}${sponsorLine()}`;
      await sendDocument(chatId, result.fileName, result.config, caption, [
        [btn("🔄 Ещё конфиг", "restart")],
        [link("❤️ Поддержать проект", DONATE_URL)],
      ]);
      await deleteMessage(chatId, messageId);
    } catch (err) {
      // The same wording as on the site; the raw message (with the HTTP status) goes to the log.
      console.error("telegram generate error:", err);
      const code = err instanceof WarpError ? err.code : "internal";
      const text = withRetry(errorText(code, ""), code === "ratelimit" ? cloudflareCooldown.remaining() : undefined);
      await edit(chatId, messageId, `⚠️ ${esc(text)}`, [[btn("🔄 Заново", "restart")]]);
    }
    return;
  }

  switch (kind) {
    case "back":
      await show(formatMenu());
      break;
    case "f":
      await show(endpointMenu(formatOf(p1)));
      break;
    case "h":
      // Host chosen (p2) → port step.
      await show(portMenu(formatOf(p1), p2));
      break;
  }
  await answer(cq.id);
}

/** Route one Telegram update through the bot wizard. */
export async function handleUpdate(update: TgUpdate): Promise<void> {
  if (update.message?.text) await onMessage(update.message);
  else if (update.callback_query) await onCallback(update.callback_query);
}

/** Register the webhook (used by the GET self-setup). */
async function setWebhook(url: string): Promise<{ ok?: boolean; description?: string }> {
  const body: Record<string, unknown> = {
    url,
    allowed_updates: ["message", "callback_query"],
    drop_pending_updates: true,
  };
  if (WEBHOOK_SECRET) body.secret_token = WEBHOOK_SECRET;
  return call(
    "setWebhook",
    { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) },
    TG_TIMEOUT_MS,
  );
}

/** One-shot bot setup: command menu (/start, /help) + webhook. */
export async function registerBot(webhookUrl: string): Promise<{ ok?: boolean; description?: string }> {
  await tg("setMyCommands", {
    commands: [
      { command: "start", description: "Сгенерировать конфиг" },
      { command: "help", description: "Что это и как пользоваться" },
    ],
  });
  return setWebhook(webhookUrl);
}
