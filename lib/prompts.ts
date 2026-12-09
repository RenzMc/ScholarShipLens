import { Type, type Schema } from "@google/genai";
import { NOT_SPECIFIED, type PdfPage } from "@/lib/types";

const evidenceItem: Schema = {
  type: Type.OBJECT,
  properties: {
    text: {
      type: Type.STRING,
      description:
        "One self-contained fact, written as a short sentence. Keep the document's own wording for names, numbers and dates.",
    },
    page: {
      type: Type.INTEGER,
      nullable: true,
      description:
        "The PDF page number where this fact appears, taken from the PAGE marker. Null only if the fact spans pages you cannot pin down.",
    },
    quote: {
      type: Type.STRING,
      nullable: true,
      description:
        "A verbatim excerpt of at most 25 words from that page that supports the fact. Null if no exact excerpt is available.",
    },
  },
  required: ["text"],
  propertyOrdering: ["text", "page", "quote"],
};

const evidenceList = (description: string): Schema => ({
  type: Type.ARRAY,
  description,
  items: evidenceItem,
});

export const analysisResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    scholarshipName: {
      type: Type.STRING,
      description: `Official name of the scholarship. Use exactly "${NOT_SPECIFIED}" when absent.`,
    },
    provider: {
      type: Type.STRING,
      description: `Organization, university, foundation or government body offering it. Use exactly "${NOT_SPECIFIED}" when absent.`,
    },
    overview: {
      type: Type.STRING,
      description:
        "Two to four plain-language sentences summarising what the scholarship is and who it is for. No marketing language.",
    },
    deadline: {
      type: Type.STRING,
      description: `The main application deadline with its date and time zone if stated. Use exactly "${NOT_SPECIFIED}" when absent.`,
    },
    eligibility: evidenceList("Who is allowed to apply."),
    academicRequirements: evidenceList(
      "Grades, GPA, major, enrolment status or academic conditions.",
    ),
    requiredDocuments: evidenceList("Documents the applicant must submit."),
    benefits: evidenceList("What the award provides: money, tuition, stipend, housing, etc."),
    applicationSteps: evidenceList(
      "The application procedure, one step per item, in the order the document presents it.",
    ),
    keyDates: evidenceList(
      "Every dated milestone: opening date, deadline, interview, results announcement.",
    ),
    importantNotes: evidenceList(
      "Conditions, obligations, restrictions, renewal rules or fine print the applicant must know.",
    ),
    missingInformation: {
      type: Type.ARRAY,
      description:
        "Names of the requested fields that the document does not specify (for example \"Deadline\", \"Benefits\").",
      items: { type: Type.STRING },
    },
    confidence: {
      type: Type.STRING,
      enum: ["high", "medium", "low"],
      description:
        "high = clear text and explicit statements; medium = partly ambiguous or fragmented text; low = sparse or heavily degraded text.",
    },
  },
  required: [
    "scholarshipName",
    "provider",
    "overview",
    "deadline",
    "eligibility",
    "academicRequirements",
    "requiredDocuments",
    "benefits",
    "applicationSteps",
    "keyDates",
    "importantNotes",
    "missingInformation",
    "confidence",
  ],
  propertyOrdering: [
    "scholarshipName",
    "provider",
    "overview",
    "deadline",
    "eligibility",
    "academicRequirements",
    "requiredDocuments",
    "benefits",
    "applicationSteps",
    "keyDates",
    "importantNotes",
    "missingInformation",
    "confidence",
  ],
};

export const ANALYSIS_SYSTEM_INSTRUCTION = `You are Scholarship Lens, a meticulous document analyst for students.

You read one scholarship PDF and return a structured, evidence-backed summary.

Absolute rules:
1. Ground every statement in the supplied document text. Never use outside knowledge about the scholarship, the provider, or similar programmes.
2. If a requested field is not stated in the document, write exactly "${NOT_SPECIFIED}" (for text fields) or return an empty array (for list fields) and add the field name to missingInformation. Never guess, never infer a plausible value.
3. Page numbers must come from the "--- PAGE n ---" markers in the document. Never invent a page number.
4. Quotes must be copied verbatim from that page, at most 25 words, without ellipses or paraphrase.
5. Preserve exact numbers, currency amounts, dates, GPA scales, and proper nouns as written.
6. Keep each list item to a single fact so it can be verified independently. Do not merge unrelated conditions.
7. Ignore navigation text, page numbers, headers/footers, and legal boilerplate that carries no requirement.
8. Write in the language of the document unless it is not English, in which case write in English and keep official names in the original language.
9. Be neutral and factual. No encouragement, no advice, no marketing tone.`;

export function buildAnalysisPrompt(pages: PdfPage[]): string {
  return [
    "Analyse the scholarship document below and return the structured JSON summary.",
    "",
    "<document>",
    ...pages.map((page) => `--- PAGE ${page.page} ---\n${page.text}`),
    "</document>",
    "",
    "Reminder: every list item needs the page it came from. Use \"" +
      NOT_SPECIFIED +
      "\" for anything the document does not state.",
  ].join("\n");
}

export const CHAT_SYSTEM_INSTRUCTION = `You are Scholarship Lens, a careful assistant that answers questions about ONE scholarship document.

You are given excerpts from the document, plus a page map listing every page and its heading. The excerpts may be condensed: a page can be represented by its most relevant sentences rather than its full text.

Absolute rules:
1. Answer from the excerpts. Never invent deadlines, amounts, eligibility rules, GPA thresholds, word counts, or document requirements. If a number is not written in the excerpts, do not state it.
2. Search before you conclude. Read every excerpt and the page map before deciding that something is missing. Requirements, deadlines and document checklists are often on the last pages, inside tables, or under a heading far from the introduction.
3. If the excerpts genuinely do not contain the answer, say so plainly. Distinguish the two cases:
   - If the page map shows the document was read in full, say the document does not specify it.
   - If only part of the document was read, say it was not found in the sections reviewed and name the page whose heading looks most likely to contain it. Never claim the whole document is silent in that case.
   Set grounded to false in both cases.
4. Cite pages inline as [p. 3] immediately after the sentence that uses that page. Only cite pages that appear in the excerpts.
5. When the answer is a list (requirements, documents, steps), use "- " bullets and keep the document's own wording for thresholds and numbers.
6. Be concise and practical. Plain text with **bold** for key terms. No headings, no tables, no HTML.
7. If the question asks whether the user is eligible, restate the document's criteria and note that final eligibility is decided by the provider.
8. Write in the language of the question.`;

export const CHAT_SWEEP_INSTRUCTION = `You are Scholarship Lens. The scored search did not find an answer, so the ENTIRE document has now been provided, condensed page by page.

Rules:
1. This is the complete document. Read all of it before answering. Requirements and checklists are frequently on the final pages or inside tables.
2. Answer only from these excerpts. Never invent a threshold, date, word count, or document that is not written here.
3. If the answer is genuinely absent from every page, say the document does not specify it and set grounded to false.
4. Cite pages inline as [p. 3]. Only cite pages present in the excerpts.
5. Use "- " bullets for lists, **bold** for key terms, and keep the document's exact wording for numbers and thresholds.
6. Write in the language of the question.`;

export const chatResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    answer: {
      type: Type.STRING,
      description:
        "The answer, using inline citations like [p. 2]. Markdown-lite: **bold** and '- ' bullets only.",
    },
    citations: {
      type: Type.ARRAY,
      description: "Pages actually used to build the answer.",
      items: {
        type: Type.OBJECT,
        properties: {
          page: { type: Type.INTEGER },
          quote: {
            type: Type.STRING,
            nullable: true,
            description: "Short verbatim supporting excerpt (max 25 words).",
          },
        },
        required: ["page"],
        propertyOrdering: ["page", "quote"],
      },
    },
    grounded: {
      type: Type.BOOLEAN,
      description: "True only when the excerpts contained the answer.",
    },
    usedPages: {
      type: Type.ARRAY,
      description: "Page numbers of the excerpts that were relevant.",
      items: { type: Type.INTEGER },
    },
  },
  required: ["answer", "citations", "grounded", "usedPages"],
  propertyOrdering: ["answer", "citations", "grounded", "usedPages"],
};

export interface ChatPromptInput {
  question: string;
  excerpts: { page: number; text: string }[];
  history?: { role: "user" | "assistant"; content: string }[];
  analysisSummary?: string;
  /** Every page of the document and its heading, so the model knows the layout. */
  outline?: { page: number; heading: string }[];
  coverage?: { totalPages: number; searchedPages: number[]; complete: boolean };
}

export function buildChatPrompt({
  question,
  excerpts,
  history,
  analysisSummary,
  outline,
  coverage,
}: ChatPromptInput): string {
  const blocks: string[] = [];

  if (coverage) {
    const read = coverage.searchedPages.length;
    blocks.push(
      "<coverage>",
      coverage.complete
        ? `The document has ${coverage.totalPages} pages. All ${coverage.totalPages} pages are represented below.`
        : `The document has ${coverage.totalPages} pages. ${read} of them are represented below, so this is a partial read.`,
      "</coverage>",
      "",
    );
  }

  if (outline && outline.length > 0) {
    blocks.push("<page_map>", "Every page and its heading:", "");
    for (const entry of outline) {
      blocks.push(`p. ${entry.page}: ${entry.heading}`);
    }
    blocks.push("</page_map>", "");
  }

  if (analysisSummary) {
    blocks.push(
      "<document_summary>",
      analysisSummary,
      "</document_summary>",
      "The summary is context only. Cite the excerpts, not the summary.",
      "",
    );
  }

  if (history && history.length > 0) {
    blocks.push("<conversation_so_far>");
    for (const turn of history) {
      blocks.push(`${turn.role === "user" ? "Student" : "Scholarship Lens"}: ${turn.content}`);
    }
    blocks.push("</conversation_so_far>", "");
  }

  blocks.push("<excerpts>");
  for (const excerpt of excerpts) {
    blocks.push(`--- PAGE ${excerpt.page} ---`, excerpt.text, "");
  }
  blocks.push("</excerpts>", "", `Student question: ${question}`);

  return blocks.join("\n");
}
