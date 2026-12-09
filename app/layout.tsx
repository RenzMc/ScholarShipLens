import type { Metadata, Viewport } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import { ThemeProvider } from "@/components/theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-sans",
  weight: ["400", "500", "600", "700"],
});

const display = Instrument_Serif({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-display",
  weight: "400",
  style: ["normal", "italic"],
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://scholarship-lens.vercel.app"),
  title: {
    default: "Scholarship Lens — Understand scholarships. Discover your opportunities.",
    template: "%s · Scholarship Lens",
  },
  description:
    "Upload a scholarship PDF and get a clear, structured brief: eligibility, academic requirements, documents, deadlines and benefits — each traced to the page it came from. Ask follow-up questions and get answers grounded in your document.",
  keywords: [
    "scholarship",
    "scholarship requirements",
    "PDF analysis",
    "AI document analysis",
    "student financial aid",
    "Gemini",
  ],
  authors: [{ name: "Scholarship Lens" }],
  openGraph: {
    title: "Scholarship Lens",
    description:
      "Turn any scholarship PDF into a verifiable brief — eligibility, documents, deadlines and benefits, with page-level evidence.",
    type: "website",
    siteName: "Scholarship Lens",
  },
  twitter: {
    card: "summary_large_image",
    title: "Scholarship Lens",
    description:
      "Understand scholarships. Discover your opportunities. Evidence-first AI analysis of scholarship PDFs.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBFAF7" },
    { media: "(prefers-color-scheme: dark)", color: "#0A101B" },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${sans.variable} ${display.variable} ${mono.variable} font-sans`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider delayDuration={200}>
            <a
              href="#main"
              className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-primary-foreground"
            >
              Skip to content
            </a>
            {children}
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
