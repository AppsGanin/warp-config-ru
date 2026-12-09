import assert from "node:assert/strict";
import { test } from "node:test";
import { generateKeyPairSync } from "node:crypto";
import "./ts-hooks.mjs";

const { registerWarp } = await import("../lib/cloudflare.ts");
const { WarpError } = await import("../lib/errors.ts");

const pub = Buffer.from(generateKeyPairSync("x25519").publicKey.export({ type: "spki", format: "der" }).slice(-32)).toString("base64");

/** Replaces fetch and returns the request log (url, method, headers). */
async function withFetch(fake, fn) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET", headers: new Headers(init.headers) });
    return fake(calls.length, { url: String(url), method: init.method ?? "GET", headers: new Headers(init.headers) });
  };
  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = original;
  }
}

const regOk = () => Response.json({ result: { id: "reg-1", token: "tok-1" } });
const warpOk = () => Response.json({ result: { config: { interface: { addresses: { v6: "2606:4700:110::1" } } } } });

test("регистрация и активация: PATCH уходит на reg/<id> с Bearer-токеном", async () => {
  await withFetch((n) => (n === 1 ? regOk() : warpOk()), async (calls) => {
    const reg = await registerWarp(pub);
    assert.equal(reg.clientIPv6, "2606:4700:110::1");
    assert.equal(calls.length, 2);
    assert.equal(calls[1].method, "PATCH");
    assert.match(calls[1].url, /\/reg\/reg-1$/);
    assert.equal(calls[1].headers.get("authorization"), "Bearer tok-1");
    assert.equal(calls[1].headers.get("user-agent"), "okhttp/3.12.1");
  });
});

test("429 на регистрации — код ratelimit", async () => {
  await withFetch(() => new Response("busy", { status: 429 }), async () => {
    await assert.rejects(() => registerWarp(pub), (err) => {
      assert.ok(err instanceof WarpError);
      assert.equal(err.code, "ratelimit");
      assert.match(err.message, /HTTP 429/);
      return true;
    });
  });
});

test("429 на активации — тоже ratelimit", async () => {
  await withFetch((n) => (n === 1 ? regOk() : new Response("busy", { status: 429 })), async () => {
    await assert.rejects(() => registerWarp(pub), (err) => err instanceof WarpError && err.code === "ratelimit");
  });
});

test("прочий не-OK ответ — код cloudflare", async () => {
  await withFetch(() => new Response("forbidden", { status: 403 }), async () => {
    await assert.rejects(() => registerWarp(pub), (err) => err instanceof WarpError && err.code === "cloudflare");
  });
});

test("обрезанный/не-JSON ответ — код cloudflare, а не падение парсера", async () => {
  await withFetch(() => new Response("<html>oops", { status: 200 }), async () => {
    await assert.rejects(() => registerWarp(pub), (err) => err instanceof WarpError && err.code === "cloudflare");
  });
});

test("сетевой сбой — код network", async () => {
  await withFetch(() => {
    throw new TypeError("fetch failed");
  }, async () => {
    await assert.rejects(() => registerWarp(pub), (err) => err instanceof WarpError && err.code === "network");
  });
});

test("без война в ответе — cloudflare", async () => {
  await withFetch(() => Response.json({ result: {} }), async () => {
    await assert.rejects(() => registerWarp(pub), (err) => err instanceof WarpError && err.code === "cloudflare");
  });
});

test("бюджет времени общий: на активацию остаётся то, что не потратила регистрация", async () => {
  await withFetch(async (n) => {
    // Registration eats the whole budget, so activation must not even start.
    await new Promise((r) => setTimeout(r, 80));
    return n === 1 ? regOk() : warpOk();
  }, async (calls) => {
    await assert.rejects(() => registerWarp(pub, { budgetMs: 50 }), (err) => {
      assert.ok(err instanceof WarpError);
      assert.equal(err.code, "network");
      return true;
    });
    assert.equal(calls.length, 1);
  });
});
