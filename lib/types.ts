import { z } from "zod";

/** Hard limits, chosen to stay inside Vercel's 4.5 MB request body limit. */
export const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_PAGES = 80;
export const MAX_CHARS = 180_000;
export const MAX_PAGE_CHARS = 9_000;
export const MAX_QUESTION_CHARS = 800;
export const MAX_HISTORY_TURNS = 6;

export const NOT_SPECIFIED = "Not specified in the document";

export const pageSchema = z.object({
  page: z.number().int().min(1).max(5_000),
  text: z.string().max(MAX_PAGE_CHARS * 2),
});

export const evidenceItemSchema = z.object({
  text: z.string().min(1).max(1_200),
  page: z.number().int().min(1).nullable().optional(),
  quote: z.string().max(600).nullable().optional(),
});

export const analysisSchema = z.object({
  scholarshipName: z.string().min(1).max(300),
  provider: z.string().min(1).max(300),
  overview: z.string().min(1).max(2_000),
  deadline: z.string().min(1).max(400),
  eligibility: z.array(evidenceItemSchema).max(30),
  academicRequirements: z.array(evidenceItemSchema).max(30),
  requiredDocuments: z.array(evidenceItemSchema).max(30),
  benefits: z.array(evidenceItemSchema).max(30),
  applicationSteps: z.array(evidenceItemSchema).max(30),
  importantNotes: z.array(evidenceItemSchema).max(30),
  keyDates: z.array(evidenceItemSchema).max(20),
  missingInformation: z.array(z.string().max(300)).max(20),
  confidence: z.enum(["high", "medium", "low"]),
});

export const analyzeResponseSchema = z.object({
  document: z.object({
    fileName: z.string(),
    fileSize: z.number().int(),
    pageCount: z.number().int(),
    analyzedPages: z.number().int(),
    charCount: z.number().int(),
    truncated: z.boolean(),
    pages: z.array(pageSchema),
  }),
  analysis: analysisSchema,
  meta: z.object({
    model: z.string(),
    durationMs: z.number().int(),
  }),
});

export const chatRequestSchema = z.object({
  question: z.string().trim().min(2).max(MAX_QUESTION_CHARS),
  pages: z.array(pageSchema).min(1).max(MAX_PAGES),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(4_000),
      }),
    )
    .max(MAX_HISTORY_TURNS * 2)
    .optional(),
  analysisSummary: z.string().max(2_000).optional(),
});

export const chatResponseSchema = z.object({
  answer: z.string().min(1),
  citations: z
    .array(
      z.object({
        page: z.number().int().min(1),
        quote: z.string().max(600).nullable().optional(),
      }),
    )
    .max(12),
  grounded: z.boolean(),
  usedPages: z.array(z.number().int()).max(20),
  /** True when the answer is "not in the document" but only part of it was read. */
  retrievalLimited: z.boolean().optional(),
  coverage: z
    .object({
      totalPages: z.number().int(),
      searchedPages: z.array(z.number().int()),
      complete: z.boolean(),
      mode: z.enum(["hybrid", "sweep"]),
    })
    .optional(),
  model: z.string(),
});

export type EvidenceItem = z.infer<typeof evidenceItemSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
export type PdfPage = z.infer<typeof pageSchema>;
export type AnalyzeResponse = z.infer<typeof analyzeResponseSchema>;
export type ChatRequest = z.infer<typeof chatRequestSchema>;
export type ChatResponse = z.infer<typeof chatResponseSchema>;

export type ApiErrorCode =
  | "INVALID_REQUEST"
  | "NO_FILE"
  | "FILE_TOO_LARGE"
  | "UNSUPPORTED_TYPE"
  | "PDF_ENCRYPTED"
  | "PDF_CORRUPTED"
  | "PDF_NO_TEXT"
  | "PDF_TOO_MANY_PAGES"
  | "MISSING_API_KEY"
  | "MODEL_UNAVAILABLE"
  | "RATE_LIMITED"
  | "UPSTREAM_ERROR"
  | "TIMEOUT"
  | "INTERNAL_ERROR";

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    hint?: string;
  };
}

/** Sections rendered on the analysis dashboard, in display order. */
export const ANALYSIS_SECTIONS = [
  {
    key: "eligibility",
    title: "Eligibility",
    description: "Who can apply for this scholarship.",
  },
  {
    key: "academicRequirements",
    title: "Academic requirements",
    description: "Grades, majors, and academic standing expected.",
  },
  {
    key: "requiredDocuments",
    title: "Required documents",
    description: "Everything you need to prepare and submit.",
  },
  {
    key: "benefits",
    title: "Benefits",
    description: "What the scholarship provides if you are awarded.",
  },
  {
    key: "applicationSteps",
    title: "Application steps",
    description: "The procedure, in the order the document gives it.",
  },
  {
    key: "keyDates",
    title: "Key dates",
    description: "Deadlines and milestones mentioned in the document.",
  },
  {
    key: "importantNotes",
    title: "Important notes",
    description: "Conditions, obligations, and fine print.",
  },
] as const;

export type AnalysisSectionKey = (typeof ANALYSIS_SECTIONS)[number]["key"];
