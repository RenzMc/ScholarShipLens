import {
  NOT_SPECIFIED,
  type Analysis,
  type EvidenceItem,
  type PdfPage,
} from "@/lib/types";
import { truncateQuote } from "@/lib/utils";

/**
 * Defensive normaliser: turns whatever the model returned into a value that
 * matches our contract exactly. Nothing is invented — empty or unreadable
 * fields become "Not specified in the document" and are reported as missing.
 */
export function normalizeAnalysis(raw: unknown, pageCount: number): Analysis {
  const source = (raw ?? {}) as Record<string, unknown>;

  const missing = new Set<string>(
    asStringArray(source.missingInformation).map((value) => value.slice(0, 120)),
  );

  const scholarshipName = text(source.scholarshipName, "Scholarship name", missing);
  const provider = text(source.provider, "Provider", missing);
  const overview = text(source.overview, "Overview", missing);
  const deadline = text(source.deadline, "Deadline", missing);

  const list = (key: string, label: string): EvidenceItem[] => {
    const items = asEvidenceList(source[key], pageCount);
    if (items.length === 0) missing.add(label);
    return items;
  };

  const confidenceRaw = typeof source.confidence === "string" ? source.confidence.toLowerCase() : "";
  const confidence =
    confidenceRaw === "high" || confidenceRaw === "low" || confidenceRaw === "medium"
      ? confidenceRaw
      : "medium";

  return {
    scholarshipName,
    provider,
    overview,
    deadline,
    eligibility: list("eligibility", "Eligibility"),
    academicRequirements: list("academicRequirements", "Academic requirements"),
    requiredDocuments: list("requiredDocuments", "Required documents"),
    benefits: list("benefits", "Benefits"),
    applicationSteps: list("applicationSteps", "Application steps"),
    keyDates: list("keyDates", "Key dates"),
    importantNotes: list("importantNotes", "Important notes"),
    missingInformation: [...missing].slice(0, 20),
    confidence,
  };
}

function text(value: unknown, label: string, missing: Set<string>): string {
  if (typeof value === "string") {
    const trimmed = value.replace(/\s+/g, " ").trim();
    if (trimmed.length > 0 && trimmed.toLowerCase() !== "n/a") {
      return trimmed.slice(0, 2_000);
    }
  }
  missing.add(label);
  return NOT_SPECIFIED;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function asEvidenceList(value: unknown, pageCount: number): EvidenceItem[] {
  if (!Array.isArray(value)) return [];

  const items: EvidenceItem[] = [];
  const seen = new Set<string>();

  for (const entry of value) {
    let item: EvidenceItem | null = null;

    if (typeof entry === "string") {
      item = { text: entry.trim(), page: null, quote: null };
    } else if (entry && typeof entry === "object") {
      const record = entry as Record<string, unknown>;
      const rawText =
        typeof record.text === "string"
          ? record.text
          : typeof record.value === "string"
            ? record.value
            : typeof record.requirement === "string"
              ? record.requirement
              : typeof record.document === "string"
                ? record.document
                : typeof record.benefit === "string"
                  ? record.benefit
                  : typeof record.step === "string"
                    ? record.step
                    : "";

      const cleanText = rawText.replace(/\s+/g, " ").trim();
      if (cleanText.length === 0) continue;

      const pageNumber =
        typeof record.page === "number" && Number.isFinite(record.page)
          ? Math.trunc(record.page)
          : typeof record.page === "string"
            ? Number.parseInt(record.page, 10)
            : NaN;

      const page =
        Number.isInteger(pageNumber) && pageNumber >= 1 && pageNumber <= pageCount
          ? pageNumber
          : null;

      const quote =
        typeof record.quote === "string" && record.quote.trim().length > 0
          ? truncateQuote(record.quote, 400)
          : null;

      item = { text: cleanText.slice(0, 1_000), page, quote };
    }

    if (!item) continue;
    const dedupeKey = item.text.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);
    items.push(item);
    if (items.length >= 30) break;
  }

  return items;
}

/** Compact summary of the analysis, used as chat context. */
export function summarizeAnalysis(analysis: Analysis): string {
  const lines: string[] = [
    `Scholarship: ${analysis.scholarshipName}`,
    `Provider: ${analysis.provider}`,
    `Deadline: ${analysis.deadline}`,
  ];

  if (analysis.overview !== NOT_SPECIFIED) {
    lines.push(`Overview: ${analysis.overview.slice(0, 500)}`);
  }

  return lines.join("\n");
}

export function clampCitations(
  citations: unknown,
  allowedPages: Set<number>,
): { page: number; quote: string | null }[] {
  if (!Array.isArray(citations)) return [];
  const seen = new Set<number>();
  const result: { page: number; quote: string | null }[] = [];

  for (const entry of citations) {
    if (!entry || typeof entry !== "object") continue;
    const record = entry as Record<string, unknown>;
    const page = typeof record.page === "number" ? Math.trunc(record.page) : NaN;
    if (!Number.isInteger(page) || !allowedPages.has(page) || seen.has(page)) continue;
    seen.add(page);
    result.push({
      page,
      quote:
        typeof record.quote === "string" && record.quote.trim().length > 0
          ? truncateQuote(record.quote, 300)
          : null,
    });
    if (result.length >= 8) break;
  }

  return result.sort((a, b) => a.page - b.page);
}

export function clampPages(value: unknown, allowedPages: Set<number>): number[] {
  if (!Array.isArray(value)) return [];
  const pages = value
    .filter((entry): entry is number => typeof entry === "number")
    .map((entry) => Math.trunc(entry))
    .filter((entry) => allowedPages.has(entry));
  return [...new Set(pages)].sort((a, b) => a - b);
}

export function buildPageIndex(pages: PdfPage[]): Map<number, string> {
  return new Map(pages.map((page) => [page.page, page.text]));
}
