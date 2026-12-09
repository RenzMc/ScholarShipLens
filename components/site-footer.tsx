import Link from "next/link";
import { Wordmark } from "@/components/logo";

const FOOTER_LINKS = [
  {
    title: "Product",
    links: [
      { href: "/analyze", label: "Analyze a PDF" },
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#features", label: "Features" },
    ],
  },
  {
    title: "Trust",
    links: [
      { href: "/#privacy", label: "Privacy" },
      { href: "/#limitations", label: "Known limits" },
      { href: "/api/health", label: "API health" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-border/70 bg-muted/30">
      <div className="container grid gap-10 py-12 md:grid-cols-[1.6fr_1fr_1fr] md:gap-8">
        <div className="max-w-sm">
          <Wordmark />
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Scholarship Lens reads a scholarship announcement and turns it into a
            structured brief you can verify — every important line is traced back
            to the page it came from.
          </p>
        </div>

        {FOOTER_LINKS.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <h2 className="text-2xs font-semibold uppercase tracking-[0.14em] text-foreground">
              {group.title}
            </h2>
            <ul className="mt-3 space-y-2.5">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-border/70">
        <div className="container flex flex-col gap-3 py-5 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Scholarship Lens. Built for students.</p>
          <p>
            AI output can be wrong. Always confirm details with the official
            scholarship provider.
          </p>
        </div>
      </div>
    </footer>
  );
}
