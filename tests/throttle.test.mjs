import assert from "node:assert/strict";
import { test } from "node:test";
import "./ts-hooks.mjs";

const { createRateLimiter, createCooldown, clientKey } = await import("../lib/throttle.ts");

test("Sliding window: the limit applies per key and frees up as the window moves", () => {
  const rl = createRateLimiter({ limit: 2, windowMs: 10_000 });
  assert.deepEqual(rl.check("a", 0), { ok: true, retryAfter: 0 });
  assert.ok(rl.check("a", 1_000).ok);
  assert.deepEqual(rl.check("a", 2_000), { ok: false, retryAfter: 8 });
  assert.ok(rl.check("b", 2_000).ok, "another client is unaffected");
  assert.equal(rl.check("a", 9_999).ok, false);
  assert.ok(rl.check("a", 10_001).ok, "the first hit left the window");
});

test("Rejected requests do not extend the block", () => {
  const rl = createRateLimiter({ limit: 1, windowMs: 10_000 });
  rl.check("a", 0);
  for (let t = 1_000; t < 9_000; t += 1_000) assert.equal(rl.check("a", t).ok, false);
  assert.ok(rl.check("a", 10_001).ok);
});

test("The key table stays bounded under a flood of distinct clients", () => {
  const rl = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 10 });
  for (let i = 0; i < 100; i++) rl.check("ip" + i, i);
  // The newest client is still tracked, an old one has been forgotten.
  assert.equal(rl.check("ip99", 200).ok, false);
  assert.equal(rl.check("ip0", 200).ok, true);
});

test("Cooldown counts down, clears and reports whole seconds", () => {
  const cd = createCooldown(30_000);
  assert.equal(cd.remaining(0), 0);
  cd.trip(0);
  assert.equal(cd.remaining(1), 30);
  assert.equal(cd.remaining(29_001), 1);
  assert.equal(cd.remaining(30_000), 0);
  cd.trip(0);
  cd.clear();
  assert.equal(cd.remaining(1), 0);
});

test("Client key prefers the platform address headers", () => {
  const req = (h) => new Request("http://x/", { headers: h });
  assert.equal(clientKey(req({ "x-real-ip": "1.1.1.1", "x-forwarded-for": "2.2.2.2" })), "1.1.1.1");
  assert.equal(clientKey(req({ "x-forwarded-for": "2.2.2.2, 3.3.3.3" })), "2.2.2.2");
  assert.equal(clientKey(req({})), "unknown");
});
