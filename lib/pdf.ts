import { extractText, getDocumentProxy } from "unpdf";
import { ApiError } from "@/lib/errors";
import {
  MAX_CHARS,
  MAX_PAGE_CHARS,
  MAX_PAGES,
  type PdfPage,
} from "@/lib/types";

export interface ExtractedDocument {
  pages: PdfPage[];
  pageCount: number;
  charCount: number;
  truncated: boolean;
}

/**
 * Extracts per-page text from a PDF entirely in memory.
 *
 * Runs in the Node.js runtime on Vercel: nothing is written to disk and the
 * buffer is released as soon as the response is returned.
 */
export async function extractPdfDocument(
  buffer: ArrayBuffer,
): Promise<ExtractedDocument> {
  let pageCount = 0;
  let rawPages: string[] = [];

  try {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    pageCount = pdf.numPages;

    if (pageCount === 0) {
      throw new ApiError(
        "PDF_CORRUPTED",
        "This PDF has no pages.",
        "The file may be empty or damaged. Try exporting it again from the original source.",
      );
    }

    if (pageCount > MAX_PAGES) {
      throw new ApiError(
        "PDF_TOO_MANY_PAGES",
        `This PDF has ${pageCount} pages. Scholarship Lens supports up to ${MAX_PAGES} pages per document.`,
        "Upload the scholarship guidelines or announcement section only, or split the PDF into smaller files.",
      );
    }

    const result = await extractText(pdf, { mergePages: false });
    rawPages = Array.isArray(result.text) ? result.text : [String(result.text)];
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw classifyPdfError(error);
  }

  const pages: PdfPage[] = [];
  let charCount = 0;
  let truncated = false;

  for (let index = 0; index < rawPages.length; index += 1) {
    const cleaned = cleanPageText(rawPages[index] ?? "");
    if (!cleaned) continue;

    if (charCount >= MAX_CHARS) {
      truncated = true;
      break;
    }

    let text = cleaned;
    if (text.length > MAX_PAGE_CHARS) {
      text = `${text.slice(0, MAX_PAGE_CHARS)}…`;
      truncated = true;
    }

    const remaining = MAX_CHARS - charCount;
    if (text.length > remaining) {
      text = `${text.slice(0, remaining)}…`;
      truncated = true;
    }

    charCount += text.length;
    pages.push({ page: index + 1, text });
  }

  if (pages.length === 0 || charCount < 120) {
    throw new ApiError(
      "PDF_NO_TEXT",
      "No readable text was found in this PDF.",
      "It is most likely a scanned image. Scholarship Lens reads digital text only — try a text-based PDF, or run OCR on the file first.",
    );
  }

  return { pages, pageCount, charCount, truncated };
}

/**
 * Normalises pdf.js output: joins hyphenated line breaks, collapses runs of
 * whitespace, and drops control characters while preserving paragraph breaks.
 */
function cleanPageText(input: string): string {
  return input
    .replace(/\u0000/g, "")
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t\u00a0]+/g, " ")
    .replace(/(\w)-\n(\w)/g, "$1$2")
    .replace(/\n{3,}/g, "\n\n")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .trim();
}

function classifyPdfError(error: unknown): ApiError {
  const name = error instanceof Error ? error.name : "";
  const message = error instanceof Error ? error.message : String(error);

  if (name === "PasswordException" || /password/i.test(message)) {
    return new ApiError(
      "PDF_ENCRYPTED",
      "This PDF is password-protected, so its text cannot be read.",
      "Open the file in a PDF viewer, remove the password (Print → Save as PDF works), then upload it again.",
    );
  }

  if (
    name === "InvalidPDFException" ||
    /invalid pdf|missing pdf|format error|no pdf header/i.test(message)
  ) {
    return new ApiError(
      "PDF_CORRUPTED",
      "This file could not be read as a valid PDF.",
      "It may be corrupted or only partially downloaded. Re-download the original file and try again.",
    );
  }

  return new ApiError(
    "PDF_CORRUPTED",
    "We could not extract text from this PDF.",
    "Try re-saving the document as a text-based PDF and uploading it again.",
  );
}
