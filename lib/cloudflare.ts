import { WarpError } from "./errors";
import { fetchWithRetry } from "./retry";

const BASE_URL = "https://api.cloudflareclient.com/v0i1909051800";

const HEADERS = {
  "User-Agent": "okhttp/3.12.1",
  "Content-Type": "application/json",
} as const;

export interface WarpRegistration {
  /**
   * Client interface IPv6, the only per-registration value we need — the peer
   * public key and the IPv4 are WARP constants from config/warp.ts. Registration itself is still required: it's what makes the
   * freshly generated key valid at the WARP endpoint.
   */
  clientIPv6: string;
}

interface RegResponse {
  result?: { id?: string; token?: string };
}

interface WarpResponse {
  result?: {
    config?: {
      interface?: { addresses?: { v6?: string } };
    };
  };
}

/**
 * Time for the whole registration (both requests together), ms. Each request
 * retries on its own, so without a shared deadline the worst case would be the
 * per-request budget twice over. Must stay below `maxDuration` of the route.
 */
export const REGISTRATION_BUDGET_MS = 20_000;

/** A Cloudflare request: retries 429 and network failures, everything else passes through. */
async function call(url: string, init: RequestInit, deadline: number): Promise<Response> {
  // Headers are merged, not replaced: activation adds Bearer on top of the shared ones.
  const headers = new Headers(HEADERS);
  new Headers(init.headers).forEach((value, key) => headers.set(key, value));
  try {
    // Whatever the first request left is all the second one gets.
    return await fetchWithRetry(url, { ...init, headers }, { budgetMs: deadline - Date.now() });
  } catch (err) {
    throw new WarpError("network", "Не удалось связаться с Cloudflare", { cause: err });
  }
}

/** A non-OK Cloudflare response: 429 is the per-IP limit, anything else is a service failure. */
function httpError(res: Response, action: string): WarpError {
  return new WarpError(res.status === 429 ? "ratelimit" : "cloudflare", `${action}: HTTP ${res.status}`);
}

/** Parses the response body; HTML instead of JSON also counts as a service failure. */
async function json<T>(res: Response, what: string): Promise<T> {
  try {
    return (await res.json()) as T;
  } catch (err) {
    throw new WarpError("cloudflare", `Некорректный ответ ${what}`, { cause: err });
  }
}

/**
 * Registers a fresh WireGuard public key with the Cloudflare WARP API and
 * enables WARP, returning the peer key and assigned client addresses needed to
 * build a working config.
 */
export async function registerWarp(
  publicKey: string,
  { budgetMs = REGISTRATION_BUDGET_MS }: { budgetMs?: number } = {},
): Promise<WarpRegistration> {
  const deadline = Date.now() + budgetMs;
  const reg = await call(
    `${BASE_URL}/reg`,
    {
      method: "POST",
      body: JSON.stringify({
        install_id: "",
        tos: new Date().toISOString(),
        key: publicKey,
        fcm_token: "",
        type: "ios",
        locale: "en_US",
      }),
    },
    deadline,
  );
  if (!reg.ok) throw httpError(reg, "Регистрация не удалась");

  const regData = await json<RegResponse>(reg, "регистрации");
  const id = regData.result?.id;
  const token = regData.result?.token;
  if (!id || !token) throw new WarpError("cloudflare", "Некорректный ответ регистрации Cloudflare");

  const warp = await call(
    `${BASE_URL}/reg/${id}`,
    {
      method: "PATCH",
      headers: { ...HEADERS, Authorization: `Bearer ${token}` },
      body: JSON.stringify({ warp_enabled: true }),
    },
    deadline,
  );
  if (!warp.ok) throw httpError(warp, "Активация WARP не удалась");

  const warpData = await json<WarpResponse>(warp, "конфигурации WARP");
  const clientIPv6 = warpData.result?.config?.interface?.addresses?.v6;
  if (!clientIPv6) {
    throw new WarpError("cloudflare", "Некорректный ответ конфигурации WARP");
  }

  return { clientIPv6 };
}
