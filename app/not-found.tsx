import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main-content" className="container flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl border border-border bg-card text-muted-foreground shadow-soft">
          <FileQuestion aria-hidden="true" className="size-6" />
        </span>
        <p className="mt-5 text-2xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Error 404
        </p>
        <h1 className="mt-2 font-display text-4xl tracking-tight">This page is not in the document.</h1>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
          The link you followed does not exist. Head back to the home page, or start a fresh
          analysis with a scholarship PDF.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row">
          <Button asChild variant="outline">
            <Link href="/">
              <ArrowLeft aria-hidden="true" />
              Back home
            </Link>
          </Button>
          <Button asChild>
            <Link href="/analyze">Analyze a PDF</Link>
          </Button>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
