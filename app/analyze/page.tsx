import type { Metadata } from "next";
import { AnalyzeWorkspace } from "@/components/analyze/analyze-workspace";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";

export const metadata: Metadata = {
  title: "Analyze a scholarship PDF",
  description:
    "Upload a scholarship PDF and get a structured brief with page-level evidence, plus a grounded assistant that answers only from your document.",
  alternates: { canonical: "/analyze" },
};

export default function AnalyzePage() {
  return (
    <>
      <SiteHeader />
      <AnalyzeWorkspace />
      <SiteFooter />
    </>
  );
}
