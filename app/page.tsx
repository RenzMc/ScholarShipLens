import Link from "next/link";
import {
  ArrowRight,
  BookOpenCheck,
  CalendarClock,
  CircleSlash,
  FileCheck2,
  FileSearch,
  Gauge,
  GraduationCap,
  Layers,
  Lock,
  MessageSquareQuote,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Upload,
} from "lucide-react";
import { HeroPreview } from "@/components/landing/hero-preview";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const EXTRACTED_FIELDS = [
  {
    icon: GraduationCap,
    title: "Scholarship & provider",
    body: "The official name and the body offering it, exactly as written.",
  },
  {
    icon: BookOpenCheck,
    title: "Eligibility",
    body: "Nationality, enrolment status, income bands, and every stated condition.",
  },
  {
    icon: FileCheck2,
    title: "Academic requirements",
    body: "GPA thresholds, grade averages, majors, and academic standing.",
  },
  {
    icon: Layers,
    title: "Required documents",
    body: "Each form, certificate, and letter you must prepare — as a checklist.",
  },
  {
    icon: CalendarClock,
    title: "Deadlines & key dates",
    body: "Closing dates with time zones, plus interviews and result announcements.",
  },
  {
    icon: Sparkles,
    title: "Benefits",
    body: "Tuition cover, stipends, allowances, and non-cash support.",
  },
  {
    icon: ScrollText,
    title: "Procedure & fine print",
    body: "The application steps in order, plus obligations and renewal conditions.",
  },
];

const STEPS = [
  {
    icon: Upload,
    title: "Upload the announcement",
    body: "Drop in the scholarship PDF you were sent or downloaded — guidelines, terms, or a full prospectus page. Up to 4 MB and 80 pages.",
  },
  {
    icon: FileSearch,
    title: "The document is read, page by page",
    body: "Text is extracted in memory, then structured by Gemini Flash into seven sections. Nothing is written to disk and the file is discarded after the response.",
  },
  {
    icon: MessageSquareQuote,
    title: "Check the evidence, then ask",
    body: "Every item carries a page number and a supporting excerpt. Ask follow-up questions and the answer is built only from your document.",
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />

      <main id="main" className="flex-1">
        {/* ---------------------------------------------------------------- Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="absolute inset-0 bg-lens-glow" />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-dot-grid opacity-50 mask-fade-b"
          />

          <div className="container relative grid items-center gap-14 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:pb-28 lg:pt-24">
            <div className="animate-fade-up min-w-0">
              <span className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-card/80 px-3 py-1 text-2xs font-semibold uppercase tracking-[0.12em] text-muted-foreground shadow-sm backdrop-blur">
                <span className="relative flex size-1.5">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
                  <span className="relative inline-flex size-1.5 rounded-full bg-accent" />
                </span>
                Evidence-first scholarship analysis
              </span>

              <h1 className="mt-6 font-display text-[2.6rem] leading-[1.04] tracking-tightest text-foreground sm:text-6xl lg:text-[4.1rem]">
                Understand scholarships.
                <br />
                <span className="italic text-primary">Discover</span> your
                opportunities.
              </h1>

              <p className="mt-6 max-w-xl text-[1.0625rem] leading-relaxed text-muted-foreground">
                Scholarship announcements hide the important parts in dense
                paragraphs and footnotes. Upload the PDF and Scholarship Lens
                returns a structured brief — eligibility, academic requirements,
                documents, deadlines, benefits — with every important claim
                linked to the page it came from.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                <Button asChild size="lg" className="group">
                  <Link href="/analyze">
                    Analyze a scholarship PDF
                    <ArrowRight
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link href="#how-it-works">See how it works</Link>
                </Button>
              </div>

              <p className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <Lock className="size-3.5" aria-hidden="true" />
                  No account required
                </span>
                <span aria-hidden="true" className="hidden text-border sm:inline">
                  |
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Your PDF is never stored
                </span>
                <span aria-hidden="true" className="hidden text-border sm:inline">
                  |
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Gauge className="size-3.5" aria-hidden="true" />
                  Results in about 10 seconds
                </span>
              </p>
            </div>

            <div className="animate-fade-up min-w-0 [animation-delay:120ms]">
              <HeroPreview />
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------- Trust strip */}
        <section
          aria-label="What Scholarship Lens reads"
          className="border-y border-border/70 bg-muted/30"
        >
          <div className="container flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Built for the documents students actually receive
            </p>
            <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-foreground/70">
              <li>Scholarship guidelines</li>
              <li aria-hidden="true" className="text-border">
                •
              </li>
              <li>University aid announcements</li>
              <li aria-hidden="true" className="text-border">
                •
              </li>
              <li>Foundation terms &amp; conditions</li>
            </ul>
          </div>
        </section>

        {/* -------------------------------------------------------- How it works */}
        <section id="how-it-works" className="scroll-mt-20 py-20 sm:py-24">
          <div className="container">
            <div className="max-w-2xl">
              <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-accent">
                How it works
              </p>
              <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-[2.6rem]">
                Three steps from a dense PDF to a clear plan.
              </h2>
              <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
                No setup, no account, no dashboard to learn. The whole product is
                one upload and one conversation.
              </p>
            </div>

            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((step, index) => (
                <li
                  key={step.title}
                  className="group relative rounded-2xl border border-border/80 bg-card p-6 shadow-soft transition-all duration-300 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-lifted"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                      <step.icon className="size-[1.15rem]" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs text-muted-foreground/70">
                      0{index + 1}
                    </span>
                  </div>
                  <h3 className="mt-5 text-[1.0625rem] font-semibold tracking-tight">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* ------------------------------------------------------ What you get */}
        <section className="border-y border-border/70 bg-muted/25 py-20 sm:py-24">
          <div className="container">
            <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
              <div className="max-w-2xl">
                <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-accent">
                  The brief
                </p>
                <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-[2.6rem]">
                  Seven sections, nothing invented.
                </h2>
                <p className="mt-4 text-[0.9375rem] leading-relaxed text-muted-foreground">
                  When a field is missing from the document, the brief says “Not
                  specified in the document” and lists it as a gap. You always
                  know what the announcement actually says.
                </p>
              </div>
              <Badge variant="accent" className="w-fit">
                <CircleSlash className="size-3" aria-hidden="true" />
                Zero fabrication policy
              </Badge>
            </div>

            <div className="mt-12 grid gap-px overflow-hidden rounded-2xl border border-border/80 bg-border/70 sm:grid-cols-2 lg:grid-cols-4">
              {EXTRACTED_FIELDS.map((field) => (
                <div
                  key={field.title}
                  className="group bg-card p-6 transition-colors duration-200 hover:bg-muted/40"
                >
                  <field.icon
                    className="size-[1.15rem] text-primary transition-transform duration-300 group-hover:scale-110"
                    aria-hidden="true"
                  />
                  <h3 className="mt-4 text-sm font-semibold tracking-tight">
                    {field.title}
                  </h3>
                  <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
                    {field.body}
                  </p>
                </div>
              ))}
              <div className="flex flex-col justify-between bg-secondary p-6 text-secondary-foreground">
                <Sparkles className="size-[1.15rem] text-accent" aria-hidden="true" />
                <div>
                  <h3 className="mt-4 text-sm font-semibold tracking-tight">
                    Plus grounded chat
                  </h3>
                  <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-secondary-foreground/70">
                    Ask anything about the document. Answers cite pages, or admit
                    the gap.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------------------------------------------------------- Features */}
        <section id="features" className="scroll-mt-20 py-20 sm:py-24">
          <div className="container">
            <div className="max-w-2xl">
              <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-accent">
                Why it is different
              </p>
              <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-[2.6rem]">
                Designed for trust, not for a demo.
              </h2>
            </div>

            <div className="mt-12 grid gap-5 lg:grid-cols-3">
              <article className="relative overflow-hidden rounded-2xl border border-border/80 bg-card p-6 shadow-soft lg:col-span-2">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-md">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-accent-soft text-accent">
                      <MessageSquareQuote className="size-[1.15rem]" aria-hidden="true" />
                    </span>
                    <h3 className="mt-5 text-lg font-semibold tracking-tight">
                      Every important line is traceable
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                      Each requirement, date, and benefit is returned with the PDF
                      page it came from and a verbatim excerpt. You can check the
                      claim against the source in seconds instead of re-reading
                      the whole announcement.
                    </p>
                  </div>
                  <div className="w-full max-w-[15rem] rounded-xl border border-border/70 bg-muted/40 p-3.5">
                    <p className="font-mono text-[0.625rem] uppercase tracking-[0.1em] text-muted-foreground">
                      Evidence
                    </p>
                    <p className="mt-2 text-[0.75rem] leading-relaxed text-foreground/80">
                      “Applicants must maintain a minimum GPA of 3.50 throughout
                      the award period.”
                    </p>
                    <p className="mt-2.5 inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-1.5 py-0.5 font-mono text-[0.625rem] text-muted-foreground">
                      <FileSearch className="size-2.5" aria-hidden="true" />
                      page 2 · §3.1
                    </p>
                  </div>
                </div>
              </article>

              <article className="rounded-2xl border border-border/80 bg-card p-6 shadow-soft">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <CircleSlash className="size-[1.15rem]" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">
                  It admits what it does not know
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Missing deadlines, unclear amounts, or unstated conditions are
                  reported as gaps — never filled with a confident guess. A
                  confidence level is attached to every analysis.
                </p>
              </article>

              <article className="rounded-2xl border border-border/80 bg-card p-6 shadow-soft">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <FileCheck2 className="size-[1.15rem]" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">
                  Real PDFs, real failures
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Password-protected, corrupted, scanned, oversized, or non-PDF
                  files each get a specific explanation and a next step — not a
                  generic error toast.
                </p>
              </article>

              <article className="rounded-2xl border border-border/80 bg-card p-6 shadow-soft">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Lock className="size-[1.15rem]" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">
                  Nothing is kept
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  The PDF is processed in memory inside a serverless function. No
                  database, no file storage, no document logging. Close the tab
                  and it is gone.
                </p>
              </article>

              <article className="rounded-2xl border border-border/80 bg-card p-6 shadow-soft">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary-soft text-primary">
                  <Gauge className="size-[1.15rem]" aria-hidden="true" />
                </span>
                <h3 className="mt-5 text-lg font-semibold tracking-tight">
                  Serverless by design
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  Two route handlers on Vercel, no long-running backend. Uploads
                  are capped at 4 MB so every request stays inside the platform
                  limit and fails fast when it would not.
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* ----------------------------------------------------------- Privacy */}
        <section id="privacy" className="scroll-mt-20 pb-20 sm:pb-24">
          <div className="container">
            <div className="overflow-hidden rounded-3xl bg-secondary text-secondary-foreground">
              <div className="grid gap-10 p-8 sm:p-12 lg:grid-cols-[1fr_0.85fr] lg:gap-16">
                <div>
                  <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-accent">
                    Privacy
                  </p>
                  <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-[2.4rem]">
                    Your document is not our data.
                  </h2>
                  <p className="mt-4 max-w-lg text-[0.9375rem] leading-relaxed text-secondary-foreground/70">
                    Scholarship PDFs contain names, grades, and financial details.
                    Scholarship Lens is built so that information never becomes
                    something we hold.
                  </p>
                  <Button
                    asChild
                    variant="outline"
                    className="mt-7 border-secondary-foreground/25 bg-transparent text-secondary-foreground hover:border-secondary-foreground/40 hover:bg-secondary-foreground/10 hover:text-secondary-foreground"
                  >
                    <Link href="/analyze">
                      Try it with your own PDF
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>

                <ul className="space-y-5">
                  {[
                    {
                      title: "Processed in memory",
                      body: "Text extraction happens inside the request. The buffer is released when the response is sent.",
                    },
                    {
                      title: "No database, no bucket",
                      body: "There is no storage layer to leak. Nothing is written to disk or to a third-party file host.",
                    },
                    {
                      title: "No document logging",
                      body: "Logs record error codes and timings only — never your file contents or extracted text.",
                    },
                    {
                      title: "Text stays in your tab",
                      body: "The extracted text is returned to your browser so chat can work. It is held in session storage and cleared when you close the tab.",
                    },
                  ].map((item) => (
                    <li key={item.title} className="flex gap-3">
                      <ShieldCheck
                        className="mt-0.5 size-4 shrink-0 text-accent"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-sm font-semibold">{item.title}</p>
                        <p className="mt-1 text-[0.8125rem] leading-relaxed text-secondary-foreground/65">
                          {item.body}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------- Limitations */}
        <section id="limitations" className="scroll-mt-20 border-t border-border/70 py-16">
          <div className="container grid gap-8 md:grid-cols-[0.9fr_1.1fr] md:gap-16">
            <div>
              <p className="text-2xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                Known limits
              </p>
              <h2 className="mt-3 font-display text-2xl leading-tight tracking-tight sm:text-3xl">
                Honest about what it cannot do.
              </h2>
            </div>
            <ul className="grid gap-4 text-sm leading-relaxed text-muted-foreground sm:grid-cols-2">
              <li>
                <strong className="font-semibold text-foreground">Scanned PDFs.</strong>{" "}
                Image-only documents have no text layer, so they are rejected with
                an explanation rather than guessed at.
              </li>
              <li>
                <strong className="font-semibold text-foreground">Size limits.</strong>{" "}
                4 MB per upload and 80 pages, chosen to stay within serverless
                request limits.
              </li>
              <li>
                <strong className="font-semibold text-foreground">AI can be wrong.</strong>{" "}
                Extraction is automated. Verify anything critical against the cited
                page before you apply.
              </li>
              <li>
                <strong className="font-semibold text-foreground">No applications.</strong>{" "}
                Scholarship Lens explains documents. It does not submit forms or
                track your applications.
              </li>
            </ul>
          </div>
        </section>

        {/* --------------------------------------------------------- Final CTA */}
        <section className="pb-24">
          <div className="container">
            <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-card px-6 py-14 text-center shadow-soft sm:px-12">
              <div aria-hidden="true" className="absolute inset-0 bg-lens-glow opacity-70" />
              <div className="relative mx-auto max-w-2xl">
                <h2 className="font-display text-3xl leading-tight tracking-tight sm:text-[2.6rem]">
                  Stop re-reading the fine print.
                </h2>
                <p className="mx-auto mt-4 max-w-xl text-[0.9375rem] leading-relaxed text-muted-foreground">
                  Upload one scholarship PDF and get a brief you can act on — with
                  the evidence attached.
                </p>
                <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
                  <Button asChild size="lg" className="group w-full sm:w-auto">
                    <Link href="/analyze">
                      Analyze a PDF now
                      <ArrowRight
                        className="transition-transform duration-200 group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </Link>
                  </Button>
                  <Button asChild size="lg" variant="ghost" className="w-full sm:w-auto">
                    <Link href="#features">Read the features</Link>
                  </Button>
                </div>
                <p className="mt-4 text-xs text-muted-foreground">
                  Free to use · No sign-up · Nothing stored
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
