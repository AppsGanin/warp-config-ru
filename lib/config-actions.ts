import type { ConfigMeta } from "@/types";

/** Скачать готовый конфиг как файл. */
export function download(fileName: string, config: string): void {
  const blob = new Blob([config], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

/** Скопировать конфиг в буфер обмена; false — если браузер не разрешил. */
export async function copyConfig(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Короткая подпись конфига для заголовков. */
export function summarize(meta: ConfigMeta): string {
  switch (meta.format) {
    case "amneziawg":
      return `AmneziaWG · ${meta.endpoint ?? "—"}`;
    case "xray":
      return `Xray · ${meta.endpoint ?? "—"}`;
    case "clash":
      return "Clash";
  }
}
