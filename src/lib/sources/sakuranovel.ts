import * as cheerio from "cheerio";
import type { ChapterContent, ChapterSummary, NovelDetail, NovelItem } from "@/lib/types";
import { fetchWithRetry, getCached, setCached } from "@/lib/http";

const WP_BASE = "https://sakuranovel.id/wp-json/wp/v2";

interface WpSeri {
  id: number;
  count: number;
  description: string;
  link: string;
  name: string;
  slug: string;
}

interface WpPost {
  id: number;
  slug: string;
  date: string;
  link: string;
  title: { rendered: string };
  excerpt?: { rendered: string };
  content?: { rendered: string };
  seri?: number[];
}

function stripHtml(html: string): string {
  if (!html) return "";
  return cheerio.load(html).text().replace(/\s+/g, " ").trim();
}

function extractParagraphs(html: string): string[] {
  if (!html) return [];
  const $ = cheerio.load(html);
  $("script, style, ins, .ads, .code-block, .sharedaddy").remove();
  const paragraphs = $("p")
    .map((_, el) => $(el).text().replace(/\s+/g, " ").trim())
    .get()
    .filter((t) => t.length > 10);
  if (paragraphs.length > 0) return paragraphs;
  return $.text()
    .split(/\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 10);
}

export async function fetchSakuraList(params: {
  page?: number;
  limit?: number;
  search?: string;
  sort?: "popular" | "latest" | "rating" | "title";
}): Promise<{ items: NovelItem[]; total: number; cached: boolean }> {
  const page = Math.max(1, params.page || 1);
  const perPage = Math.min(24, Math.max(4, params.limit || 16));
  const orderby = params.sort === "title" ? "name" : "count";
  const order = params.sort === "title" ? "asc" : "desc";

  const qs = new URLSearchParams({
    page: String(page),
    per_page: String(perPage),
    orderby,
    order,
  });
  if (params.search?.trim()) qs.set("search", params.search.trim());

  const url = `${WP_BASE}/seri?${qs.toString()}`;
  const cacheKey = `sakura:list:${url}`;
  const cached = getCached<{ items: NovelItem[]; total: number }>(cacheKey);
  if (cached) return { ...cached, cached: true };

  const res = await fetchWithRetry(url, {}, { timeoutMs: 8000, retries: 1 });
  if (!res.ok) throw new Error(`Sakuranovel HTTP ${res.status}`);
  const totalHeader = Number(res.headers.get("x-wp-total") || "0");
  const rows = (await res.json()) as WpSeri[];

  const items: NovelItem[] = (rows || [])
    .filter((r) => r.count > 0)
    .map((r) => ({
      id: `sk-${r.id}`,
      slug: `sk-${r.id}`,
      title: stripHtml(r.name),
      author: "Sakuranovel ID",
      coverUrl: "",
      synopsis:
        stripHtml(r.description) ||
        `Novel berbahasa Indonesia dengan ${r.count} chapter tersedia untuk dibaca langsung di NovelL.`,
      genres: ["Bahasa Indonesia", "Web Novel"],
      status: "Ongoing",
      rating: r.count > 500 ? 4.8 : r.count > 100 ? 4.6 : 4.4,
      ratingCount: Math.max(25, Math.floor(r.count / 4)),
      views: r.count * 120,
      latestChapter: `${r.count} Chapter`,
      language: "ID",
      source: "sakuranovel",
      sourceUrl: r.link,
    }));

  const result = { items, total: totalHeader || items.length };
  setCached(cacheKey, result, 10 * 60 * 1000);
  return { ...result, cached: false };
}

export async function fetchSakuraDetail(slug: string): Promise<NovelDetail | null> {
  const id = slug.replace(/^sk-/, "");
  if (!/^\d+$/.test(id)) return null;

  const cacheKey = `sakura:detail:${id}`;
  const cached = getCached<NovelDetail>(cacheKey);
  if (cached) return cached;

  const [seriRes, postsRes] = await Promise.all([
    fetchWithRetry(`${WP_BASE}/seri/${id}`, {}, { timeoutMs: 7000, retries: 1 }),
    fetchWithRetry(
      `${WP_BASE}/posts?seri=${id}&per_page=50&orderby=date&order=asc`,
      {},
      { timeoutMs: 8000, retries: 1 }
    ),
  ]);

  if (!seriRes.ok) return null;
  const seri = (await seriRes.json()) as WpSeri;
  const posts = postsRes.ok ? ((await postsRes.json()) as WpPost[]) : [];

  const chapters: ChapterSummary[] = posts.map((p, idx) => ({
    slug: `sk-${p.id}`,
    number: idx + 1,
    title: stripHtml(p.title?.rendered || `Chapter ${idx + 1}`),
    url: p.link,
    releasedAt: p.date,
  }));

  const detail: NovelDetail = {
    id: `sk-${seri.id}`,
    slug: `sk-${seri.id}`,
    title: stripHtml(seri.name),
    author: "Sakuranovel ID",
    coverUrl: "",
    synopsis:
      stripHtml(seri.description) ||
      `Novel terjemahan Bahasa Indonesia "${stripHtml(seri.name)}" dengan total ${seri.count} chapter. Menampilkan ${chapters.length} chapter awal yang siap dibaca.`,
    genres: ["Bahasa Indonesia", "Web Novel"],
    status: "Ongoing",
    rating: seri.count > 500 ? 4.8 : 4.6,
    ratingCount: Math.max(25, Math.floor(seri.count / 4)),
    views: seri.count * 120,
    latestChapter: `${seri.count} Chapter`,
    language: "ID",
    source: "sakuranovel",
    sourceUrl: seri.link,
    chapters,
    publisher: "Sakuranovel.id (WordPress REST API)",
  };

  setCached(cacheKey, detail, 10 * 60 * 1000);
  return detail;
}

export async function fetchSakuraChapter(chapterSlug: string): Promise<ChapterContent | null> {
  const postId = chapterSlug.replace(/^sk-/, "");
  if (!/^\d+$/.test(postId)) return null;

  const cacheKey = `sakura:chapter:${postId}`;
  const cached = getCached<ChapterContent>(cacheKey);
  if (cached) return cached;

  const res = await fetchWithRetry(`${WP_BASE}/posts/${postId}`, {}, { timeoutMs: 8000, retries: 1 });
  if (!res.ok) return null;
  const post = (await res.json()) as WpPost;

  const seriId = post.seri?.[0];
  let prevSlug: string | null = null;
  let nextSlug: string | null = null;
  let novelTitle = "Sakuranovel ID";

  if (seriId) {
    try {
      const listRes = await fetchWithRetry(
        `${WP_BASE}/posts?seri=${seriId}&per_page=50&orderby=date&order=asc`,
        {},
        { timeoutMs: 6000, retries: 0 }
      );
      if (listRes.ok) {
        const list = (await listRes.json()) as WpPost[];
        const idx = list.findIndex((p) => p.id === post.id);
        if (idx > 0) prevSlug = `sk-${list[idx - 1].id}`;
        if (idx >= 0 && idx < list.length - 1) nextSlug = `sk-${list[idx + 1].id}`;
      }
    } catch {
      // Non-fatal
    }
  }

  const content = extractParagraphs(post.content?.rendered || "");
  const chapter: ChapterContent = {
    novelSlug: seriId ? `sk-${seriId}` : `sk-${postId}`,
    novelTitle,
    chapterSlug: `sk-${post.id}`,
    title: stripHtml(post.title?.rendered || `Chapter ${post.id}`),
    content: content.length ? content : ["Konten chapter sedang tidak tersedia."],
    prevSlug,
    nextSlug,
    source: "sakuranovel",
    sourceUrl: post.link,
  };

  setCached(cacheKey, chapter, 15 * 60 * 1000);
  return chapter;
}
