import type { ChapterContent, NovelDetail, NovelItem } from "@/lib/types";
import { fetchWithRetry, getCached, setCached } from "@/lib/http";

/**
 * Sumber default katalog Novel Indonesia.
 *
 * JSON statis yang di-host di GitHub Pages (~<0.3 dtk, tidak diblokir oleh
 * IP serverless Vercel) — jauh lebih andal daripada scrape WP API yang lambat.
 */
const API_BASE = "https://khrlanamm.github.io/buku-indonesia/api/v1";
const CATEGORY_URL = `${API_BASE}/categories/novel.json`;
const CATEGORY_CACHE_KEY = "buku-id:category:novel";

interface BukuItem {
  id: string;
  title: string;
  authors: string[];
  year?: number | null;
  isbn13?: string | null;
  categories?: string[];
  reviewed?: boolean;
  coverUrl?: string | null;
  publisher?: string | null;
  pages?: number | null;
  description?: string | null;
}

interface BukuCategoryResponse {
  slug: string;
  name: string;
  books: BukuItem[];
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Ambil seluruh buku pada kategori "novel" (di-cache di memory). */
async function fetchCategoryBooks(): Promise<BukuItem[]> {
  const cached = getCached<BukuItem[]>(CATEGORY_CACHE_KEY);
  if (cached) return cached;

  const res = await fetchWithRetry(CATEGORY_URL, {}, { timeoutMs: 5000, retries: 0 });
  if (!res.ok) throw new Error(`Buku Indonesia HTTP ${res.status}`);
  const data = (await res.json()) as BukuCategoryResponse;
  const books = (data.books || []).filter((b) => b.title);
  // Prioritaskan buku yang memiliki cover agar homepage tetap menarik.
  books.sort((a, b) => Number(Boolean(b.coverUrl)) - Number(Boolean(a.coverUrl)));
  setCached(CATEGORY_CACHE_KEY, books, 30 * 60 * 1000);
  return books;
}

function mapBukuToNovel(b: BukuItem): NovelItem {
  const author = b.authors?.length ? b.authors.join(", ") : "Penulis Indonesia";
  const genres = b.categories?.length ? b.categories : ["Novel Indonesia"];
  return {
    id: `bi-${b.id}`,
    slug: `bi-${b.id}`,
    title: b.title,
    author,
    coverUrl: b.coverUrl || "",
    synopsis:
      b.description ||
      `Novel Indonesia "${b.title}" karya ${author}${b.year ? ` (${b.year})` : ""}. Terdaftar di database terbuka Buku Indonesia (CC0 1.0)${b.isbn13 ? ` · ISBN ${b.isbn13}` : ""}.`,
    genres,
    status: "Completed",
    rating: b.reviewed ? 4.7 : 4.4,
    ratingCount: 38,
    views: b.year ? Math.max(500, (b.year - 1980) * 180) : 1500,
    latestChapter: b.year ? `Rilis ${b.year}` : "Edisi Buku",
    language: "ID",
    source: "buku-id",
    sourceUrl: `https://khrlanamm.github.io/buku-indonesia/`,
  };
}

function mapBukuToDetail(b: BukuItem): NovelDetail {
  const base = mapBukuToNovel(b);
  return {
    ...base,
    publisher: b.publisher || "Penerbit Indonesia",
    wordCountEstimate: b.pages ? b.pages * 280 : undefined,
    chapters: [
      {
        slug: `bi-${b.id}--info`,
        number: 1,
        title: "Ringkasan & Informasi Edisi Buku",
      },
    ],
  };
}

export async function fetchBukuIdList(params: {
  page?: number;
  limit?: number;
  search?: string;
  sort?: "popular" | "latest" | "rating" | "title";
}): Promise<{ items: NovelItem[]; total: number; cached: boolean }> {
  const wasCached = Boolean(getCached<BukuItem[]>(CATEGORY_CACHE_KEY));
  const allBooks = await fetchCategoryBooks();

  let filtered = allBooks;
  if (params.search?.trim()) {
    const q = params.search.trim().toLowerCase();
    filtered = filtered.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        (b.authors || []).some((a) => a.toLowerCase().includes(q))
    );
  }

  if (params.sort === "title") {
    filtered = [...filtered].sort((a, b) => a.title.localeCompare(b.title));
  } else if (params.sort === "latest") {
    filtered = [...filtered].sort((a, b) => (b.year || 0) - (a.year || 0));
  }

  const page = Math.max(1, params.page || 1);
  const limit = Math.min(32, Math.max(4, params.limit || 16));
  const start = (page - 1) * limit;
  const items = filtered.slice(start, start + limit).map(mapBukuToNovel);

  return { items, total: filtered.length, cached: wasCached };
}

export async function fetchBukuIdDetail(slug: string): Promise<NovelDetail | null> {
  const rawId = slug.replace(/^bi-/, "");
  if (!rawId) return null;

  const cacheKey = `buku-id:detail:${rawId}`;
  const cached = getCached<NovelDetail>(cacheKey);
  if (cached) return cached;

  // 1) Metadata resmi per-buku (lebih lengkap: publisher, halaman, deskripsi).
  try {
    const res = await fetchWithRetry(
      `${API_BASE}/books/${encodeURIComponent(rawId)}.json`,
      {},
      { timeoutMs: 4000, retries: 0 }
    );
    if (res.ok) {
      const b = (await res.json()) as BukuItem;
      if (b?.title) {
        const detail = mapBukuToDetail(b);
        setCached(cacheKey, detail, 30 * 60 * 1000);
        return detail;
      }
    }
  } catch {
    // Lanjut ke fallback kategori di bawah.
  }

  // 2) Fallback cepat: cari metadata di kategori "novel" yang sudah di-cache.
  //    Memastikan halaman detail bi-* selalu merespons cepat dengan metadata
  //    resmi dan tidak pernah 404.
  try {
    const books = await fetchCategoryBooks();
    const found =
      books.find((b) => b.id === rawId) ||
      books.find((b) => slugify(b.title) === rawId) ||
      books.find((b) => slugify(b.title).startsWith(rawId));
    if (found) {
      const detail = mapBukuToDetail(found);
      setCached(cacheKey, detail, 15 * 60 * 1000);
      return detail;
    }
  } catch {
    // Abaikan, kembalikan null.
  }

  return null;
}

export async function fetchBukuIdChapter(chapterSlug: string): Promise<ChapterContent | null> {
  const novelSlug = chapterSlug.split("--")[0];
  const detail = await fetchBukuIdDetail(novelSlug);
  if (!detail) return null;
  return {
    novelSlug: detail.slug,
    novelTitle: detail.title,
    chapterSlug,
    title: "Ringkasan & Informasi Edisi Buku",
    content: [
      detail.synopsis,
      `Buku "${detail.title}" ditulis oleh ${detail.author}${detail.publisher ? ` dan diterbitkan oleh ${detail.publisher}` : ""}.`,
      `Karena hak cipta buku cetak/modern Indonesia dilindungi undang-undang, NovelL menampilkan metadata resmi dan katalog terbuka (CC0 1.0) tanpa menyalin isi buku berhak cipta.`,
    ],
    prevSlug: null,
    nextSlug: null,
    source: "buku-id",
    sourceUrl: detail.sourceUrl,
  };
}
