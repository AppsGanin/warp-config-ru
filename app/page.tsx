import type { Metadata } from "next";
import Link from "next/link";
import Generator from "@/components/Generator";
import { PageShell } from "@/components/PageShell";
import { JsonLd } from "@/components/JsonLd";
import { FaqList } from "@/components/FaqList";
import { COMMON_FAQ, HOME_SECTIONS } from "@/config/seo-content";
import { SPONSOR, isSponsorEnabled } from "@/config/sponsor";
import { SITE_DESCRIPTION, SITE_KEYWORDS, SITE_NAME } from "@/config/site";
import { WARP_HOSTS, WARP_PORTS } from "@/config/endpoints";
import { SITE_URL } from "@/lib/site-url";

export const metadata: Metadata = {
  // The home page title comes from the layout template; only the canonical URL is set here.
  alternates: { canonical: "/" },
  description: SITE_DESCRIPTION,
};

const FORMAT_LINKS = [
  {
    href: "/amneziawg",
    label: "AmneziaWG",
    text: "Файл .conf с маскировкой пакетов для AmneziaVPN и Incy.",
  },
  {
    href: "/clash",
    label: "Clash",
    text: "Профиль .yaml для mihomo: WARP плюс прямые маршруты по группам.",
  },
  {
    href: "/xray",
    label: "Xray",
    text: "Полный JSON с WireGuard outbound и готовыми правилами маршрутизации.",
  },
] as const;

const STEPS = [
  "Выберите формат, эндпоинт и порт — по умолчанию оба в режиме «Авто».",
  "Нажмите «Сгенерировать»: генератор создаст новую пару ключей X25519 и зарегистрирует её в Cloudflare WARP.",
  "Скачайте файл, импортируйте его в клиент и включите подключение. Инструкция для вашего устройства — в модалке результата.",
] as const;

export default function Home() {
  const sponsor = isSponsorEnabled() ? SPONSOR : null;

  const homeFaq = COMMON_FAQ.slice(0, 4);
  const webApp = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    url: SITE_URL,
    name: `${SITE_NAME} — генератор конфигов Cloudflare WARP`,
    description: SITE_DESCRIPTION,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Windows, macOS, Linux, Android, iOS",
    inLanguage: "ru-RU",
    isAccessibleForFree: true,
    offers: { "@type": "Offer", price: "0", priceCurrency: "RUB" },
    featureList: [
      "Конфиг AmneziaWG (.conf) с обфускацией",
      "Профиль Clash / mihomo (.yaml)",
      "Полный JSON-конфиг Xray",
      "Свежие ключи X25519 при каждой генерации",
      `Эндпоинты: ${WARP_HOSTS.length} адресов Cloudflare, порты: ${WARP_PORTS.join(", ")}`,
    ],
    keywords: SITE_KEYWORDS.join(", "),
  };

  const faqLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: homeFaq.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <PageShell>
      <JsonLd data={[webApp, faqLd]} />

      <header className="flex flex-col items-center gap-3 text-center">
        <p className="m-0 font-mono text-xs font-medium uppercase tracking-[0.14em] text-brand">
          {SITE_NAME}
        </p>
        <h1 className="text-balance text-[32px] font-extrabold leading-[1.1] tracking-tight text-ink sm:text-[38px]">
          Бесплатный VPN на Cloudflare WARP
        </h1>
        <p className="m-0 max-w-md text-pretty text-[15px] leading-relaxed text-body">
          Конфиги AmneziaWG, Clash или Xray со свежими ключами — за пару секунд.
          Без аккаунта, подписки и своих серверов.
        </p>
      </header>

      <div>
        <Generator sponsor={sponsor} />
      </div>

      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-extrabold tracking-tight text-ink">
          Бесплатный VPN на WARP: что это
        </h2>
        <p className="m-0 text-[15px] leading-relaxed text-body">
          Cloudflare WARP — бесплатный VPN-сервис самой Cloudflare. Платить за него
          не нужно, поэтому вы получаете не подписку и не аккаунт, а готовый файл
          конфига: его импортирует клиент на вашем устройстве, и трафик идёт через
          сеть Cloudflare.
        </p>
        <p className="m-0 text-[15px] leading-relaxed text-body">
          Генератор собирает конфиг под нужный формат: AmneziaWG с обфускацией,
          профиль Clash с прямыми российскими маршрутами или полный JSON для Xray.
          Ключи создаются заново при каждой генерации, поэтому файл всегда свежий.
        </p>
      </section>

      {HOME_SECTIONS.map((section) => (
        <section key={section.heading} className="flex flex-col gap-3">
          <h2 className="text-[20px] font-extrabold tracking-tight text-ink">{section.heading}</h2>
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
        <h2 className="text-[20px] font-extrabold tracking-tight text-ink">Как это работает</h2>
        <ol className="m-0 flex list-decimal flex-col gap-2 pl-5 text-[14.5px] leading-relaxed text-body marker:text-mute">
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="m-0 text-[14.5px] leading-relaxed text-body">
          Ключи создаются заново при каждой генерации и нигде не сохраняются.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-extrabold tracking-tight text-ink">Три формата — один генератор</h2>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-3">
          {FORMAT_LINKS.map((item) => (
            <li key={item.href} className="m-0">
              <Link
                href={item.href}
                className="flex h-full flex-col gap-1.5 rounded-xl border border-hairline bg-surface p-4 transition-all hover:-translate-y-px hover:border-brand"
              >
                <span className="text-[15px] font-bold text-ink">{item.label}</span>
                <span className="text-[13px] leading-relaxed text-body">{item.text}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="m-0 text-[14px] leading-relaxed text-body">
          Не знаете, что выбрать?{" "}
          <Link className="font-semibold text-brand transition-colors hover:text-brand-hover" href="/faq">
            Ответы на частые вопросы
          </Link>{" "}
          — про клиенты, ограничения и работу без своего сервера.
        </p>
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="text-[20px] font-extrabold tracking-tight text-ink">Частые вопросы</h2>
        <FaqList items={homeFaq} />
        <p className="m-0 text-[14px] leading-relaxed text-body">
          <Link className="font-semibold text-brand transition-colors hover:text-brand-hover" href="/faq">
            Все вопросы и ответы
          </Link>{" "}
          — про клиенты, лимиты Cloudflare и хранение ключей.
        </p>
      </section>
    </PageShell>
  );
}
