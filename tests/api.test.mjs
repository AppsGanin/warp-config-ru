import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import "./ts-hooks.mjs";

const { POST } = await import("../app/api/generate/route.ts");
const { GET: status } = await import("../app/api/status/route.ts");
const { cloudflareCooldown } = await import("../lib/guards.ts");
const { handleUpdate } = await import("../lib/telegram.ts");

let ipCounter = 0;
/** Every test gets its own client address, so the per-client limit does not leak between them. */
const freshIp = () => `10.0.0.${++ipCounter}`;

const post = (body, ip = freshIp(), raw) =>
  POST(new Request("http://x/api/generate", {
    method: "POST",
    headers: { "content-type": "application/json", "x-real-ip": ip },
    body: raw ?? JSON.stringify(body),
  }));

const regOk = () => Response.json({ result: { id: "reg", token: "tok" } });
const warpOk = () => Response.json({ result: { config: { interface: { addresses: { v6: "2606:4700:110::1" } } } } });
/** Cloudflare mock: `fake(call)` answers; returns the call log. 429s name a long Retry-After, so nothing waits. */
async function withCloudflare(fake, fn) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET" });
    return fake(calls.length, String(url));
  };
  try {
    await fn(calls);
  } finally {
    globalThis.fetch = original;
  }
}
const busy = () => new Response("busy", { status: 429, headers: { "retry-after": "60" } });
const happy = (n) => (n === 1 ? regOk() : warpOk());

beforeEach(() => cloudflareCooldown.clear());

test("Malformed requests get 400 and are never cached", async () => {
  for (const res of [
    await post(null, undefined, "{not json"),
    await post(null, undefined, "null"),
    await post({ format: "openvpn" }),
    await post({}),
  ]) {
    assert.equal(res.status, 400);
    assert.equal(res.headers.get("cache-control"), "no-store");
    assert.equal((await res.json()).success, false);
  }
});

test("A good request returns the config with no-store", async () => {
  await withCloudflare(happy, async () => {
    const res = await post({ format: "xray", host: "162.159.192.1", port: 2408 });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("cache-control"), "no-store");
    const json = await res.json();
    assert.equal(json.success, true);
    assert.equal(json.data.meta.endpoint, "162.159.192.1:2408");
    assert.equal(JSON.parse(json.data.config).outbounds[0].tag, "warp");
  });
});

test("Values outside the pool fall back to auto instead of failing", async () => {
  await withCloudflare(happy, async () => {
    const res = await post({ format: "amneziawg", host: "evil.example", port: 1 });
    assert.equal(res.status, 200);
    assert.notEqual((await res.json()).data.meta.endpoint.split(":")[0], "evil.example");
  });
});

test("Cloudflare 429: 429 with Retry-After, then the pause answers without calling Cloudflare", async () => {
  await withCloudflare(busy, async (calls) => {
    const first = await post({ format: "clash" });
    assert.equal(first.status, 429);
    const body = await first.json();
    assert.equal(body.code, "ratelimit");
    assert.ok(body.retryAfter > 0);
    assert.equal(first.headers.get("retry-after"), String(body.retryAfter));

    const made = calls.length;
    const second = await post({ format: "clash" });
    assert.equal(second.status, 429);
    assert.equal((await second.json()).code, "ratelimit");
    assert.equal(calls.length, made, "no request reached Cloudflare during the pause");

    const s = await (await status()).json();
    assert.equal(s.limited, true);
    assert.ok(s.retryAfter > 0);
  });
});

test("A successful generation ends the pause", async () => {
  cloudflareCooldown.trip();
  assert.equal((await post({ format: "xray" })).status, 429);
  cloudflareCooldown.clear();
  await withCloudflare(happy, async () => {
    assert.equal((await post({ format: "xray" })).status, 200);
  });
  const s = await (await status()).json();
  assert.deepEqual(s, { limited: false, retryAfter: 0 });
  assert.equal((await status()).headers.get("cache-control"), "no-store");
});

test("Other Cloudflare failures map to their own status and do not start a pause", async () => {
  await withCloudflare(() => new Response("boom", { status: 500 }), async () => {
    const res = await post({ format: "xray" });
    assert.equal(res.status, 502);
    assert.equal((await res.json()).code, "cloudflare");
  });
  await withCloudflare(() => { throw new TypeError("fetch failed"); }, async () => {
    const res = await post({ format: "xray" });
    assert.equal(res.status, 504);
    assert.equal((await res.json()).code, "network");
  });
  assert.equal(cloudflareCooldown.remaining(), 0);
});

test("One client is throttled after ten requests, others are not", async () => {
  const ip = freshIp();
  const bad = () => post({ format: "nope" }, ip);
  for (let i = 0; i < 10; i++) assert.equal((await bad()).status, 400);
  const res = await bad();
  assert.equal(res.status, 429);
  const body = await res.json();
  assert.equal(body.code, "throttled");
  assert.ok(body.retryAfter >= 1 && body.retryAfter <= 60);
  assert.equal(res.headers.get("retry-after"), String(body.retryAfter));
  assert.equal((await post({ format: "nope" })).status, 400, "a different address is unaffected");
});

test("Telegram shows the site's wording, not the raw Cloudflare error", async () => {
  const original = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (url, init = {}) => {
    if (String(url).startsWith("https://api.telegram.org/")) {
      sent.push(JSON.parse(init.body));
      return Response.json({ ok: true });
    }
    return busy();
  };
  try {
    await handleUpdate({ callback_query: { id: "t", message: { message_id: 5, chat: { id: 4242 } }, data: "g:xray:162.159.192.1:2408" } });
    const text = sent.at(-1).text;
    assert.match(text, /Cloudflare временно ограничил генерацию/);
    assert.match(text, /Повторите через \d+ с/);
    assert.doesNotMatch(text, /HTTP/);
  } finally {
    globalThis.fetch = original;
  }
});

test("Telegram limits one chat", async () => {
  const original = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (url, init = {}) => {
    if (String(url).startsWith("https://api.telegram.org/")) {
      sent.push(init.body instanceof FormData ? { document: true } : JSON.parse(init.body));
      return Response.json({ ok: true });
    }
    return init.method === "PATCH" ? warpOk() : regOk();
  };
  const tap = () => handleUpdate({ callback_query: { id: "t", message: { message_id: 6, chat: { id: 777 } }, data: "g:xray:162.159.192.1:2408" } });
  try {
    for (let i = 0; i < 5; i++) await tap();
    assert.equal(sent.filter((m) => m.document).length, 5, "five generations went through");
    await tap();
    assert.match(sent.at(-1).text, /Слишком много запросов/);
  } finally {
    globalThis.fetch = original;
  }
});

test("Telegram: a refusal from the Bot API is logged without the token, and a hung call is cut off", async () => {
  const original = globalThis.fetch;
  const logged = [];
  const log = console.error;
  console.error = (...a) => logged.push(a.join(" "));
  const signals = [];
  globalThis.fetch = async (url, init = {}) => {
    signals.push(init.signal);
    return Response.json({ ok: false, description: "Bad Request: message is not modified" }, { status: 400 });
  };
  try {
    await handleUpdate({ message: { message_id: 1, chat: { id: 31337 }, text: "/start" } });
    assert.ok(logged.some((l) => /telegram sendMessage failed: HTTP 400 Bad Request/.test(l)));
    assert.ok(logged.every((l) => !/api\.telegram\.org|bot\w*:/.test(l)), "the URL (with the token) is not logged");
    assert.ok(signals.every((s) => s instanceof AbortSignal), "every call has a timeout");
  } finally {
    console.error = log;
    globalThis.fetch = original;
  }
});
