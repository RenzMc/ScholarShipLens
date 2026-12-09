"use client";

import * as React from "react";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    // Keep logs free of document content: only the error name and digest.
    console.error("Unhandled UI error", error.name, error.digest ?? "no-digest");
  }, [error]);

  return (
    <main
      id="main-content"
      className="container flex min-h-[70vh] flex-col items-center justify-center py-20 text-center"
    >
      <span className="flex size-14 items-center justify-center rounded-2xl border border-destructive/25 bg-destructive-soft text-destructive">
        <AlertTriangle aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-5 font-display text-3xl tracking-tight sm:text-4xl">
        Something interrupted the page.
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
        Your document was not stored, so nothing sensitive is left behind. Reload the workspace and
        upload the PDF again if you still need the analysis.
      </p>
      <Button className="mt-6" onClick={reset}>
        <RotateCcw aria-hidden="true" />
        Try again
      </Button>
    </main>
  );
}
