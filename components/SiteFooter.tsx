import Link from "next/link";
import ThemeToggle from "@/components/ThemeToggle";
import { DONATE_URL } from "@/config/donate";
import { GITHUB_URL, NAV_LINKS, TELEGRAM_URL } from "@/config/site";

/**
 * Shared footer: cross-links between content pages (internal links on every
 * page), donate, external profiles and the theme switch — it is needed on every
 * page, hence it lives here rather than in the header.
 */
export function SiteFooter() {
  return (
    <footer className="mt-auto flex w-full flex-col items-center gap-6 pt-14">
      <nav aria-label="Разделы сайта" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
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

      <div className="flex flex-col items-center gap-3">
        <a
          className="inline-flex items-center gap-2 rounded-full border border-hairline-strong bg-surface px-5 py-2.5 text-sm font-semibold text-ink shadow-sm transition-all hover:-translate-y-px hover:border-brand hover:text-brand"
          href={DONATE_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
          </svg>
          Поддержать проект
        </a>

        <div className="flex items-center gap-2">
          <a
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-surface/70 text-body backdrop-blur transition-colors hover:border-hairline-strong hover:text-ink"
            href={TELEGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Telegram-бот"
            title="Telegram-бот"
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M22 2 11 13" />
              <path d="M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
          </a>

          <ThemeToggle />

          <a
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-hairline bg-surface/70 text-body backdrop-blur transition-colors hover:border-hairline-strong hover:text-ink"
            href={GITHUB_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Открыть проект на GitHub"
            title="GitHub"
          >
            <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82a7.62 7.62 0 014 0c1.53-1.03 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
