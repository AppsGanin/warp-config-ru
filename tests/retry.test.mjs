import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import ts from "typescript";

// The same TypeScript loader as in xray.test.mjs: no extra dependencies.
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("@/")) specifier = pathToFileURL(process.cwd() + "/" + specifier.slice(2) + ".ts").href;
    if (specifier.startsWith(".") && context.parentURL?.endsWith(".ts") && !/\.\w+$/.test(specifier)) specifier += ".ts";
    return next(specifier, context);
  },
  load(url, context, next) {
    if (!url.endsWith(".ts")) return next(url, context);
    return { format: "module", shortCircuit: true, source: ts.transpileModule(readFileSync(new URL(url), "utf8"), {
      compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
    }).outputText };
  },
});

const { fetchWithRetry, backoffMs, retryAfterMs, RETRY_DEFAULTS } = await import("../lib/retry.ts");
const { errorText } = await import("../lib/error-text.ts");

// Short pauses: the tests check the number of attempts, not the actual timing.
const fast = { attempts: 3, baseDelayMs: 1, maxDelayMs: 2, budgetMs: 2000, attemptTimeoutMs: 1000 };

/** Replaces fetch for the duration of a test and returns the call log. */
async function withFetch(fake, fn) {
  const original = globalThis.fetch;
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push(url);
    return fake(calls.length, url, init);
  };
  try {
    return await fn(calls);
  } finally {
    globalThis.fetch = original;
  }
}

test("429 повторяется и после исчерпания попыток отдаётся последний ответ", async () => {
  await withFetch(() => new Response("busy", { status: 429 }), async (calls) => {
    const res = await fetchWithRetry("https://api.test/reg", {}, fast);
    assert.equal(res.status, 429);
    assert.equal(calls.length, fast.attempts);
  });
});

test("успех после 429: второй запрос не повторяется", async () => {
  await withFetch(
    (n) => (n === 1 ? new Response("busy", { status: 429 }) : Response.json({ ok: true })),
    async (calls) => {
      const res = await fetchWithRetry("https://api.test/reg", {}, fast);
      assert.equal(res.status, 200);
      assert.deepEqual(await res.json(), { ok: true });
      assert.equal(calls.length, 2);
    },
  );
});

test("ответ не-429 не повторяется", async () => {
  await withFetch(() => new Response("nope", { status: 400 }), async (calls) => {
    const res = await fetchWithRetry("https://api.test/reg", {}, fast);
    assert.equal(res.status, 400);
    assert.equal(calls.length, 1);
  });
});

test("сетевой сбой повторяется, а успех с третьей попытки возвращается", async () => {
  await withFetch(
    (n) => {
      if (n < 3) throw new TypeError("fetch failed");
      return Response.json({ ok: true });
    },
    async (calls) => {
      const res = await fetchWithRetry("https://api.test/reg", {}, fast);
      assert.equal(res.status, 200);
      assert.equal(calls.length, 3);
    },
  );
});

test("сетевой сбой на всех попытках пробрасывается наверх", async () => {
  await withFetch(
    () => {
      throw new TypeError("fetch failed");
    },
    async (calls) => {
      await assert.rejects(() => fetchWithRetry("https://api.test/reg", {}, fast), /fetch failed/);
      assert.equal(calls.length, fast.attempts);
    },
  );
});

test("бюджет не даёт повторять дольше положенного", async () => {
  await withFetch(() => new Response("busy", { status: 429 }), async (calls) => {
    const res = await fetchWithRetry("https://api.test/reg", {}, { attempts: 5, baseDelayMs: 1000, maxDelayMs: 1000, budgetMs: 50 });
    assert.equal(res.status, 429);
    assert.equal(calls.length, 1);
  });
});

test("Retry-After длиннее допустимого — сразу отдаём 429, без ожидания", async () => {
  const started = Date.now();
  await withFetch(() => new Response("busy", { status: 429, headers: { "retry-after": "60" } }), async (calls) => {
    const res = await fetchWithRetry("https://api.test/reg", {}, { ...fast, budgetMs: 5000 });
    assert.equal(res.status, 429);
    assert.equal(calls.length, 1);
  });
  assert.ok(Date.now() - started < 1000);
});

test("короткий Retry-After пережидаем и повторяем", async () => {
  const started = Date.now();
  await withFetch(
    (n) => (n === 1 ? new Response("busy", { status: 429, headers: { "retry-after": "1" } }) : Response.json({ ok: true })),
    async (calls) => {
      const res = await fetchWithRetry("https://api.test/reg", {}, { ...fast, attempts: 2, budgetMs: 5000, retryAfterCapMs: 2000 });
      assert.equal(res.status, 200);
      assert.equal(calls.length, 2);
    },
  );
  assert.ok(Date.now() - started >= 900);
});

test("backoffMs держится в 50–100 % номинала и упирается в потолок", () => {
  assert.equal(backoffMs(1, {}, () => 0), 200); // 400 * 0.5
  assert.equal(backoffMs(1, {}, () => 1), 400);
  assert.equal(backoffMs(2, {}, () => 0), 400); // 800 * 0.5
  assert.equal(backoffMs(2, {}, () => 1), 800);
  assert.equal(backoffMs(20, {}, () => 1), RETRY_DEFAULTS.maxDelayMs);
  assert.equal(backoffMs(20, { maxDelayMs: 1000 }, () => 0.5), 750);
});

test("retryAfterMs читает только числовую форму", () => {
  assert.equal(retryAfterMs(new Response("", { status: 429, headers: { "retry-after": "30" } })), 30_000);
  assert.equal(retryAfterMs(new Response("", { status: 429, headers: { "retry-after": "0" } })), 0);
  assert.equal(retryAfterMs(new Response("", { status: 429, headers: { "retry-after": "Wed, 21 Oct 2026 07:28:00 GMT" } })), null);
  assert.equal(retryAfterMs(new Response("", { status: 429 })), null);
});

test("errorText: коды дают текст для пользователя, неизвестный код — сообщение сервера", () => {
  assert.match(errorText("ratelimit", "Регистрация не удалась: HTTP 429"), /ограничил генерацию/);
  assert.match(errorText("cloudflare", "x"), /Cloudflare/);
  assert.match(errorText("network", "x"), /Cloudflare/);
  assert.match(errorText("config", "x"), /конфиг/);
  assert.match(errorText("internal", "x"), /конфиг/);
  assert.equal(errorText(undefined, "Некорректный запрос"), "Некорректный запрос");
  assert.equal(errorText("internal", "Неизвестная ошибка"), "Не получилось собрать конфиг. Попробуйте ещё раз.");
});
