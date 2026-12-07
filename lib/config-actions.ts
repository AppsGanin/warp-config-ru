import type { ConfigMeta } from "@/types";

/** Download the generated config as a file. */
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

/** Copy the config to the clipboard; false if the browser refused. */
export async function copyConfig(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/** Short config label for headings. */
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
