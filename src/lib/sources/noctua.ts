import * as cheerio from "cheerio";
import type { ChapterContent, ChapterSummary, NovelDetail, NovelItem } from "@/lib/types";
import { fetchWithRetry, getCached, setCached } from "@/lib/http";

const DEFAULT_SOURCE = process.env.NOVEL_SCRAPER_SOURCE || "https://bacalightnovel.co";
const EXTERNAL_API_BASE = process.env.NOVEL_API_BASE_URL?.replace(/\/+$/, "") || "";

function safeSlugFromUrl(href: string): string {
  try {
    const u = new URL(href, DEFAULT_SOURCE);
    const parts = u.pathname.split("/").filter(Boolean);
    return parts[parts.length - 1] || "";
  } catch {
    return href.replace(/[^a-zA-Z0-9\-]/g, "");
  }
}

export async function fetchNoctuaList(
  category: "terbaru" | "rekomendasi" | "pilihan-editor" = "terbaru",
  search?: string
): Promise<{ items: NovelItem[]; cached: boolean }> {
  const cacheKey = `noctua:${category}:${search || ""}`;
  const cached = getCached<NovelItem[]>(cacheKey);
  if (cached) return { items: cached, cached: true };

  // Mode 1: If user deploys the Flask NoctuaNovel API externally
  if (EXTERNAL_API_BASE) {
    try {
      const endpoint = search
        ? `${EXTERNAL_API_BASE}/api/search?q=${encodeURIComponent(search)}`
        : `${EXTERNAL_API_BASE}/api/${category}`;
      const res = await fetchWithRetry(endpoint, {}, { timeoutMs: 7000, retries: 1 });
      if (res.ok) {
        const json = await res.json();
        const rawList = Array.isArray(json) ? json : json.data || json.results || [];
        const items: NovelItem[] = rawList
          .slice(0, 20)
          .map((row: Record<string, string>, idx: number) => ({
            id: `nc-${row.slug || idx}`,
            slug: `nc-${row.slug || safeSlugFromUrl(row.url || row.link || "")}`,
            title: String(row.title || row.judul || "Untitled"),
            author: String(row.author || row.penulis || "Unknown Author"),
            coverUrl: String(row.cover || row.image || row.thumbnail || ""),
            synopsis: String(row.synopsis || row.sinopsis || "Sumber: NoctuaNovel API."),
            genres: Array.isArray(row.genres)
              ? row.genres.map(String)
              : ["Light Novel"],
            status: "Ongoing" as const,
            rating: Number(row.rating) || 4.5,
            ratingCount: 18,
            views: 0,
            latestChapter: row.latest_chapter || row.chapter || undefined,
            language: "ID",
            source: "noctua" as const,
            sourceUrl: row.url || `${DEFAULT_SOURCE}/series/${row.slug || ""}`,
          }))
          .filter((i: NovelItem) => i.title && i.coverUrl);
        if (items.length > 0) {
          setCached(cacheKey, items, 5 * 60 * 1000);
          return { items, cached: false };
        }
      }
    } catch {
      // Fall through to direct scrape attempt
    }
  }

  // Mode 2: Lightweight direct HTML scrape inspired by SahrulRamadhanHardiansyah/novel-api
  try {
    const targetUrl = search
      ? `${DEFAULT_SOURCE}/?s=${encodeURIComponent(search)}`
      : `${DEFAULT_SOURCE}/`;
    const res = await fetchWithRetry(targetUrl, {}, { timeoutMs: 6500, retries: 0 });
    if (!res.ok) return { items: [], cached: false };
    const html = await res.text();
    const $ = cheerio.load(html);
    const items: NovelItem[] = [];
    const seen = new Set<string>();

    $("article, .bs, .listupd .utao, .series-card").each((_, el) => {
      if (items.length >= 16) return;
      const anchor = $(el).find("a").first();
      const href = anchor.attr("href") || "";
      const slug = safeSlugFromUrl(href);
      const title = (
        anchor.attr("title") ||
        $(el).find(".tt, h2, h3, .title").first().text() ||
        ""
      ).trim();
      const img = $(el).find("img").first();
      const coverUrl = img.attr("data-src") || img.attr("src") || "";

      if (!slug || !title || !coverUrl || seen.has(slug)) return;
      seen.add(slug);

      const latestChapter = $(el).find(".epxs, .chapter, .latest").first().text().trim();
      items.push({
        id: `nc-${slug}`,
        slug: `nc-${slug}`,
        title,
        author: "Light Novel Author",
        coverUrl,
        synopsis: `Light novel terjemahan dari sumber bacalightnovel.co (adaptasi NoctuaNovel).`,
        genres: ["Light Novel", "Fantasy"],
        status: "Ongoing",
        rating: 4.6,
        ratingCount: 24,
        views: 1200,
        latestChapter: latestChapter || undefined,
        language: "ID",
        source: "noctua",
        sourceUrl: href.startsWith("http") ? href : `${DEFAULT_SOURCE}${href}`,
      });
    });

    if (items.length > 0) setCached(cacheKey, items, 5 * 60 * 1000);
    return { items, cached: false };
  } catch {
    return { items: [], cached: false };
  }
}

export async function fetchNoctuaDetail(slug: string): Promise<NovelDetail | null> {
  const rawSlug = slug.replace(/^nc-/, "");
  if (!rawSlug) return null;

  const cacheKey = `noctua:detail:${rawSlug}`;
  const cached = getCached<NovelDetail>(cacheKey);
  if (cached) return cached;

  if (EXTERNAL_API_BASE) {
    try {
      const res = await fetchWithRetry(
        `${EXTERNAL_API_BASE}/api/novel/${encodeURIComponent(rawSlug)}`,
        {},
        { timeoutMs: 7000, retries: 1 }
      );
      if (res.ok) {
        const d = await res.json();
        const chapters: ChapterSummary[] = (d.chapters || []).map(
          (ch: Record<string, string>, idx: number) => ({
            slug: `nc-${ch.slug || safeSlugFromUrl(ch.url || "")}`,
            number: idx + 1,
            title: ch.title || `Chapter ${idx + 1}`,
            url: ch.url,
          })
        );
        const detail: NovelDetail = {
          id: `nc-${rawSlug}`,
          slug: `nc-${rawSlug}`,
          title: d.title || rawSlug,
          author: d.author || "Unknown Author",
          coverUrl: d.cover || d.image || "",
          synopsis: d.synopsis || d.sinopsis || "",
          genres: Array.isArray(d.genres) ? d.genres : ["Light Novel"],
          status: d.status?.toLowerCase().includes("comp") ? "Completed" : "Ongoing",
          rating: Number(d.rating) || 4.5,
          ratingCount: 30,
          views: 2500,
          language: "ID",
          source: "noctua",
          sourceUrl: d.url || `${DEFAULT_SOURCE}/series/${rawSlug}/`,
          chapters,
        };
        setCached(cacheKey, detail, 10 * 60 * 1000);
        return detail;
      }
    } catch {
      // fall through
    }
  }

  // Mode 2: Direct HTML scrape fallback from bacalightnovel.co
  try {
    const res = await fetchWithRetry(
      `${DEFAULT_SOURCE}/series/${encodeURIComponent(rawSlug)}/`,
      {},
      { timeoutMs: 8000, retries: 1 }
    );
    if (!res.ok) return null;
    const html = await res.text();
    const $ = cheerio.load(html);

    const title = ($("h1.entry-title, h1").first().text() || rawSlug).trim();
    const coverUrl =
      $(".thumb img, .summary_image img, img.wp-post-image").first().attr("data-src") ||
      $(".thumb img, .summary_image img, img.wp-post-image").first().attr("src") ||
      "";
    const synopsis =
      $(".entry-content p, .summary__content p, .sinopsis p")
        .map((_, el) => $(el).text().trim())
        .get()
        .filter((t) => t.length > 20)
        .join("\n\n") ||
      `Light novel "${title}" dari sumber bacalightnovel.co.`;
    const genres = $(".genxed a, .mgen a, .genres-content a")
      .map((_, el) => $(el).text().trim())
      .get()
      .filter(Boolean);
    const chapters: ChapterSummary[] = [];
    const seenCh = new Set<string>();
    $(".eplister li a, .eph-num a, .wp-manga-chapter a").each((idx, el) => {
      const href = $(el).attr("href") || "";
      const chSlug = safeSlugFromUrl(href);
      const chTitle = ($(el).find(".epl-title, .chapternum").text() || $(el).text() || "").trim();
      if (!chSlug || seenCh.has(chSlug)) return;
      seenCh.add(chSlug);
      chapters.push({
        slug: `nc-${chSlug}`,
        number: idx + 1,
        title: chTitle || `Chapter ${idx + 1}`,
        url: href.startsWith("http") ? href : `${DEFAULT_SOURCE}${href}`,
      });
    });

    const detail: NovelDetail = {
      id: `nc-${rawSlug}`,
      slug: `nc-${rawSlug}`,
      title,
      author: "Light Novel Author",
      coverUrl,
      synopsis,
      genres: genres.length ? genres.slice(0, 5) : ["Light Novel"],
      status: "Ongoing",
      rating: 4.6,
      ratingCount: 24,
      views: 1800,
      language: "ID",
      source: "noctua",
      sourceUrl: `${DEFAULT_SOURCE}/series/${rawSlug}/`,
      chapters: chapters.length
        ? chapters
        : [{ slug: `nc-${rawSlug}`, number: 1, title: "Baca di Sumber Asli", url: `${DEFAULT_SOURCE}/series/${rawSlug}/` }],
    };
    setCached(cacheKey, detail, 10 * 60 * 1000);
    return detail;
  } catch {
    return null;
  }
}

export async function fetchNoctuaChapter(chapterSlug: string): Promise<ChapterContent | null> {
  const rawSlug = chapterSlug.replace(/^nc-/, "");
  if (!rawSlug || !EXTERNAL_API_BASE) return null;

  try {
    const res = await fetchWithRetry(
      `${EXTERNAL_API_BASE}/api/chapter/${encodeURIComponent(rawSlug)}`,
      {},
      { timeoutMs: 8000, retries: 1 }
    );
    if (!res.ok) return null;
    const d = await res.json();
    const rawContent = Array.isArray(d.content)
      ? d.content
      : String(d.content || "")
          .split(/\n+/)
          .map((s) => s.trim())
          .filter(Boolean);
    return {
      novelSlug: `nc-${d.novel_slug || rawSlug}`,
      novelTitle: d.novel_title || "NoctuaNovel",
      chapterSlug,
      title: d.title || rawSlug,
      content: rawContent,
      prevSlug: d.prev_slug ? `nc-${d.prev_slug}` : null,
      nextSlug: d.next_slug ? `nc-${d.next_slug}` : null,
      source: "noctua",
      sourceUrl: d.url,
    };
  } catch {
    return null;
  }
}
