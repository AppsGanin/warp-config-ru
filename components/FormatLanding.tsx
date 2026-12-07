import Link from "next/link";
import Generator from "@/components/Generator";
import { FaqList } from "@/components/FaqList";
import { JsonLd } from "@/components/JsonLd";
import { OsGuides } from "@/components/OsGuides";
import { PageShell } from "@/components/PageShell";
import { SPONSOR, isSponsorEnabled } from "@/config/sponsor";
import { FORMAT_PAGES, type FormatPage } from "@/config/seo-content";
import type { ConfigFormat } from "@/types";
import { SITE_URL } from "@/lib/site-url";

/** Order and labels for cross-linking between formats. */
const OTHER_FORMATS: { format: ConfigFormat; slug: string; label: string }[] = [
  { format: "amneziawg", slug: "amneziawg", label: "AmneziaWG" },
  { format: "clash", slug: "clash", label: "Clash" },
  { format: "xray", slug: "xray", label: "Xray" },
];

const HOW_TO_STEPS = [
  "Выберите формат, эндпоинт и порт в генераторе на этой странице.",
  "Нажмите «Сгенерировать» — ключи создаются заново и регистрируются в Cloudflare WARP.",
  "Скачайте файл и импортируйте его в клиент для своего устройства.",
];

/**
 * A single-format page: the generator with the format preselected, the copy,
 * per-OS instructions, FAQ and schema.org markup.
 */
export function FormatLanding({ page, format }: { page: FormatPage; format: ConfigFormat }) {
  const sponsor = isSponsorEnabled() ? SPONSOR : null;
  const url = new URL(`/${page.slug}`, SITE_URL).toString();

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: `${page.label} конфиг Cloudflare WARP — ${page.label} генератор`,
      description: page.metaDescription,
      url,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Windows, macOS, Linux, Android, iOS",
      inLanguage: "ru-RU",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "RUB" },
    },
    {
      "@context": "https://schema.org",
      "@type": "HowTo",
      name: `Как получить конфиг ${page.label} для Cloudflare WARP`,
      description: page.lead,
      totalTime: "PT1M",
      step: HOW_TO_STEPS.map((text, i) => ({
        "@type": "HowToStep",
        position: i + 1,
        text,
      })),
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: page.faq.map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ];

  return (
    <PageShell breadcrumb={{ href: `/${page.slug}`, label: page.label }}>
      <JsonLd data={jsonLd} />

      <header className="flex flex-col gap-3">
        <h1 className="text-balance text-[30px] font-extrabold leading-[1.12] tracking-tight text-ink sm:text-[36px]">
          {page.h1}
        </h1>
        <p className="m-0 text-pretty text-[15.5px] leading-relaxed text-body">{page.lead}</p>
      </header>

      {/* Wrapper block: otherwise the generator's root nodes become flex items of
          the PageShell column (gap-8) and extra spacing appears between them. */}
      <div>
        <Generator sponsor={sponsor} initialFormat={format} showFormatSwitch={false} />
      </div>

      {page.sections.map((section) => (
        <section key={section.heading} className="flex flex-col gap-3">
          <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-ink">
            {section.heading}
          </h2>
          {section.paragraphs.map((text) => (
            <p key={text} className="m-0 text-[15px] leading-relaxed text-body">
              {text}
            </p>
          ))}
          {section.bullets && (
            <ul className="m-0 flex list-disc flex-col gap-1.5 pl-5 text-[15px] leading-relaxed text-body marker:text-mute">
              {section.bullets.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
        </section>
      ))}

      <section className="flex flex-col gap-3">
        <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-ink">
          Как подключить
        </h2>
        <p className="m-0 text-[15px] leading-relaxed text-body">
          Шаги для вашего устройства — ниже. Тот же список открывается в модальном окне после
          генерации, вместе со ссылками на клиенты.
        </p>
        <OsGuides format={format} />
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[22px] font-extrabold leading-tight tracking-tight text-ink">
          Частые вопросы про {page.label}
        </h2>
        <FaqList items={page.faq} />
      </section>

      <section className="flex flex-col gap-3 border-t border-hairline pt-6">
        <h2 className="text-[18px] font-extrabold tracking-tight text-ink">Другие форматы</h2>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {OTHER_FORMATS.filter((item) => item.format !== format).map((item) => (
            <li key={item.slug} className="m-0">
              <Link
                href={`/${item.slug}`}
                className="text-[15px] font-semibold text-brand transition-colors hover:text-brand-hover"
              >
                Конфиг {item.label} для Cloudflare WARP
              </Link>
              {" — "}
              <span className="text-[14px] text-body">{FORMAT_PAGES[item.format].metaTitle}</span>
            </li>
          ))}
          <li className="m-0">
            <Link
              href="/"
              className="text-[15px] font-semibold text-brand transition-colors hover:text-brand-hover"
            >
              Генератор на главной
            </Link>{" "}
            <span className="text-[14px] text-body">— все форматы в одном месте</span>
          </li>
        </ul>
      </section>
    </PageShell>
  );
}
