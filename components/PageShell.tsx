import Link from "next/link";
import { NAV_LINKS, SITE_NAME } from "@/config/site";
import { SiteFooter } from "@/components/SiteFooter";

/**
 * Page shell: shared width, background, header with navigation and a footer with
 * the theme switch. Content pages add breadcrumbs.
 */
export function PageShell({
  children,
  breadcrumb,
}: {
  children: React.ReactNode;
  breadcrumb?: { href: string; label: string };
}) {
  return (
    <main className="flex min-h-dvh flex-col items-center px-5 pb-10 pt-6 [background:var(--page-glow)]">
      <div className="w-full max-w-2xl">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-4">
          <Link href="/" className="flex items-center gap-2.5 text-[15px] font-extrabold tracking-tight text-ink">
            {/* A small static SVG: next/image would only add a wrapper. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/icon.svg" alt="" width={28} height={28} className="rounded-lg" />
            {SITE_NAME}
          </Link>
          <div className="flex items-center gap-4">
            <nav aria-label="Форматы конфигов" className="flex flex-wrap items-center gap-x-4 gap-y-1">
              {NAV_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-[13px] font-semibold text-body transition-colors hover:text-brand"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </header>

        {breadcrumb && (
          <nav aria-label="Хлебные крошки" className="mt-4 text-[12.5px] text-mute">
            <Link href="/" className="transition-colors hover:text-brand">
              Генератор
            </Link>
            <span aria-hidden="true" className="px-1.5">
              /
            </span>
            <span className="text-body">{breadcrumb.label}</span>
          </nav>
        )}

        <div className="flex flex-col gap-8 pt-6">{children}</div>
      </div>

      <div className="w-full max-w-2xl">
        <SiteFooter />
      </div>
    </main>
  );
}
