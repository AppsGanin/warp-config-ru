import { GUIDES, OS_OPTIONS } from "@/config/guides";
import type { ConfigFormat } from "@/types";

/**
 * Инструкции по подключению для всех ОС — нативные <details>, поэтому текст
 * попадает в HTML. Это же содержимое открывается в модалке генератора.
 */
export function OsGuides({ format }: { format: ConfigFormat }) {
  const guides = GUIDES[format];

  return (
    <div className="flex flex-col gap-2">
      {OS_OPTIONS.map((os) => {
        const { apps } = guides[os.id];
        return (
          <details
            key={os.id}
            className="group rounded-xl border border-hairline bg-surface px-4 py-3 transition-colors open:border-hairline-strong"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
              <span>
                {os.label}
                <span className="ml-2 text-[12.5px] font-medium text-mute">
                  {apps.map((a) => a.name).join(", ")}
                </span>
              </span>
              <svg
                className="flex-none text-mute transition-transform group-open:rotate-180"
                width="12"
                height="12"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                aria-hidden="true"
              >
                <path d="M6 9l6 6 6-6" />
              </svg>
            </summary>

            <div className="mt-3 flex flex-col gap-4">
              {apps.map((app, ai) => (
                <section key={app.name} className={ai > 0 ? "border-t border-hairline pt-3" : ""}>
                  {apps.length > 1 && (
                    <h3 className="mb-1.5 text-[12.5px] font-bold uppercase tracking-wide text-brand">
                      {app.name}
                    </h3>
                  )}
                  <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-[13.5px] leading-relaxed text-body marker:text-mute">
                    {app.steps.map((step, i) => (
                      <li key={i}>{step}</li>
                    ))}
                  </ol>
                  <div className="mt-1 flex flex-wrap gap-x-4">
                    {app.links.map((link) => (
                      <a
                        key={link.url}
                        className="inline-flex items-center gap-1 text-[13px] font-semibold text-brand transition-colors hover:text-brand-hover"
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Скачать {link.app} ↗
                      </a>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          </details>
        );
      })}
    </div>
  );
}
