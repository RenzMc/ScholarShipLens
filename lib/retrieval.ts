import type { PdfPage } from "@/lib/types";

export interface Chunk {
  page: number;
  text: string;
  index: number;
}

const CHUNK_CHARS = 1_300;
const MAX_EXCERPT_CHARS = 9_000;
const DEFAULT_TOP_K = 6;

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "if", "of", "to", "in", "on", "for", "with",
  "is", "are", "was", "were", "be", "been", "am", "do", "does", "did", "can", "could",
  "should", "would", "will", "shall", "may", "might", "must", "i", "me", "my", "we",
  "our", "you", "your", "it", "its", "this", "that", "these", "those", "there", "here",
  "what", "which", "who", "whom", "when", "where", "why", "how", "any", "all", "some",
  "about", "from", "by", "as", "at", "so", "than", "then", "also", "please", "tell",
  "need", "needs", "want", "know", "get", "got", "have", "has", "had", "not", "no",
]);

/** Common student phrasings mapped onto the vocabulary used in scholarship PDFs. */
const SYNONYMS: Record<string, string[]> = {
  deadline: ["deadline", "due", "closing", "closes", "submit", "submission", "before", "date"],
  when: ["deadline", "date", "closing", "schedule"],
  document: ["document", "documents", "certificate", "transcript", "form", "upload", "attach", "copy"],
  documents: ["document", "documents", "certificate", "transcript", "form", "upload", "attach"],
  need: ["require", "required", "requirement", "must", "submit"],
  eligible: ["eligible", "eligibility", "qualify", "requirement", "must", "criteria", "open to"],
  eligibility: ["eligible", "eligibility", "qualify", "criteria", "requirement"],
  benefit: ["benefit", "benefits", "award", "amount", "stipend", "tuition", "allowance", "cover", "provide"],
  benefits: ["benefit", "award", "amount", "stipend", "tuition", "allowance", "cover", "provide"],
  money: ["amount", "stipend", "allowance", "tuition", "funding", "grant", "financial"],
  gpa: ["gpa", "grade", "grades", "average", "cgpa", "marks", "academic"],
  apply: ["apply", "application", "submit", "register", "portal", "procedure", "step"],
  application: ["apply", "application", "submit", "register", "portal", "procedure"],
  first: ["first", "priority", "prepare", "start", "begin", "step"],
  prepare: ["prepare", "document", "certificate", "transcript", "requirement", "step"],
  requirement: ["requirement", "required", "must", "criteria", "condition"],
  requirements: ["requirement", "required", "must", "criteria", "condition"],
  interview: ["interview", "selection", "shortlist", "assessment"],
  renew: ["renew", "renewal", "maintain", "continue", "condition"],
  contact: ["contact", "email", "phone", "office", "inquiry", "enquiries"],
};

export function chunkPages(pages: PdfPage[], maxChars = CHUNK_CHARS): Chunk[] {
  const chunks: Chunk[] = [];
  let index = 0;

  for (const page of pages) {
    const paragraphs = page.text.split(/\n{2,}/).filter((p) => p.trim().length > 0);
    let buffer = "";

    const flush = () => {
      const text = buffer.trim();
      if (text.length > 0) {
        chunks.push({ page: page.page, text, index: index++ });
      }
      buffer = "";
    };

    for (const paragraph of paragraphs) {
      if (paragraph.length > maxChars) {
        flush();
        // Split very long paragraphs on sentence boundaries where possible.
        const sentences = paragraph.match(/[^.!?]+[.!?]*\s*/g) ?? [paragraph];
        for (const sentence of sentences) {
          if (buffer.length + sentence.length > maxChars) flush();
          buffer += sentence;
        }
        continue;
      }

      if (buffer.length + paragraph.length + 2 > maxChars) flush();
      buffer += `${paragraph}\n\n`;
    }

    flush();
  }

  return chunks;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s.%-]/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^[.%-]+|[.%-]+$/g, ""))
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

function expandQuery(question: string): string[] {
  const base = tokenize(question);
  const expanded = new Set(base);
  for (const token of base) {
    for (const synonym of SYNONYMS[token] ?? []) {
      expanded.add(synonym);
    }
  }
  return [...expanded];
}

/**
 * Lightweight lexical retrieval (TF-IDF with synonym expansion).
 *
 * Deterministic, dependency-free, and fast enough to run inside a serverless
 * function on every chat turn — no vector store or extra API call required.
 */
export function selectRelevantChunks(
  chunks: Chunk[],
  question: string,
  topK = DEFAULT_TOP_K,
): Chunk[] {
  if (chunks.length === 0) return [];
  if (chunks.length <= topK) return [...chunks].sort((a, b) => a.page - b.page);

  const terms = expandQuery(question);
  if (terms.length === 0) return chunks.slice(0, topK);

  const chunkTokens = chunks.map((chunk) => tokenize(chunk.text));
  const docFreq = new Map<string, number>();
  for (const tokens of chunkTokens) {
    for (const token of new Set(tokens)) {
      docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
    }
  }

  const total = chunks.length;
  const phrase = question.toLowerCase().replace(/\s+/g, " ").trim();

  const scored = chunks.map((chunk, i) => {
    const tokens = chunkTokens[i];
    const counts = new Map<string, number>();
    for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);

    let score = 0;
    for (const term of terms) {
      const tf = counts.get(term) ?? 0;
      if (tf === 0) continue;
      const df = docFreq.get(term) ?? 0;
      const idf = Math.log(1 + total / (1 + df));
      score += (1 + Math.log(tf)) * idf;
    }

    // Reward exact phrase matches (e.g. "financial need", "letter of recommendation").
    if (phrase.length > 8 && chunk.text.toLowerCase().includes(phrase)) score += 3;

    // Slight boost for early pages: titles, overviews and key dates live there.
    if (chunk.page === 1) score += 0.35;

    return { chunk, score };
  });

  const selected = scored
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((entry) => entry.chunk);

  const result = selected.length > 0 ? selected : chunks.slice(0, topK);

  // Always keep the opening page: it usually names the scholarship and provider.
  if (!result.some((chunk) => chunk.page === 1)) {
    const firstPageChunk = chunks.find((chunk) => chunk.page === 1);
    if (firstPageChunk) result.push(firstPageChunk);
  }

  const sorted = result.sort((a, b) => a.page - b.page || a.index - b.index);

  // Respect the excerpt budget.
  const budgeted: Chunk[] = [];
  let used = 0;
  for (const chunk of sorted) {
    if (used + chunk.text.length > MAX_EXCERPT_CHARS && budgeted.length > 0) break;
    budgeted.push(chunk);
    used += chunk.text.length;
  }

  return budgeted;
}
