import type { ChapterContent, NovelDetail, NovelItem } from "@/lib/types";
import { fetchBukuIdChapter, fetchBukuIdDetail, fetchBukuIdList } from "./sources/buku-indonesia";
import { fetchGutendexChapter, fetchGutendexDetail, fetchGutendexList } from "./sources/gutendex";
import { fetchNoctuaChapter, fetchNoctuaDetail, fetchNoctuaList } from "./sources/noctua";
import { fetchSakuraChapter, fetchSakuraDetail, fetchSakuraList } from "./sources/sakuranovel";

export interface NovelQuery {
  page?: number;
  limit?: number;
  search?: string;
  genre?: string;
  sort?: "popular" | "latest" | "rating" | "title";
  source?: "all" | "buku-id" | "sakuranovel" | "noctua" | "gutendex";
}

export async function getNovels(query: NovelQuery = {}): Promise<{
  items: NovelItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  activeSources: string[];
  cached: boolean;
}> {
  const page = Math.max(1, query.page || 1);
  const limit = Math.min(32, Math.max(4, query.limit || 16));
  const sourceFilter = query.source || "buku-id";
  const activeSources: string[] = [];
  let combined: NovelItem[] = [];
  let total = 0;
  const cacheFlags: boolean[] = [];

  const track = (source: string, res: { items: NovelItem[]; total?: number; cached: boolean }) => {
    cacheFlags.push(res.cached);
    if (res.items.length > 0) {
      activeSources.push(source);
      combined.push(...res.items);
      total += res.total ?? res.items.length;
    }
  };

  const promises: Promise<void>[] = [];

  if (sourceFilter === "all" || sourceFilter === "buku-id") {
    promises.push(
      fetchBukuIdList({ page, limit, search: query.search, sort: query.sort })
        .then((res) => track("buku-id", res))
        .catch(() => {
          cacheFlags.push(false);
        })
    );
  }

  if (sourceFilter === "all" || sourceFilter === "sakuranovel") {
    promises.push(
      fetchSakuraList({
        page,
        limit,
        search: query.search,
        sort: query.sort,
      })
        .then((res) => track("sakuranovel", res))
        .catch(() => {
          cacheFlags.push(false);
        })
    );
  }

  if (sourceFilter === "all" || sourceFilter === "noctua") {
    promises.push(
      fetchNoctuaList("terbaru", query.search)
        .then((res) => track("noctua", res))
        .catch(() => {
          cacheFlags.push(false);
        })
    );
  }

  if (sourceFilter === "all" || sourceFilter === "gutendex") {
    promises.push(
      fetchGutendexList({
        page,
        search: query.search,
        topic: query.genre && query.genre !== "all" ? query.genre : undefined,
        sort: query.sort === "title" ? "ascending" : "popular",
      })
        .then((res) => track("gutendex", res))
        .catch(() => {
          cacheFlags.push(false);
        })
    );
  }

  await Promise.all(promises);

  // Safety net: jika sumber default (buku-id) gagal atau tidak menghasilkan
  // data, jatuhkan ke Project Gutenberg dengan timeout singkat agar katalog
  // utama tidak pernah kosong.
  if (combined.length === 0 && sourceFilter === "buku-id") {
    try {
      const res = await fetchGutendexList({
        page,
        search: query.search,
        sort: query.sort === "title" ? "ascending" : "popular",
      });
      track("gutendex", res);
    } catch {
      cacheFlags.push(false);
    }
  }

  const cached = cacheFlags.length > 0 && cacheFlags.every(Boolean);

  // Filter by genre if requested and not already filtered
  if (query.genre && query.genre !== "all") {
    const g = query.genre.toLowerCase();
    const filtered = combined.filter((item) =>
      item.genres.some((genre) => genre.toLowerCase().includes(g))
    );
    if (filtered.length > 0) combined = filtered;
  }

  // Sort consistently
  if (query.sort === "rating") {
    combined.sort((a, b) => b.rating - a.rating);
  } else if (query.sort === "title") {
    combined.sort((a, b) => a.title.localeCompare(b.title));
  } else if (query.sort === "popular") {
    combined.sort((a, b) => b.views - a.views);
  }

  const sliced = combined.slice(0, limit);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return {
    items: sliced,
    total,
    page,
    limit,
    totalPages,
    activeSources,
    cached,
  };
}

export async function getNovelDetail(slug: string): Promise<NovelDetail | null> {
  if (slug.startsWith("bi-")) return fetchBukuIdDetail(slug);
  if (slug.startsWith("sk-")) return fetchSakuraDetail(slug);
  if (slug.startsWith("gx-")) return fetchGutendexDetail(slug);
  if (slug.startsWith("nc-")) return fetchNoctuaDetail(slug);
  const gx = await fetchGutendexDetail(`gx-${slug}`);
  if (gx) return gx;
  return fetchNoctuaDetail(`nc-${slug}`);
}

export async function getChapterContent(chapterSlug: string): Promise<ChapterContent | null> {
  if (chapterSlug.startsWith("bi-")) return fetchBukuIdChapter(chapterSlug);
  if (chapterSlug.startsWith("sk-")) return fetchSakuraChapter(chapterSlug);
  if (chapterSlug.startsWith("gx-")) return fetchGutendexChapter(chapterSlug);
  if (chapterSlug.startsWith("nc-")) return fetchNoctuaChapter(chapterSlug);
  return null;
}
