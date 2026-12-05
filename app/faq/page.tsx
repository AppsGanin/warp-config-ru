import type { Metadata } from "next";
import Link from "next/link";
import { FaqList } from "@/components/FaqList";
import { JsonLd } from "@/components/JsonLd";
import { PageShell } from "@/components/PageShell";
import { COMMON_FAQ, FAQ_INTRO } from "@/config/seo-content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Вопросы и ответы о конфигах Cloudflare WARP",
  description:
    "Частые вопросы про конфиги Cloudflare WARP: платно ли это, нужен ли аккаунт, где хранятся ключи, какие клиенты подходят и почему туннель не поднимается.",
  path: "/faq",
  imageAlt: "Вопросы и ответы о конфигах Cloudflare WARP",
});

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: COMMON_FAQ.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };

  return (
    <PageShell breadcrumb={{ href: "/faq", label: "Вопросы" }}>
      <JsonLd data={jsonLd} />

      <header className="flex flex-col gap-3">
        <h1 className="text-balance text-[30px] font-extrabold leading-[1.12] tracking-tight text-ink sm:text-[36px]">
          Вопросы и ответы о конфигах Cloudflare WARP
        </h1>
        {FAQ_INTRO.map((text) => (
          <p key={text} className="m-0 text-[15.5px] leading-relaxed text-body">
            {text}
          </p>
        ))}
      </header>

      <FaqList items={COMMON_FAQ} />

      <section className="flex flex-col gap-2 border-t border-hairline pt-6">
        <h2 className="text-[18px] font-extrabold tracking-tight text-ink">Куда дальше</h2>
        <p className="m-0 text-[15px] leading-relaxed text-body">
          <Link href="/" className="font-semibold text-brand transition-colors hover:text-brand-hover">
            Открыть генератор
          </Link>{" "}
          или перейти к инструкции по конкретному формату:{" "}
          <Link href="/amneziawg" className="font-semibold text-brand transition-colors hover:text-brand-hover">
            AmneziaWG
          </Link>
          ,{" "}
          <Link href="/clash" className="font-semibold text-brand transition-colors hover:text-brand-hover">
            Clash
          </Link>
          ,{" "}
          <Link href="/xray" className="font-semibold text-brand transition-colors hover:text-brand-hover">
            Xray
          </Link>
          .
        </p>
      </section>
    </PageShell>
  );
}
