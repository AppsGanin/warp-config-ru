/** Единый список провайдеров: обычный DNS для AWG/bootstrap и DoH для proxy-клиентов.
 * Адреса опубликованы на https://info.dns.malw.link/ и https://pereval.top/.
 */
export const DNS_PROVIDERS = [
  { name: "MALW", ips: ["179.254.166.171", "164.5.224.81"], doh: "https://dns.malw.link/dns-query" },
  { name: "Перевал", ips: ["153.80.200.170"], doh: "https://free.pereval.top/dns-query" },
] as const;

export const DNS_SERVERS = DNS_PROVIDERS.flatMap((provider) => [...provider.ips]);
export const DOH_SERVERS = DNS_PROVIDERS.map((provider) => provider.doh);
