import type { ChapterContent, NovelDetail, NovelItem } from "@/lib/types";
import { fetchWithRetry, getCached, setCached } from "@/lib/http";

const GUTENDEX_BASE = "https://gutendex.com/books";

interface GutendexAuthor {
  name: string;
  birth_year: number | null;
  death_year: number | null;
}

interface GutendexBook {
  id: number;
  title: string;
  authors: GutendexAuthor[];
  subjects: string[];
  bookshelves: string[];
  languages: string[];
  copyright: boolean;
  media_type: string;
  formats: Record<string, string>;
  download_count: number;
}

interface GutendexResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: GutendexBook[];
}

function cleanAuthorName(raw: string): string {
  if (!raw) return "Unknown Author";
  const parts = raw.split(",").map((p) => p.trim());
  if (parts.length === 2) return `${parts[1]} ${parts[0]}`;
  return raw;
}

function extractGenres(book: GutendexBook): string[] {
  const pool = [...(book.bookshelves || []), ...(book.subjects || [])];
  const genres = new Set<string>();
  for (const raw of pool) {
    const cleaned = raw
      .replace(/^Category:\s*/i, "")
      .replace(/^Browsing:\s*/i, "")
      .split("--")[0]
      .trim();
    if (cleaned && cleaned.length <= 28 && !cleaned.toLowerCase().includes("harvard")) {
      genres.add(cleaned);
    }
    if (genres.size >= 4) break;
  }
  if (genres.size === 0) genres.add("Classic Fiction");
  return Array.from(genres);
}

function estimateRating(downloads: number): number {
  if (downloads > 50000) return 4.9;
  if (downloads > 20000) return 4.8;
  if (downloads > 10000) return 4.7;
  if (downloads > 5000) return 4.6;
  if (downloads > 1000) return 4.4;
  return 4.2;
}

function mapBookToNovel(book: GutendexBook): NovelItem {
  const coverUrl =
    book.formats["image/jpeg"] ||
    `https://www.gutenberg.org/cache/epub/${book.id}/pg${book.id}.cover.medium.jpg`;
  const textUrl =
    book.formats["text/plain; charset=utf-8"] ||
    book.formats["text/plain; charset=us-ascii"] ||
    book.formats["text/plain"] ||
    undefined;

  const genres = extractGenres(book);
  const author = book.authors?.length
    ? cleanAuthorName(book.authors[0].name)
    : "Unknown Author";

  return {
    id: `gx-${book.id}`,
    slug: `gx-${book.id}`,
    title: book.title,
    author,
    coverUrl,
    synopsis: `Karya klasik domain publik oleh ${author}. Tersedia lengkap untuk dibaca langsung di NovelL melalui sumber Project Gutenberg (ID #${book.id}). Topik: ${genres.join(", ")}.`,
    genres,
    status: "Public Domain",
    rating: estimateRating(book.download_count),
    ratingCount: Math.max(12, Math.floor(book.download_count / 120)),
    views: book.download_count,
    latestChapter: "Edisi Lengkap",
    language: (book.languages?.[0] || "en").toUpperCase(),
    source: "gutendex",
    sourceUrl: `https://www.gutenberg.org/ebooks/${book.id}`,
    downloadUrl: textUrl,
  };
}

export async function fetchGutendexList(params: {
  page?: number;
  search?: string;
  topic?: string;
  sort?: "popular" | "ascending" | "descending";
}): Promise<{ items: NovelItem[]; total: number; cached: boolean }> {
  const qs = new URLSearchParams();
  if (params.page && params.page > 1) qs.set("page", String(params.page));
  if (params.search) qs.set("search", params.search.trim());
  if (params.topic) qs.set("topic", params.topic.trim());
  if (params.sort) qs.set("sort", params.sort);

  const url = `${GUTENDEX_BASE}?${qs.toString()}`;
  const cacheKey = `gutendex:list:${url}`;
  const cached = getCached<{ items: NovelItem[]; total: number }>(cacheKey);
  if (cached) return { ...cached, cached: true };

  const res = await fetchWithRetry(url, {}, { timeoutMs: 6000, retries: 0 });
  if (!res.ok) throw new Error(`Gutendex HTTP ${res.status}`);
  const data = (await res.json()) as GutendexResponse;
  const items = (data.results || [])
    .filter((b) => b.media_type === "Text")
    .map(mapBookToNovel);
  const result = { items, total: data.count || items.length };
  setCached(cacheKey, result, 10 * 60 * 1000);
  return { ...result, cached: false };
}

export async function fetchGutendexDetail(slug: string): Promise<NovelDetail | null> {
  const id = slug.replace(/^gx-/, "");
  if (!/^\d+$/.test(id)) return null;

  const cacheKey = `gutendex:detail:${id}`;
  const cached = getCached<NovelDetail>(cacheKey);
  if (cached) return cached;

  const chapters = [
    { slug: `${slug}--part-1`, number: 1, title: "Bagian 1 — Pembukaan & Bab Awal" },
    { slug: `${slug}--part-2`, number: 2, title: "Bagian 2 — Perkembangan Cerita" },
    { slug: `${slug}--part-3`, number: 3, title: "Bagian 3 — Konflik & Klimaks" },
    { slug: `${slug}--part-4`, number: 4, title: "Bagian 4 — Resolusi & Penutup" },
  ];

  try {
    // Timeout pendek (maks 4 detik, tanpa retry) supaya halaman detail tidak
    // pernah menggantung / 502. Jika gagal, fallback metadata cepat di bawah.
    const res = await fetchWithRetry(`${GUTENDEX_BASE}/${id}`, {}, { timeoutMs: 4000, retries: 0 });
    if (res.ok) {
      const book = (await res.json()) as GutendexBook;
      const base = mapBookToNovel(book);
      const detail: NovelDetail = {
        ...base,
        chapters,
        publisher: "Project Gutenberg (Public Domain)",
        wordCountEstimate: 48000,
      };
      setCached(cacheKey, detail, 15 * 60 * 1000);
      return detail;
    }
  } catch {
    // Fast fallback below so detail page never hangs
  }

  const fallbackDetail: NovelDetail = {
    id: slug,
    slug,
    title: `Novel #${id}`,
    author: "Project Gutenberg Author",
    coverUrl: `https://www.gutenberg.org/cache/epub/${id}/pg${id}.cover.medium.jpg`,
    synopsis: `Karya klasik domain publik dari Project Gutenberg (ID #${id}). Seluruh bagian tersedia langsung untuk dibaca di NovelL.`,
    genres: ["Classic Fiction", "Public Domain"],
    status: "Public Domain",
    rating: 4.7,
    ratingCount: 120,
    views: 5000,
    latestChapter: "Edisi Lengkap",
    language: "EN",
    source: "gutendex",
    sourceUrl: `https://www.gutenberg.org/ebooks/${id}`,
    downloadUrl: `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`,
    chapters,
    publisher: "Project Gutenberg (Public Domain)",
    wordCountEstimate: 48000,
  };
  setCached(cacheKey, fallbackDetail, 5 * 60 * 1000);
  return fallbackDetail;
}

export async function fetchGutendexChapter(chapterSlug: string): Promise<ChapterContent | null> {
  const [novelSlug, partToken] = chapterSlug.split("--part-");
  const id = novelSlug.replace(/^gx-/, "");
  if (!/^\d+$/.test(id)) return null;
  const partNumber = Math.max(1, Math.min(4, Number(partToken || "1") || 1));

  const cacheKey = `gutendex:chapter:${novelSlug}:${partNumber}`;
  const cached = getCached<ChapterContent>(cacheKey);
  if (cached) return cached;

  const partTitles = [
    "Bagian 1 — Pembukaan & Bab Awal",
    "Bagian 2 — Perkembangan Cerita",
    "Bagian 3 — Konflik & Klimaks",
    "Bagian 4 — Resolusi & Penutup",
  ];

  let paragraphs: string[] = [];
  // Langsung ambil teks dari CDN Project Gutenberg (cepat), TANPA memanggil
  // gutendex.com/books/{id} terlebih dahulu yang sering hang di serverless.
  const directTxtUrl = `https://www.gutenberg.org/cache/epub/${id}/pg${id}.txt`;
  try {
    const res = await fetchWithRetry(directTxtUrl, {}, { timeoutMs: 5000, retries: 0 });
    if (res.ok) {
      const rawText = await res.text();
      const startMatch = rawText.match(/\*\*\*\s*START OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^*]*\*\*\*/i);
      const endMatch = rawText.match(/\*\*\*\s*END OF (?:THE|THIS) PROJECT GUTENBERG EBOOK[^*]*\*\*\*/i);
      const startIdx = startMatch && startMatch.index !== undefined ? startMatch.index + startMatch[0].length : 0;
      const endIdx = endMatch && endMatch.index !== undefined ? endMatch.index : rawText.length;
      const body = rawText.slice(startIdx, endIdx).trim();

      const allParagraphs = body
        .split(/\r?\n\r?\n+/)
        .map((p) => p.replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim())
        .filter((p) => p.length > 25);

      const chunkSize = Math.max(1, Math.ceil(allParagraphs.length / 4));
      const start = (partNumber - 1) * chunkSize;
      paragraphs = allParagraphs.slice(start, start + Math.min(chunkSize, 45));
    }
  } catch {
    paragraphs = [];
  }

  if (paragraphs.length === 0) {
    paragraphs = [
      `Maaf, teks lengkap untuk novel #${id} sedang tidak dapat diambil dari server Project Gutenberg saat ini.`,
      `Anda tetap dapat membaca edisi resminya secara gratis di Project Gutenberg melalui tautan sumber di bawah.`,
    ];
  }

  const chapter: ChapterContent = {
    novelSlug,
    novelTitle: `Novel #${id}`,
    chapterSlug: `${novelSlug}--part-${partNumber}`,
    title: partTitles[partNumber - 1] || `Bagian ${partNumber}`,
    content: paragraphs,
    prevSlug: partNumber > 1 ? `${novelSlug}--part-${partNumber - 1}` : null,
    nextSlug: partNumber < 4 ? `${novelSlug}--part-${partNumber + 1}` : null,
    source: "gutendex",
    sourceUrl: `https://www.gutenberg.org/ebooks/${id}`,
  };
  setCached(cacheKey, chapter, 15 * 60 * 1000);
  return chapter;
}
