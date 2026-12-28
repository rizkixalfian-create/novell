import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, sanitizeSlug } from "@/lib/http";
import { getChapterContent } from "@/lib/novels";
import type { ApiResponse, ChapterContent } from "@/lib/types";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`chapter:${ip}`, 90, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan." },
      } satisfies ApiResponse<ChapterContent | null>,
      { status: 429 }
    );
  }

  const { slug } = await context.params;
  const cleanSlug = sanitizeSlug(slug);
  if (!cleanSlug) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: { code: "INVALID_SLUG", message: "Slug chapter tidak valid." },
      } satisfies ApiResponse<ChapterContent | null>,
      { status: 400 }
    );
  }

  try {
    const chapter = await getChapterContent(cleanSlug);
    if (!chapter) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: { code: "NOT_FOUND", message: "Chapter tidak ditemukan." },
        } satisfies ApiResponse<ChapterContent | null>,
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: chapter,
        meta: {
          source: chapter.source,
          timestamp: new Date().toISOString(),
        },
      } satisfies ApiResponse<ChapterContent>,
      {
        headers: {
          "Cache-Control": "public, s-maxage=900, stale-while-revalidate=1800",
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: {
          code: "UPSTREAM_ERROR",
          message: err instanceof Error ? err.message : "Gagal memuat konten chapter.",
        },
      } satisfies ApiResponse<ChapterContent | null>,
      { status: 502 }
    );
  }
}
