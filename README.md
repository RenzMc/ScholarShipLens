# Scholarship Lens

**Understand scholarships. Discover your opportunities.**

Scholarship Lens is an AI-powered scholarship PDF analyzer. Upload the dense announcement PDF you were emailed, and it returns a structured, page-referenced brief — eligibility, academic requirements, required documents, deadlines, benefits, application steps, and important notes — with every claim linked back to the page it came from. You can then ask follow-up questions and get answers grounded in the document, with inline page citations.

Built for the **FRONTIER//26 SHIP Buildathon**.

---

## Table of contents

- [Why this exists](#why-this-exists)
- [Features](#features)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Getting started](#getting-started)
- [Environment variables](#environment-variables)
- [API reference](#api-reference)
- [Deploying to Vercel](#deploying-to-vercel)
- [Design system](#design-system)
- [Privacy and data handling](#privacy-and-data-handling)
- [Limits](#limits)
- [Known limitations](#known-limitations)

---

## Why this exists

Scholarship announcements are written for legal defensibility, not for students. The critical facts — a minimum GPA buried in a footnote, a document checklist split across two pages, a deadline expressed in a timezone you have to convert yourself — are scattered through dense paragraphs. Students miss them, and missing them costs a semester or an entire degree.

Scholarship Lens does not summarize loosely. It extracts, structures, and **cites**. If the document does not say something, the app says *"Not specified in the document"* instead of guessing. That constraint is the product.

---

## Features

### Landing page
A full marketing surface with brand identity, hero, primary call to action, a live-looking product preview, a three-step "how it works" explanation, feature highlights, a privacy statement, and a footer. Light theme by default with an optional dark mode.

### PDF upload
- Drag-and-drop or file picker, with the selected filename, size, and page count shown before analysis.
- Client-side validation for file type, empty files, and oversized files — instant feedback without a wasted round trip.
- Explicit, human-readable errors for corrupted files, password-protected files, unsupported types, empty/scanned PDFs, and oversized payloads.
- A visible processing timeline so a 10–15 second wait never looks like a hang.

### Structured analysis
The analyzer extracts nine fields, each with evidence:

| Field | What it captures |
| --- | --- |
| Scholarship name | The official program title |
| Provider | The organization awarding it |
| Overview | A short factual description |
| Eligibility | Who may apply |
| Academic requirements | Grades, majors, test scores |
| Required documents | The checklist |
| Deadline | Date, time, and timezone as written |
| Benefits | Funding, stipend, tuition, extras |
| Application steps | The ordered process |
| Important notes | Caveats, restrictions, fine print |

Every section carries page chips and supporting excerpts. Clicking a page chip opens a dialog with the original wording, with the quoted passage highlighted, so the student can verify the claim against the source.

### Grounded chat
Ask anything about the document. Answers are retrieved from the most relevant pages, cite sources inline as `[p. 3]`, and expose the underlying quote for each citation. Retrieval reads every page, not just the first few: high-scoring chunks are combined with a condensed excerpt of each remaining page, so a requirements table buried on page 35 of a 40-page guideline is still in front of the model. When the document is silent the assistant says so, and it distinguishes "the document does not specify this" from "this was not found in the pages we could search" rather than inventing a plausible-sounding rule.

### Session continuity
The extracted page text and the conversation are kept in `sessionStorage` for the current tab. Refreshing the page restores the workspace; closing the tab discards it.

---

## How it works

```
Browser                     Next.js Route Handler              Google Gemini
───────                     ─────────────────────              ─────────────
PDF ──► POST /api/analyze ──► validate type + magic bytes
                              extract text per page (unpdf)
                              build page-tagged prompt ─────────► generateContent
                                                                 (JSON schema)
                              normalize + clamp citations ◄───── structured JSON
      ◄── analysis + pages ──
                                   │
question ──► POST /api/chat ──► hybrid retrieval (BM25 + trigram + intent)
                                coverage skeleton: every page represented
                                build evidence prompt ──────────► generateContent
      ◄── answer + citations ◄── clamp page refs to real pages
                                if ungrounded: full-document sweep, retry
```

1. **Extraction.** `unpdf` (a serverless-safe pdf.js build) reads the PDF in memory and returns text per page. Page boundaries are preserved because they are the citation unit.
2. **Analysis.** Pages are serialized with `--- PAGE n ---` markers and sent to Gemini Flash with a strict JSON response schema. The system instruction forbids inference: unknown fields must be the literal string `Not specified in the document`.
3. **Normalization.** The response is validated with Zod, page numbers are clamped to the real page count, and malformed citations are dropped.
4. **Chat.** The document is normalized (pdf.js table indentation and repeated `Halaman N` footers are stripped) and split into sentence-aware chunks of ~1,100 characters with a 220-character overlap, so a requirement that straddles a page break is never cut in half. Chunks are scored with BM25 plus character-trigram cosine similarity, then boosted when the question's intent (requirements, documents, deadline, benefits, steps, academic) matches a section heading. The model must cite `[p. n]` for each claim.
5. **Coverage, not top-k.** Pure top-k retrieval silently drops the page that holds the answer when many pages share vocabulary with the question. Instead, after the top-scoring chunks are selected, every page that is still unrepresented contributes a condensed excerpt (sentence ranking that preserves numbers, thresholds and modal verbs such as *wajib*/*minimal*). The prompt therefore always carries a page map of the whole document, and the model is told which pages were read. If the first pass still returns `grounded: false`, a second pass re-reads the entire document in condensed form before the assistant is allowed to say the information is absent.

---

## Tech stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 15 (App Router, Route Handlers) |
| UI | React 19, TypeScript, Tailwind CSS 3.4 |
| Components | shadcn/ui-style components on Radix primitives, Lucide icons |
| Theming | `next-themes` with CSS variable design tokens |
| AI | Google Gemini Flash via the official `@google/genai` SDK |
| PDF | `unpdf` (pdf.js, no native dependencies) |
| Validation | Zod |
| Hosting | Vercel Serverless Functions (Node.js runtime) |

No database, no object storage, no long-running server. Every request is stateless.

---

## Project structure

```
scholarship-lens/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts     # POST — PDF in, structured analysis out
│   │   ├── chat/route.ts        # POST — question in, cited answer out
│   │   └── health/route.ts      # GET  — config + limits probe
│   ├── analyze/page.tsx         # Workspace route
│   ├── layout.tsx               # Fonts, theme provider, metadata
│   ├── page.tsx                 # Landing page
│   ├── error.tsx                # Route error boundary
│   ├── not-found.tsx            # 404
│   └── icon.svg                 # Favicon
├── components/
│   ├── analyze/
│   │   ├── analyze-workspace.tsx    # Stage orchestration, session restore
│   │   ├── dropzone.tsx             # Upload + validation UI
│   │   ├── processing-panel.tsx     # Progress timeline
│   │   ├── analysis-brief.tsx       # Structured brief + source dialog
│   │   └── chat-panel.tsx           # Grounded chat interface
│   ├── landing/hero-preview.tsx     # Marketing preview card
│   ├── ui/                          # Radix-based primitives
│   ├── site-header.tsx
│   ├── site-footer.tsx
│   ├── logo.tsx
│   ├── theme-provider.tsx
│   └── theme-toggle.tsx
├── lib/
│   ├── types.ts        # Limits, Zod schemas, shared types
│   ├── pdf.ts          # Extraction + error classification
│   ├── gemini.ts       # SDK client, model fallback, JSON parsing
│   ├── prompts.ts      # System instructions + response schemas
│   ├── retrieval.ts    # chunking, BM25/trigram scoring, coverage selection
│   ├── normalize.ts    # Response sanitization, citation clamping
│   ├── errors.ts       # ApiError, upstream error mapping
│   ├── rate-limit.ts   # In-memory per-instance limiter
│   ├── session.ts      # sessionStorage persistence
│   ├── api-client.ts   # Typed browser fetch wrappers
│   └── utils.ts        # cn, formatting helpers
├── public/             # Static assets
├── .env.example
├── next.config.ts
├── tailwind.config.ts
└── package.json
```

---

## Getting started

Requires Node.js 20 or newer.

```bash
git clone https://github.com/RenzMc/ScholarShipLens.git
cd ScholarShipLens
npm install
cp .env.example .env.local   # then fill in your key
npm run dev
```

Open <http://localhost:3000>.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint (`next/core-web-vitals`) |
| `npm run typecheck` | `tsc --noEmit` |
| `npx tsx scripts/probe.ts` | Retrieval regression probe: builds a 30-page and a 40-page synthetic guideline with the requirements on the last pages, asks 8 Indonesian questions, asserts the answer page is retrieved (16/16 expected) |
| `npx tsx scripts/facts.ts` | Asserts the literal facts (`3,50`, `transkrip`, `identitas`, `500`) survive chunking and condensation |
| `node scripts/e2e.mjs <pdf>` | End-to-end check against a running server: analyze a real PDF, then ask 8 questions and print `grounded`/`coverage` per answer |

---

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Google Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey). Server-only — never prefixed with `NEXT_PUBLIC_`. |
| `GEMINI_MODEL` | No | Model id. Defaults to `gemini-3.5-flash`. |

`GEMINI_API` is also accepted as an alias for `GEMINI_API_KEY`.

The model layer is defensive: if the configured model is unavailable (404), overloaded (429/503), or retired, the client automatically retries against a fallback chain — `gemini-3.5-flash` → `gemini-3.5-flash-lite` → `gemini-flash-latest` — and reports which model actually served the request in the UI.

`.env.example` contains placeholders only. Real keys belong in `.env.local` (git-ignored) or in the Vercel project settings.

---

## API reference

All endpoints return JSON. Errors share one envelope:

```json
{ "error": { "code": "PDF_ENCRYPTED", "message": "…", "hint": "…" } }
```

### `POST /api/analyze`

`multipart/form-data` with a single `file` field containing the PDF.

**Success — `200`**

```json
{
  "document": {
    "fileName": "scholarship.pdf",
    "fileSize": 26159,
    "pageCount": 2,
    "analyzedPages": 2,
    "charCount": 2493,
    "truncated": false,
    "pages": [{ "page": 1, "text": "…" }]
  },
  "analysis": {
    "scholarshipName": "Global Futures Scholarship 2026",
    "provider": "Nusantara Education Foundation",
    "overview": "…",
    "eligibility": [{ "text": "…", "page": 1, "quote": "…" }],
    "academicRequirements": [],
    "requiredDocuments": [],
    "deadline": { "text": "30 April 2026, 23:59 Jakarta (UTC+7)", "page": 1, "quote": "…" },
    "benefits": [],
    "applicationSteps": [],
    "importantNotes": [],
    "confidence": "high"
  },
  "meta": {
    "model": "gemini-3.5-flash",
    "durationMs": 9932
  }
}
```

`document.pages` is returned so the client can ground chat questions without re-uploading the PDF. It is never persisted server-side.

**Errors**

| Status | Code | Cause |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | Missing file or malformed form data |
| 413 | `FILE_TOO_LARGE` | Over 4 MB, or `FUNCTION_PAYLOAD_TOO_LARGE` upstream |
| 415 | `UNSUPPORTED_TYPE` | Not a PDF (extension or magic bytes) |
| 422 | `PDF_ENCRYPTED` | Password-protected |
| 422 | `PDF_CORRUPTED` | Unreadable or malformed |
| 422 | `PDF_EMPTY` | No extractable text (likely a scan) |
| 429 | `RATE_LIMITED` | Too many requests from this client |
| 502 | `UPSTREAM_ERROR` | Gemini failure |
| 504 | `TIMEOUT` | Analysis exceeded the function budget |

### `POST /api/chat`

```json
{
  "question": "Do I need an English proficiency test?",
  "pages": [{ "page": 1, "text": "…" }],
  "history": [{ "role": "user", "content": "…" }]
}
```

**Success — `200`**

```json
{
  "answer": "Yes. Applicants whose degree was taught in a language other than English must submit IELTS 6.5 or TOEFL iBT 90 [p. 4].",
  "citations": [{ "page": 4, "quote": "…" }],
  "grounded": true,
  "usedPages": [4],
  "retrievalLimited": false,
  "coverage": {
    "totalPages": 12,
    "searchedPages": [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    "complete": true,
    "mode": "hybrid"
  },
  "model": "gemini-3.5-flash"
}
```

`coverage.complete` reports whether every page of the PDF made it into the evidence set, and `mode` is `hybrid` for the scored pass or `sweep` when the exhaustive second pass was needed. `grounded: false` with `coverage.complete: true` means the document was read in full and genuinely does not answer the question; `retrievalLimited: true` means only part of the document could be searched, so the UI says "not found in the pages reviewed" instead of "the document does not specify this". That distinction is what stops the assistant from confidently declaring a requirement missing when it simply never saw the page.

### `GET /api/health`

```json
{
  "status": "ok",
  "gemini": { "configured": true, "model": "gemini-3.5-flash" },
  "limits": { "maxFileBytes": 4194304, "maxPages": 80 }
}
```

Returns `degraded` when `GEMINI_API_KEY` is absent.

---

## Deploying to Vercel

1. Push the repository to GitHub (already done if you are reading this from the repo).
2. Go to <https://vercel.com/new> and **Import** the `RenzMc/ScholarShipLens` repository.
3. Vercel auto-detects Next.js. Leave the build command (`next build`), output settings, and install command at their defaults. No `vercel.json` is required.
4. Before clicking **Deploy**, expand **Environment Variables** and add:
   - `GEMINI_API_KEY` — your Google AI Studio key
   - `GEMINI_MODEL` — optional, e.g. `gemini-3.5-flash`
5. Click **Deploy**. The first build takes about a minute.
6. Open the deployment URL and verify `https://<your-domain>/api/health` returns `"status": "ok"` with `"configured": true`.
7. Upload a real scholarship PDF end to end.

### Notes for the Vercel deployment

- **Node.js runtime is required.** Both API routes declare `export const runtime = "nodejs"` because pdf.js needs Node APIs. Do not switch them to Edge.
- **Function duration.** `maxDuration` is 60s for `/api/analyze` and 45s for `/api/chat`. On the Hobby plan this is the ceiling; on Pro you can raise it.
- **Request body limit.** Vercel caps request bodies at **4.5 MB**. The app rejects files above 4 MB client-side and server-side, which leaves headroom for multipart overhead. A larger file returns `413 FUNCTION_PAYLOAD_TOO_LARGE` from the platform before it reaches the function — the UI maps that to a clear "file too large" message.
- **Cold starts.** The first request after idle may take a few seconds longer; the processing timeline accounts for it.
- **No filesystem writes.** Nothing is written to `/tmp`, so the read-only serverless filesystem is not a constraint.

### Redeploying after changes

```bash
git add -A
git commit -m "Describe the change"
git push origin main
```

Vercel rebuilds automatically on every push to `main`.

---

## Design system

The visual language is premium educational SaaS, not a generic AI dashboard.

- **Typography.** Instrument Serif for display headings (editorial, academic), Plus Jakarta Sans for interface text, JetBrains Mono for page references and metadata. The serif/sans pairing is what keeps the product from reading as a template.
- **Color.** A warm paper background (`hsl(40 33% 98%)`) instead of pure white, ink-black text, and a single confident blue for action. Semantic accents — amber for deadlines, green for grounding, red for errors — are used sparingly and always with a label.
- **Surfaces.** Soft 1px borders, generous radii, and layered shadows rather than heavy fills. Cards breathe; density is reserved for the analysis brief where it earns its place.
- **Motion.** Short, purposeful transitions on hover, accordion expansion, and message arrival. No ambient animation.
- **Responsive.** Mobile-first. On small screens the workspace becomes a Brief/Ask tab switcher so the chat composer is never pushed below the fold.
- **Accessibility.** Semantic landmarks, a skip link, visible focus rings, `aria-label` on icon-only controls, keyboard-operable dialogs and accordions, and AA-contrast text in both themes.

---

## Privacy and data handling

- **No PDF storage.** The uploaded file lives in memory for the duration of the request. Nothing is written to disk, S3, or a database.
- **No logging of document content.** Errors log codes and status, never extracted text or answers.
- **Server-only keys.** `GEMINI_API_KEY` is read exclusively in route handlers and is never sent to the browser.
- **Client-side session only.** Extracted page text and chat history live in `sessionStorage` for the current tab and disappear when it closes.
- **Third-party processing.** Text is sent to Google's Gemini API for analysis. That is the only outbound data flow and it is disclosed on the upload screen.

---

## Limits

| Limit | Value | Rationale |
| --- | --- | --- |
| Max file size | 4 MB | Stays under Vercel's 4.5 MB body cap |
| Max pages | 80 | Keeps prompt size and latency bounded |
| Max extracted characters | 180,000 | Model context budget |
| Max characters per page | 9,000 | Prevents one page dominating retrieval |
| Max question length | 800 chars | Sanity bound |
| Chat history | 6 turns | Keeps prompts small |
| Analyze rate limit | 6 / minute / instance | Abuse guard |
| Chat rate limit | 20 / minute / instance | Abuse guard |

---

## Known limitations

- **Scanned PDFs are not supported.** There is no OCR. A PDF with no text layer returns `PDF_EMPTY` with an explanatory message rather than a hallucinated analysis.
- **Rate limiting is per-instance and in-memory.** On Vercel, concurrent serverless instances each keep their own counters, so the effective limit is higher than the stated number. A production-hardened deployment would move this to Upstash Redis or Vercel KV.
- **Retrieval is lexical, not embedding-based.** Chat grounding combines BM25, character-trigram similarity, section-heading intent matching and bilingual synonym expansion rather than a vector index. It is deterministic, needs no extra service, and is covered by the retrieval probe in `scripts/`, but a question that shares no vocabulary at all with the document still relies on the exhaustive sweep pass rather than true semantic recall.
- **Long documents are truncated.** Beyond 180,000 characters the tail of the document is dropped and the UI reports `truncated: true`. Up to 80 pages are indexed for chat; past that, the coverage skeleton condenses more aggressively so that every page still gets a slice of the budget.
- **Gemini availability is outside our control.** Quota exhaustion or model retirement surfaces as a clear `UPSTREAM_ERROR` with a retry hint, and the fallback chain covers most transient cases, but the app cannot analyze documents while the upstream API is down.
- **No accounts, no saved history.** Sessions are tab-scoped by design. Persisting analyses across devices would require a database and an authentication layer, both deliberately out of scope.

---

## License

MIT
