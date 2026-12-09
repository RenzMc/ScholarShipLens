import type { AnalyzeResponse } from "@/lib/types";

export interface ChatCitation {
  page: number;
  quote: string | null;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: ChatCitation[];
  grounded?: boolean;
  /**
   * True when the assistant said "not in the document" but only part of the
   * PDF could be read. Lets the UI separate "we did not find it" from
   * "the document genuinely does not say it".
   */
  retrievalLimited?: boolean;
  coverage?: {
    totalPages: number;
    searchedPages: number[];
    complete: boolean;
    mode: "hybrid" | "sweep";
  };
  failed?: boolean;
}

export interface SavedSession {
  version: 1;
  savedAt: number;
  data: AnalyzeResponse;
  messages: ChatMessage[];
}

const STORAGE_KEY = "scholarship-lens.session.v1";
/** Keep the snapshot small enough for sessionStorage's ~5 MB per-origin quota. */
const MAX_STORED_CHARS = 400_000;

export function newMessageId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function saveSession(data: AnalyzeResponse, messages: ChatMessage[]): void {
  if (typeof window === "undefined") return;

  try {
    let charBudget = MAX_STORED_CHARS;
    const pages: { page: number; text: string }[] = [];

    for (const page of data.document.pages) {
      if (charBudget <= 0) break;
      const text = page.text.slice(0, Math.min(page.text.length, charBudget));
      charBudget -= text.length;
      pages.push({ page: page.page, text });
    }

    const snapshot: SavedSession = {
      version: 1,
      savedAt: Date.now(),
      data: {
        ...data,
        document: { ...data.document, pages },
      },
      messages: messages.slice(-24),
    };

    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Storage can be full or disabled (private mode). The app still works in-memory.
  }
}

export function loadSession(): SavedSession | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedSession;
    if (parsed?.version !== 1 || !parsed.data?.document || !parsed.data?.analysis) return null;
    if (!Array.isArray(parsed.data.document.pages) || parsed.data.document.pages.length === 0) {
      return null;
    }
    return { ...parsed, messages: Array.isArray(parsed.messages) ? parsed.messages : [] };
  } catch {
    return null;
  }
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
