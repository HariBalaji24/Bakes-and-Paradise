import type { Metadata } from "next";
import { PageBand } from "@/components/piping";
import credits from "../../../../public/images/menu/credits.json";

export const metadata: Metadata = { title: "Photo credits", robots: { index: false } };

type Credit = { title: string; author: string; license?: string; licenseUrl?: string; source: string };

const label = (slug: string) =>
  slug.replace(/^cat-/, "").replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

// Example photos from Wikimedia Commons. Remove this page once they're replaced with your own.
export default function CreditsPage() {
  const rows = Object.entries(credits as Record<string, Credit>).sort(([a], [b]) => a.localeCompare(b));
  return (
    <>
    <PageBand title="Photo credits" intro="Some menu photos are examples from Wikimedia Commons and Unsplash, used under the licences below." />
    <section className="mx-auto max-w-3xl px-5 pt-10 pb-24 sm:px-8">
      <ul className="mt-10 divide-y divide-border text-sm">
        {rows.map(([slug, c]) => (
          <li key={slug} className="py-3">
            <span className="font-medium">{label(slug)}</span>
            {": "}
            <a href={c.source} className="underline" rel="noopener noreferrer" target="_blank">{c.title}</a>
            {" by "}
            {c.author}
            {c.license && (
              <>
                {", "}
                {c.licenseUrl ? (
                  <a href={c.licenseUrl} className="underline" rel="noopener noreferrer license" target="_blank">{c.license}</a>
                ) : (
                  c.license
                )}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
    </>
  );
}
