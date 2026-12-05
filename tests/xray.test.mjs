import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import ts from "typescript";

// Resolve the same TypeScript aliases as Next, without another test dependency.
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
const { WARP_HOSTS, WARP_PORTS, WARP_IP_POOL } = await import("../config/endpoints.ts");
const { DNS_SERVERS, DOH_SERVERS } = await import("../config/dns.ts");
const { buildClash } = await import("../lib/builders/clash.ts");
const { buildAmneziaWG } = await import("../lib/builders/amneziawg.ts");
const { buildXray } = await import("../lib/builders/xray.ts");
const { generateConfig } = await import("../lib/warp.ts");
const { summarize } = await import("../lib/config-actions.ts");
const { handleUpdate } = await import("../lib/telegram.ts");
const xrayDoh = DOH_SERVERS.map(url => url.replace("https://", "https+local://"));
const params = { privateKey: Buffer.alloc(32, 1).toString("base64"), clientIPv6: "2606:4700:110::1234", host: "162.159.192.1", port: 2408, ipv6: false };

test("Every shared host/port reaches all formats and Clash endpoint routes", async () => {
  for (const host of WARP_HOSTS) for (const port of WARP_PORTS) {
    const p = { ...params, host, port };
    assert.equal(JSON.parse(buildXray(p)).outbounds[0].settings.peers[0].endpoint, host + ":" + port);
    assert.ok(buildAmneziaWG(p).includes("Endpoint = " + host + ":" + port + "\n"));
    const clash = await buildClash(p);
    assert.equal(clash.split("\n").filter(l => l === "    server: " + host).length, 3);
    assert.equal(clash.split("\n").filter(l => l === "    port: " + port).length, 3);
    assert.equal(clash.includes("  - IP-CIDR," + host + "/32,DIRECT,no-resolve"), WARP_IP_POOL.includes(host));
    assert.ok(!/WARP_(HOST|PORT|ENDPOINT)/.test(clash));
    assert.ok(clash.includes("tproxy-port: 7894"));
  }
});

test("All formats use shared DNS including Clash direct routes in both IP modes", async () => {
  for (const ipv6 of [false, true]) {
    const p = { ...params, ipv6 };
    assert.deepEqual(JSON.parse(buildXray(p)).dns.servers, xrayDoh);
    assert.ok(buildAmneziaWG(p).includes("DNS = " + DNS_SERVERS.join(", ")));
    const clash = await buildClash(p);
    for (const field of ["default-nameserver", "nameserver", "proxy-server-nameserver"]) {
      const line = clash.split("\n").find(l => l.startsWith("  " + field + ":"));
      assert.deepEqual(JSON.parse(line.slice(line.indexOf(":") + 1)), field === "default-nameserver" ? DNS_SERVERS : DOH_SERVERS);
    }
    for (const ip of DNS_SERVERS) assert.ok(clash.includes("  - IP-CIDR," + ip + "/32,DIRECT,no-resolve"));
    assert.ok(!/DNS_SERVERS|DOH_SERVERS|DNS_DIRECT_RULES/.test(clash));
    assert.ok(clash.includes("respect-rules: false"));
    assert.ok(xrayDoh.every(url => url.startsWith("https+local://")));
  }
});

test("Shared three-mask picker reaches AWG/Xray; Clash retains fixed masks", async () => {
  const { MASK_1, MASK_2, MASK_3 } = await import("../config/warp-mask.ts");
  for (const hex of [MASK_1, MASK_2, MASK_3]) {
    assert.match(hex, /^(?:[0-9a-f]{2})+$/);
  }
  assert.match(MASK_1, /^[0-9a-f]{2500}$/);
  const { pickMask } = await import("../config/warp-mask.ts");
  const random = Math.random;
  try {
    for (const [value, mask] of [[0, MASK_1], [1 / 3, MASK_2], [2 / 3, MASK_3], [0.999999, MASK_3]]) {
      Math.random = () => value;
      assert.equal(pickMask(), mask);
      for (const ipv6 of [false, true]) {
        const p = { ...params, ipv6 };
        const noise = JSON.parse(buildXray(p)).outbounds[1].settings.noises[0];
        assert.deepEqual(noise, { delay: "1-2", packet: mask, type: "hex" });
        assert.ok(buildAmneziaWG(p).includes(`I1 = <b 0x${mask}>`));
      }
    }
  } finally { Math.random = random; }
  const clash = await buildClash(params);
  assert.ok(clash.includes(`i1-alt1: &i1-alt1 <b 0x${MASK_1}>`));
  assert.ok(clash.includes(`i1-alt2: &i1-alt2 <b 0x${MASK_3}>`));
  assert.ok(clash.includes(`i1-alt3: &i1-alt3 <b 0x${MASK_2}>`));
  assert.ok(!clash.includes("i2:"));
  assert.ok(!clash.includes("i2-alt"));
  assert.equal(new Set([MASK_1, MASK_2, MASK_3]).size, 3);
  assert.ok(!/\bMASK_\d+(?:_I[12])?\b/.test(clash));
});
test("Xray IPv4: credentials, endpoint, local proxies, noise chain and DNS route", () => {
  const c = JSON.parse(buildXray(params));
  const w = c.outbounds[0];
  assert.equal(w.settings.secretKey, params.privateKey);
  assert.equal(w.settings.peers[0].endpoint, "162.159.192.1:2408");
  assert.deepEqual(w.settings.address, ["172.16.0.2/32"]);
  assert.deepEqual(w.settings.peers[0].allowedIPs, ["0.0.0.0/0"]);
  assert.equal(w.settings.domainStrategy, "ForceIPv4");
  assert.equal(c.dns.queryStrategy, "UseIPv4");
  assert.deepEqual(c.dns.servers, xrayDoh);
  assert.deepEqual(c.inbounds.map(i => [i.listen, i.port]), [["127.0.0.1", 10808], ["127.0.0.1", 10809]]);
  assert.equal(w.streamSettings.sockopt.dialerProxy, c.outbounds[1].tag);
  const noises = c.outbounds[1].settings.noises;
  assert.equal(noises.length, 9);
  assert.match(noises[0].packet, /^[0-9a-f]+$/);
  assert.equal(noises[0].packet.length % 2, 0);
  assert.ok(noises.slice(1).every(n => n.type === "rand" && n.packet === "23-911"));
  assert.deepEqual(c.routing.rules.map(r => r.outboundTag), ["dns-out", "direct", "direct", "warp"]);
  assert.equal(c.routing.rules[0].port, "53");
});
test("Xray sniffing preserves DNS relay destinations in both IP modes", () => {
  for (const ipv6 of [false, true]) {
    const c = JSON.parse(buildXray({ ...params, ipv6 }));
    assert.deepEqual(c.inbounds.map(i => i.protocol), ["socks", "http"]);
    for (const inbound of c.inbounds) {
      assert.deepEqual(inbound.sniffing, {
        destOverride: ["http", "tls"], enabled: true, routeOnly: true,
      });
    }
  }
});
test("Xray intercepts TCP/UDP DNS before WARP in both IP modes", () => {
  for (const ipv6 of [false, true]) {
    const c = JSON.parse(buildXray({ ...params, ipv6 }));
    const rule = c.routing.rules[0];
    assert.deepEqual(rule, { network: "tcp,udp", outboundTag: "dns-out", port: "53", type: "field" });
    const outbound = c.outbounds.find(o => o.tag === rule.outboundTag);
    assert.deepEqual(outbound, { protocol: "dns", settings: {}, tag: "dns-out" });
    // No target rewrite or dialer proxy: A/AAAA go to built-in DNS, not a plaintext server.
    assert.deepEqual(c.dns.servers, xrayDoh);
    assert.ok(c.dns.servers.every(url => url.startsWith("https+local://")));
    assert.deepEqual(c.routing.rules.at(-1), { network: "tcp,udp", outboundTag: "warp", type: "field" });
    assert.ok(c.routing.rules.every(r => c.outbounds.some(o => o.tag === r.outboundTag)));
  }
});
const { DIRECT_DOMAINS } = await import("../config/direct-domains.ts");
test("Xray uses the embedded domain list, allows QUIC and bypasses private IPs", () => {
  const expected = DIRECT_DOMAINS;
  assert.equal(expected.length, 649);
  assert.equal(new Set(expected).size, expected.length);
  for (const entry of expected) {
    assert.match(entry, /^(domain|full|regexp):.+$/);
    if (entry.startsWith("regexp:")) assert.doesNotThrow(() => new RegExp(entry.slice(7)));
  }
  for (const domain of ["domain:lan", "domain:ipify.org", "domain:gosuslugi.ru"]) {
    assert.ok(expected.includes(domain));
  }
  for (const ipv6 of [false, true]) {
    const c = JSON.parse(buildXray({ ...params, ipv6 }));
    assert.ok(!c.routing.rules.some(r => r.port === "443" || r.outboundTag === "block"));
    assert.deepEqual(c.routing.rules[1], { domain: expected, outboundTag: "direct", type: "field" });
    assert.deepEqual(c.routing.rules[2], { ip: ["127.0.0.0/8", "10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16", "100.64.0.0/10", "169.254.0.0/16", "::1/128", "fc00::/7", "fe80::/10"], outboundTag: "direct", type: "field" });
    assert.equal(c.outbounds.find(o => o.tag === "direct").protocol, "freedom");
    assert.ok(!c.outbounds.some(o => o.protocol === "blackhole"));
    assert.ok(!c.routing.rules.some(r => r.protocol?.includes("bittorrent")));
    assert.ok(expected.includes("full:router.asus.com"));
    assert.ok(expected.includes("regexp:^[a-z]([a-z0-9-]{0,61}[a-z0-9])?$"));
    assert.ok(!expected.includes("domain:ru"));
    assert.ok(!expected.includes("domain:ipinfo.io"));
  }
});
test("Xray dual stack and repeated builds do not retain credentials", () => {
  for (const address of [params.clientIPv6, params.clientIPv6 + "/128"]) {
    const c = JSON.parse(buildXray({ ...params, ipv6: true, clientIPv6: address, host: "engage.cloudflareclient.com" }));
    assert.deepEqual(c.outbounds[0].settings.address, ["172.16.0.2/32", params.clientIPv6 + "/128"]);
    assert.deepEqual(c.outbounds[0].settings.peers[0].allowedIPs, ["0.0.0.0/0", "::/0"]);
    assert.deepEqual(c.dns.servers, xrayDoh);
  }
  assert.equal(JSON.parse(buildXray({ ...params, privateKey: "next-key" })).outbounds[0].settings.secretKey, "next-key");
  assert.equal(JSON.parse(buildXray(params)).outbounds[0].settings.address.length, 1);
});
test("Generation pipeline for all formats and Telegram Xray wizard (mock Cloudflare/Telegram)", async () => {
  const original = globalThis.fetch;
  const telegram = [];
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith("https://api.telegram.org/")) {
      telegram.push({ url: String(url), body: init.body });
      return Response.json({ ok: true });
    }
    return Response.json(init.method === "POST" ? { result: { id: "test", token: "test" } } : { result: { config: { interface: { addresses: { v6: params.clientIPv6 } } } } });
  };
  try {
    for (const [format, ext] of [["xray", "json"], ["clash", "yaml"], ["amneziawg", "conf"]]) {
      const r = await generateConfig({ format, host: params.host, port: params.port });
      for (const choices of [{}, { host: "auto", port: "auto" }]) {
        const automatic = await generateConfig({ format, ...choices });
        const [host, port] = automatic.meta.endpoint.split(":");
        assert.ok(WARP_IP_POOL.includes(host));
        assert.ok(WARP_PORTS.includes(Number(port)));
      }
      assert.ok(r.fileName.endsWith("." + ext));
      assert.equal(r.meta.endpoint, "162.159.192.1:2408");
      assert.equal(r.meta.ipv6, false);
      if (format === "xray") {
        const c = JSON.parse(r.config);
        assert.equal(Buffer.from(c.outbounds[0].settings.secretKey, "base64").length, 32);
        assert.match(summarize(r.meta), /^Xray/);
      }
    }
    await handleUpdate({ message: { message_id: 1, chat: { id: 1 }, text: "/start" } });
    assert.match(telegram.at(-1).body, /f:xray/);
    await handleUpdate({ callback_query: { id: "test", message: { message_id: 1, chat: { id: 1 } }, data: "g:xray:162.159.192.1:2408" } });
    const document = telegram.find(r => r.url.endsWith("/sendDocument")).body.get("document");
    assert.match(document.name, /^warp-xray-.*\.json$/);
    assert.equal(JSON.parse(await document.text()).outbounds[0].protocol, "wireguard");
  } finally { globalThis.fetch = original; }
});
