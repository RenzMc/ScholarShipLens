import type { PdfPage } from "@/lib/types";

export interface Chunk {
  page: number;
  text: string;
  index: number;
  /** Nearest heading above this chunk, used for intent matching. */
  heading: string;
}

export interface OutlineEntry {
  page: number;
  heading: string;
}

export interface RetrievalCoverage {
  /** Pages present in the source document. */
  totalPages: number;
  /** Pages actually included in the excerpts sent to the model. */
  searchedPages: number[];
  /** True when every page of the document made it into the excerpts. */
  complete: boolean;
  /** "hybrid" = scored subset, "sweep" = whole-document pass. */
  mode: "hybrid" | "sweep";
}

export interface RetrievalResult {
  chunks: Chunk[];
  coverage: RetrievalCoverage;
}

/** Target chunk size. Small enough to stay topical, large enough to hold a rule. */
const CHUNK_CHARS = 1_100;
/** Characters of the previous chunk repeated at the start of the next one. */
const CHUNK_OVERLAP = 220;
/** Excerpt budget for the first (scored) pass. */
const MAX_EXCERPT_CHARS = 30_000;
/** Excerpt budget for the exhaustive second pass. */
const MAX_SWEEP_CHARS = 26_000;
const DEFAULT_TOP_K = 10;
/** Hard cap so a pathological document cannot blow the context window. */
const MAX_SWEEP_PAGES = 80;

const STOPWORDS = new Set([
  "a", "an", "the", "and", "or", "but", "if", "of", "to", "in", "on", "for", "with",
  "is", "are", "was", "were", "be", "been", "am", "do", "does", "did", "can", "could",
  "should", "would", "will", "shall", "may", "might", "must", "i", "me", "my", "we",
  "our", "you", "your", "it", "its", "this", "that", "these", "those", "there", "here",
  "what", "which", "who", "whom", "when", "where", "why", "how", "any", "all", "some",
  "about", "from", "by", "as", "at", "so", "than", "then", "also", "please", "tell",
  "need", "needs", "want", "know", "get", "got", "have", "has", "had", "not", "no",
  "yang", "dan", "atau", "di", "ke", "dari", "untuk", "dengan", "pada", "adalah",
  "itu", "ini", "saya", "aku", "kamu", "anda", "apa", "apakah", "berapa", "bagaimana",
  "kapan", "dimana", "mana", "ada", "tidak", "ya", "juga", "akan", "sudah", "bisa",
  "harus", "perlu", "mau", "ingin", "tolong", "sebutkan", "jelaskan", "mengenai",
]);

/** Common student phrasings mapped onto the vocabulary used in scholarship PDFs. */
const SYNONYMS: Record<string, string[]> = {
  deadline: ["deadline", "due", "closing", "closes", "submit", "submission", "date", "tenggat", "batas", "waktu", "periode", "pendaftaran"],
  when: ["deadline", "date", "closing", "schedule", "periode", "tanggal", "kapan"],
  document: ["document", "documents", "certificate", "transcript", "form", "upload", "attach", "copy", "dokumen", "berkas", "lampiran", "transkrip", "ijazah", "sertifikat", "identitas", "esai", "unggah"],
  documents: ["document", "documents", "certificate", "transcript", "form", "upload", "attach", "dokumen", "berkas", "lampiran", "transkrip", "ijazah", "sertifikat", "identitas", "esai", "unggah"],
  upload: ["upload", "submit", "attach", "document", "unggah", "berkas", "dokumen"],
  need: ["require", "required", "requirement", "must", "submit", "wajib", "syarat", "persyaratan"],
  eligible: ["eligible", "eligibility", "qualify", "requirement", "must", "criteria", "open to", "syarat", "persyaratan", "kriteria", "memenuhi"],
  eligibility: ["eligible", "eligibility", "qualify", "criteria", "requirement", "syarat", "persyaratan", "kriteria"],
  requirement: ["requirement", "required", "must", "criteria", "condition", "syarat", "persyaratan", "ketentuan", "wajib"],
  requirements: ["requirement", "required", "must", "criteria", "condition", "syarat", "persyaratan", "ketentuan", "wajib"],
  persyaratan: ["persyaratan", "syarat", "requirement", "required", "kriteria", "ketentuan", "wajib", "dokumen"],
  syarat: ["syarat", "persyaratan", "requirement", "kriteria", "ketentuan", "wajib"],
  benefit: ["benefit", "benefits", "award", "amount", "stipend", "tuition", "allowance", "cover", "provide", "tunjangan", "biaya", "dana", "manfaat"],
  benefits: ["benefit", "award", "amount", "stipend", "tuition", "allowance", "cover", "provide", "tunjangan", "biaya", "dana", "manfaat"],
  money: ["amount", "stipend", "allowance", "tuition", "funding", "grant", "financial", "biaya", "dana", "tunjangan"],
  gpa: ["gpa", "grade", "grades", "average", "cgpa", "marks", "academic", "ipk", "nilai", "indeks"],
  ipk: ["ipk", "gpa", "nilai", "indeks", "akademik", "minimal"],
  apply: ["apply", "application", "submit", "register", "portal", "procedure", "step", "daftar", "pendaftaran", "langkah", "prosedur", "alur"],
  application: ["apply", "application", "submit", "register", "portal", "procedure", "pendaftaran", "daftar"],
  essay: ["essay", "esai", "motivation", "motivasi", "words", "kata", "tulisan"],
  esai: ["esai", "essay", "motivasi", "kata", "tulisan"],
  interview: ["interview", "selection", "shortlist", "assessment", "wawancara", "seleksi"],
  renew: ["renew", "renewal", "maintain", "continue", "condition", "perpanjangan"],
  contact: ["contact", "email", "phone", "office", "inquiry", "enquiries", "kontak", "surel", "telepon"],
};

/** Section intents used to guarantee the right section is present. */
const INTENT_PATTERNS: { id: string; test: RegExp; anchors: RegExp }[] = [
  {
    id: "requirements",
    test: /persyaratan|syarat|requirement|eligib|kriteria|ketentuan|qualif|memenuhi|cocok/i,
    anchors: /persyaratan|syarat|requirement|eligib|kriteria|ketentuan|wajib|qualif/i,
  },
  {
    id: "documents",
    test: /dokumen|document|berkas|transkrip|transcript|ijazah|identitas|esai|essay|sertifikat|upload|unggah|lampiran/i,
    anchors: /dokumen|document|berkas|transkrip|transcript|ijazah|identitas|esai|essay|sertifikat|unggah|lampiran/i,
  },
  {
    id: "deadline",
    test: /deadline|tenggat|batas waktu|periode|pendaftaran|tanggal|kapan|closing|schedule|due/i,
    anchors: /deadline|tenggat|batas waktu|periode|pendaftaran|tanggal|closing|jadwal|schedule/i,
  },
  {
    id: "benefits",
    test: /benefit|manfaat|tunjangan|biaya|dana|stipend|tuition|amount|nominal|beasiswa|funding/i,
    anchors: /benefit|manfaat|tunjangan|biaya|dana|stipend|tuition|nominal|funding|pendanaan/i,
  },
  {
    id: "steps",
    test: /langkah|prosedur|alur|cara|tahap|step|procedure|apply|daftar|application/i,
    anchors: /langkah|prosedur|alur|tahap|step|procedure|pendaftaran|application|cara/i,
  },
  {
    id: "academic",
    test: /ipk|gpa|nilai|akademik|academic|semester|sks|grade/i,
    anchors: /ipk|gpa|nilai|akademik|academic|semester|sks|grade/i,
  },
];

function detectIntents(question: string): string[] {
  return INTENT_PATTERNS.filter((intent) => intent.test.test(question)).map((i) => i.id);
}

const HEADING_HINT =
  /^(persyaratan|syarat|kriteria|ketentuan|dokumen|berkas|eligib|requirement|benefit|manfaat|pendaftaran|prosedur|langkah|jadwal|deadline|cara|catatan|informasi|tentang|about|program|beasiswa|scholarship|profil|transkrip|sertifikat|curriculum|pendahuluan|ringkasan)/i;

function looksLikeHeading(line: string): boolean {
  const trimmed = line.trim();
  if (trimmed.length < 3 || trimmed.length > 90) return false;
  if (/[.;:,]$/.test(trimmed)) return false;
  if (/^\d+[.)]\s/.test(trimmed)) return true;
  if (HEADING_HINT.test(trimmed)) return true;
  const letters = trimmed.replace(/[^A-Za-z]/g, "");
  if (letters.length >= 4 && letters === letters.toUpperCase()) return true;
  return false;
}

function splitSentences(text: string): string[] {
  return text.match(/[^.!?\n]+[.!?]*\s*|\n+/g) ?? [text];
}

/**
 * Normalise extracted PDF text: pdf.js and pdftotext both emit heavy leading
 * indentation from table layouts, plus repeated page footers. Left in, that
 * whitespace eats the excerpt budget and pushes real content out of a
 * condensed excerpt.
 */
export function normalizePageText(text: string): string {
  const lines = text
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .filter((line) => {
      if (line.length === 0) return false;
      // Drop running footers like "ScholarShipLens • Paket pengujian fiktif  Halaman 6".
      if (/^.{0,80}\b(halaman|page)\s+\d+\s*$/i.test(line) && line.length < 90) return false;
      return true;
    });

  return lines.join("\n").replace(/\n{3,}/g, "\n\n");
}

/**
 * Fit a page into a small character budget without losing the parts that
 * matter: sentences are ranked by overlap with the question and the best ones
 * are kept in document order.
 */
function condense(text: string, budget: number, terms: string[]): string {
  const clean = normalizePageText(text);
  if (clean.length <= budget) return clean;

  const sentences = splitSentences(clean)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter((s) => s.length > 0);

  if (sentences.length === 0) return clean.slice(0, budget);

  const scored = sentences.map((sentence, i) => {
    const lower = sentence.toLowerCase();
    let score = 0;
    for (const term of terms) if (term.length > 2 && lower.includes(term)) score += 2;
    // Numbers, percentages and ranges are almost always the actual rule.
    if (/\d/.test(sentence)) score += 1.5;
    if (/\b(must|wajib|minimal|minimum|required|harus|paling)\b/i.test(sentence)) score += 1.5;
    return { sentence, i, score };
  });

  const keep = new Set<number>();
  let used = 0;
  for (const entry of [...scored].sort((a, b) => b.score - a.score || a.i - b.i)) {
    if (used + entry.sentence.length + 1 > budget) continue;
    keep.add(entry.i);
    used += entry.sentence.length + 1;
    if (used >= budget * 0.95) break;
  }

  // Nothing scored (e.g. an empty query): fall back to the opening sentences.
  if (keep.size === 0) return clean.slice(0, budget);

  return sentences
    .filter((_, i) => keep.has(i))
    .join(" ")
    .slice(0, budget);
}

/**
 * Sentence-aware chunking with overlap.
 *
 * Chunks never span a page boundary, because the page number is the citation
 * unit. Overlap keeps a rule that straddles a chunk boundary readable in both
 * chunks, which is what stops "the requirement is split in half" misses.
 */
export function chunkPages(pages: PdfPage[], maxChars = CHUNK_CHARS): Chunk[] {
  const chunks: Chunk[] = [];
  let index = 0;

  for (const page of pages) {
    const lines = normalizePageText(page.text).split("\n");
    let heading = "";

    // Track the most recent heading so each chunk knows its section.
    const segments: { text: string; heading: string }[] = [];
    let buffer = "";
    let bufferHeading = heading;

    const flush = () => {
      const text = buffer.trim();
      if (text.length > 0) {
        segments.push({ text, heading: bufferHeading });
      }
      buffer = "";
    };

    for (const line of lines) {
      if (looksLikeHeading(line)) {
        flush();
        heading = line.trim();
        bufferHeading = heading;
        continue;
      }
      if (line.trim().length === 0) {
        buffer += "\n";
        continue;
      }
      buffer += `${line}\n`;
    }
    flush();

    // Pack segments into overlapping chunks.
    let current = "";
    let currentHeading = "";
    for (const segment of segments) {
      if (!currentHeading) currentHeading = segment.heading;

      if (current.length + segment.text.length + 1 <= maxChars) {
        current += `${segment.text}\n`;
        continue;
      }

      if (current.trim().length > 0) {
        chunks.push({
          page: page.page,
          text: current.trim(),
          index: index++,
          heading: currentHeading,
        });
        // Carry the tail of the previous chunk into the next one.
        const tail = current.slice(-CHUNK_OVERLAP);
        const boundary = tail.search(/[.!?\n]/);
        current = (boundary >= 0 ? tail.slice(boundary + 1) : tail).trimStart();
        currentHeading = segment.heading || currentHeading;
      }

      if (segment.text.length > maxChars) {
        // Very long single segment: split on sentences.
        for (const sentence of splitSentences(segment.text)) {
          if (current.length + sentence.length > maxChars && current.trim().length > 0) {
            chunks.push({
              page: page.page,
              text: current.trim(),
              index: index++,
              heading: currentHeading,
            });
            const tail = current.slice(-CHUNK_OVERLAP);
            current = tail.trimStart();
          }
          current += sentence;
        }
        continue;
      }

      current += `${segment.text}\n`;
    }

    if (current.trim().length > 0) {
      chunks.push({
        page: page.page,
        text: current.trim(),
        index: index++,
        heading: currentHeading,
      });
    }
  }

  return chunks;
}

/** Compact per-page heading map, always sent to the model. */
export function buildOutline(pages: PdfPage[]): OutlineEntry[] {
  return pages.map((page) => {
    const lines = page.text.split("\n").map((l) => l.trim()).filter(Boolean);
    const heading = lines.find((line) => looksLikeHeading(line)) ?? lines[0] ?? "(no heading)";
    return { page: page.page, heading: heading.slice(0, 80) };
  });
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\u00c0-\u024f\s.%-]/g, " ")
    .split(/\s+/)
    .map((token) => token.replace(/^[.%-]+|[.%-]+$/g, ""))
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

function stem(token: string): string {
  // Crude but effective for Indonesian/Malay and English plurals:
  // "persyaratan" -> "syarat", "requirements" -> "requirement".
  return token
    .replace(/^(per|me|meng|men|ber|ter|di|ke)/, "")
    .replace(/(annya|nya|an|kan|i|s|es)$/, "")
    .replace(/-/g, "");
}

function expandQuery(question: string): string[] {
  const base = tokenize(question);
  const expanded = new Set<string>();
  for (const token of base) {
    expanded.add(token);
    expanded.add(stem(token));
    for (const synonym of SYNONYMS[token] ?? []) expanded.add(synonym);
  }
  return [...expanded].filter(Boolean);
}

function trigrams(text: string): Set<string> {
  const clean = text.toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]/g, " ").replace(/\s+/g, " ");
  const grams = new Set<string>();
  for (const word of clean.split(" ")) {
    if (word.length < 4) continue;
    const padded = `  ${word} `;
    for (let i = 0; i < padded.length - 2; i++) grams.add(padded.slice(i, i + 3));
  }
  return grams;
}

function cosine(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let shared = 0;
  for (const gram of a) if (b.has(gram)) shared++;
  return shared / Math.sqrt(a.size * b.size);
}

/**
 * Hybrid retrieval: BM25 lexical scoring + character-trigram similarity
 * (tolerates morphology and typos) + section-heading intent boost.
 *
 * No vector store and no extra API call, so it stays inside one serverless
 * invocation and adds no latency to a chat turn.
 */
export function selectRelevantChunks(
  chunks: Chunk[],
  question: string,
  topK = DEFAULT_TOP_K,
): RetrievalResult {
  const totalPages = new Set(chunks.map((c) => c.page)).size;
  if (chunks.length === 0) {
    return {
      chunks: [],
      coverage: { totalPages: 0, searchedPages: [], complete: true, mode: "hybrid" },
    };
  }

  const terms = expandQuery(question);
  const intents = detectIntents(question);
  const questionGrams = trigrams(question);
  const phrase = question.toLowerCase().replace(/\s+/g, " ").trim();

  const chunkTokens = chunks.map((chunk) => tokenize(chunk.text));
  const chunkGrams = chunks.map((chunk) => trigrams(chunk.text));

  const docFreq = new Map<string, number>();
  for (const tokens of chunkTokens) {
    for (const token of new Set(tokens)) {
      docFreq.set(token, (docFreq.get(token) ?? 0) + 1);
    }
  }
  const avgLen =
    chunkTokens.reduce((sum, tokens) => sum + tokens.length, 0) / Math.max(chunks.length, 1);

  const k1 = 1.4;
  const b = 0.75;
  const total = chunks.length;

  const scored = chunks.map((chunk, i) => {
    const tokens = chunkTokens[i];
    const counts = new Map<string, number>();
    for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);

    let lexical = 0;
    for (const term of terms) {
      const tf = counts.get(term) ?? 0;
      if (tf === 0) continue;
      const df = docFreq.get(term) ?? 0;
      const idf = Math.log(1 + (total - df + 0.5) / (df + 0.5));
      const norm = (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * (tokens.length / avgLen)));
      lexical += idf * norm;
    }

    const semantic = cosine(questionGrams, chunkGrams[i]);

    let score = lexical + semantic * 6;

    // Exact phrase match is a very strong signal.
    if (phrase.length > 8 && chunk.text.toLowerCase().includes(phrase)) score += 4;

    // Section-heading intent boost: "Persyaratan Wajib" should win for a
    // question about requirements even if the body wording differs.
    const headingText = `${chunk.heading} ${chunk.text.slice(0, 160)}`;
    for (const id of intents) {
      const pattern = INTENT_PATTERNS.find((p) => p.id === id);
      if (pattern && pattern.anchors.test(headingText)) score += 3.5;
    }

    // Mild preference for early pages (titles, overviews, key dates).
    if (chunk.page === 1) score += 0.3;

    return { chunk, score };
  });

  const ranked = scored.sort((a, b2) => b2.score - a.score);
  const selected: Chunk[] = [];
  const selectedKeys = new Set<string>();
  let used = 0;

  const take = (chunk: Chunk) => {
    const key = `${chunk.page}:${chunk.index}`;
    if (selectedKeys.has(key)) return false;
    if (used + chunk.text.length > MAX_EXCERPT_CHARS && selected.length > 0) return false;
    selected.push(chunk);
    selectedKeys.add(key);
    used += chunk.text.length;
    return true;
  };

  // 1. Top scored chunks.
  for (const entry of ranked) {
    if (selected.length >= topK) break;
    if (entry.score <= 0) break;
    take(entry.chunk);
  }

  // 2. Intent guarantee: pull in the best chunks from every page whose heading
  //    matches the question's intent. This is what stops "requirements live on
  //    page 35 but we only sent pages 1-7".
  for (const id of intents) {
    const pattern = INTENT_PATTERNS.find((p) => p.id === id);
    if (!pattern) continue;
    const anchorChunks = ranked
      .filter((entry) =>
        pattern.anchors.test(`${entry.chunk.heading} ${entry.chunk.text.slice(0, 200)}`),
      )
      .slice(0, 3);
    for (const entry of anchorChunks) take(entry.chunk);
  }

  // 3. Coverage skeleton: every page gets at least a compact excerpt, so a
  //    broad question can never silently lose the page that holds the answer.
  //    Full chunks are preferred where they already exist.
  const covered = new Set(selected.map((chunk) => chunk.page));
  const bestPerPage = new Map<number, Chunk>();
  for (const entry of ranked) {
    if (!bestPerPage.has(entry.chunk.page)) bestPerPage.set(entry.chunk.page, entry.chunk);
  }
  const uncovered = [...new Set(chunks.map((c) => c.page))]
    .filter((page) => !covered.has(page))
    .sort((a, b2) => a - b2);

  if (uncovered.length > 0) {
    const remaining = Math.max(MAX_EXCERPT_CHARS - used, 0);
    const perPage = Math.max(180, Math.min(700, Math.floor(remaining / uncovered.length)));

    for (const page of uncovered) {
      const best = bestPerPage.get(page);
      if (!best) continue;
      const text = condense(best.text, perPage, terms);
      const key = `${page}:skeleton`;
      if (selectedKeys.has(key)) continue;
      selected.push({ page, text, index: best.index, heading: best.heading });
      selectedKeys.add(key);
      used += text.length;
      covered.add(page);
    }
  }

  // 4. Spend any leftover budget on additional full chunks, best-first.
  for (const entry of ranked) {
    if (used >= MAX_EXCERPT_CHARS) break;
    const key = `${entry.chunk.page}:${entry.chunk.index}`;
    if (selectedKeys.has(key)) continue;
    // Only upgrade a page whose skeleton was truncated.
    const skeletonKey = `${entry.chunk.page}:skeleton`;
    if (!selectedKeys.has(skeletonKey)) continue;
    if (used + entry.chunk.text.length > MAX_EXCERPT_CHARS) continue;
    const idx = selected.findIndex(
      (c) => c.page === entry.chunk.page && `${c.page}:skeleton` === skeletonKey,
    );
    if (idx === -1) continue;
    used -= selected[idx].text.length;
    selected[idx] = entry.chunk;
    selectedKeys.delete(skeletonKey);
    selectedKeys.add(key);
    used += entry.chunk.text.length;
  }

  // 5. Always keep page 1: it names the scholarship and provider.
  if (!covered.has(1)) {
    const first = chunks.find((chunk) => chunk.page === 1);
    if (first) take(first);
  }

  const ordered = selected.sort((a, b2) => a.page - b2.page || a.index - b2.index);
  const searchedPages = [...new Set(ordered.map((chunk) => chunk.page))].sort((a, b2) => a - b2);

  return {
    chunks: ordered,
    coverage: {
      totalPages,
      searchedPages,
      complete: searchedPages.length >= totalPages,
      mode: "hybrid",
    },
  };
}

/**
 * Exhaustive pass used when the scored pass produced no grounded answer.
 *
 * Rather than telling the student "the document does not say", we re-read the
 * whole document (bounded by a character budget) before concluding anything.
 */
export function sweepDocument(pages: PdfPage[]): RetrievalResult {
  const totalPages = pages.length;
  const limited = pages.slice(0, MAX_SWEEP_PAGES);
  const perPage = Math.max(400, Math.floor(MAX_SWEEP_CHARS / Math.max(limited.length, 1)));

  const chunks: Chunk[] = limited.map((page, i) => ({
    page: page.page,
    text: page.text.slice(0, perPage).trim(),
    index: i,
    heading:
      page.text
        .split("\n")
        .map((l) => l.trim())
        .find((l) => looksLikeHeading(l)) ?? "",
  }));

  return {
    chunks,
    coverage: {
      totalPages,
      searchedPages: chunks.map((c) => c.page),
      complete: limited.length >= totalPages,
      mode: "sweep",
    },
  };
}
