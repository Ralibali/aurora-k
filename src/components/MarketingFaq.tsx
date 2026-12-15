type Faq = { q: string; a: string };

/** Keep every answer readable in the prerendered page, including without JS. */
export function MarketingFaq({ items }: { items: Faq[] }) {
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };

  return (
    <div className="space-y-3">
      {items.map(({ q, a }) => (
        <details key={q} className="rounded-xl border border-border bg-background px-5">
          <summary className="cursor-pointer py-4 text-left font-medium text-foreground">{q}</summary>
          <p className="pb-4 leading-relaxed text-muted-foreground">{a}</p>
        </details>
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replaceAll('<', '\\u003c') }} />
    </div>
  );
}
