/** Single list of providers: plain DNS for AWG/bootstrap and DoH for proxy clients.
 * The addresses are published at https://info.dns.malw.link/ and https://pereval.top/.
 */
export const DNS_PROVIDERS = [
  { name: "MALW", ips: ["179.254.166.171", "164.5.224.81"], doh: "https://dns.malw.link/dns-query" },
  { name: "Перевал", ips: ["153.80.200.170"], doh: "https://free.pereval.top/dns-query" },
] as const;

export const DNS_SERVERS = DNS_PROVIDERS.flatMap((provider) => [...provider.ips]);
export const DOH_SERVERS = DNS_PROVIDERS.map((provider) => provider.doh);
