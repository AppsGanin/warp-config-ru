import assert from "node:assert/strict";
import { test } from "node:test";
import "./ts-hooks.mjs";

const { WARP_PUBLIC_KEY, WARP_CLIENT_IPV4, WARP_MTU } = await import("../config/warp.ts");
const { buildClash } = await import("../lib/builders/clash.ts");
const { buildAmneziaWG } = await import("../lib/builders/amneziawg.ts");
const { buildXray } = await import("../lib/builders/xray.ts");

const params = { privateKey: Buffer.alloc(32, 1).toString("base64"), clientIPv6: "2606:4700:110::1234", host: "162.159.192.1", port: 2408, ipv6: false };

test("WARP constants come from one place and reach every format", async () => {
  const clash = await buildClash(params);
  const awg = buildAmneziaWG(params);
  const xray = JSON.parse(buildXray(params));
  const wg = xray.outbounds[0].settings;

  assert.ok(clash.includes(`  public-key: ${WARP_PUBLIC_KEY}\n`));
  assert.ok(clash.includes(`  ip: ${WARP_CLIENT_IPV4}\n`));
  assert.ok(clash.includes(`  mtu: ${WARP_MTU}\n`));
  assert.ok(awg.includes(`PublicKey = ${WARP_PUBLIC_KEY}\n`));
  assert.ok(awg.includes(`Address = ${WARP_CLIENT_IPV4}\n`));
  assert.ok(awg.includes(`MTU = ${WARP_MTU}\n`));
  assert.equal(wg.peers[0].publicKey, WARP_PUBLIC_KEY);
  assert.deepEqual(wg.address, [`${WARP_CLIENT_IPV4}/32`]);
  assert.equal(wg.mtu, WARP_MTU);
});

test("No template placeholder survives in the Clash output, in either IP mode", async () => {
  for (const ipv6 of [false, true]) {
    const clash = await buildClash({ ...params, ipv6 });
    assert.doesNotMatch(clash, /WARP_[A-Z0-9_]+|PRIVATE_KEY|MASK_\d_I1/);
  }
});
