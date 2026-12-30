/** Privacy notice and terms: a title block, a contents list and the numbered parts. */
export function LegalPage({
  title,
  draft,
  parts,
}: {
  title: string;
  draft: string;
  parts: string[][];
}) {
  const id = (heading: string) => heading.toLowerCase().replace(/[^a-z]+/g, '-');
  return (
    <main id="main" className="mx-auto grid max-w-[84rem] gap-4 px-2 py-2 sm:px-4">
      <div className="relative overflow-hidden bg-bg px-5 py-16 text-center">
        <div className="dots absolute inset-0" aria-hidden />
        <h1 className="headline enter relative text-4xl font-medium sm:text-6xl">{title}</h1>
      </div>
      <div className="grid items-start gap-4 lg:grid-cols-[18rem_1fr]">
        <nav aria-label="On this page" className="bg-bg p-5 lg:sticky lg:top-24">
          <ul>
            {parts.map(([heading]) => (
              <li key={heading}>
                <a
                  href={`#${id(heading!)}`}
                  className="flex min-h-11 items-center border-b border-line text-sm hover:text-brand"
                >
                  {heading}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <article className="grid gap-8 bg-bg p-6 sm:p-12">
          <p className="border border-warn/25 bg-warn-soft p-4 text-warn rounded-control">
            {draft}
          </p>
          {parts.map(([heading, text]) => (
            <section key={heading} id={id(heading!)} data-reveal className="max-w-2xl">
              <h2 className="text-2xl font-medium">{heading}</h2>
              <p className="mt-3 leading-relaxed text-muted">{text}</p>
            </section>
          ))}
        </article>
      </div>
    </main>
  );
}
