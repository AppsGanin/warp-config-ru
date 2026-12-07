/**
 * Q&A on native <details> — no JS needed, so the text is present in the HTML
 * and gets indexed. The same list feeds the FAQPage structured data.
 */
export interface FaqEntry {
  q: string;
  a: string;
}

export function FaqList({ items, className = "" }: { items: readonly FaqEntry[]; className?: string }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      {items.map((item) => (
        <details
          key={item.q}
          className="group rounded-xl border border-hairline bg-surface px-4 py-3 transition-colors open:border-hairline-strong"
        >
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
            {item.q}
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
          <p className="m-0 mt-2 text-[14px] leading-relaxed text-body">{item.a}</p>
        </details>
      ))}
    </div>
  );
}
