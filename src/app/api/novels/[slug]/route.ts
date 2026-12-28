import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp, sanitizeSlug } from "@/lib/http";
import { getNovelDetail } from "@/lib/novels";
import type { ApiResponse, NovelDetail } from "@/lib/types";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`novel-detail:${ip}`, 90, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      {
        success: false,
        data: null,
        error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan." },
      } satisfies ApiResponse<NovelDetail | null>,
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
        error: { code: "INVALID_SLUG", message: "Slug novel tidak valid." },
      } satisfies ApiResponse<NovelDetail | null>,
      { status: 400 }
    );
  }

  try {
    const detail = await getNovelDetail(cleanSlug);
    if (!detail) {
      return NextResponse.json(
        {
          success: false,
          data: null,
          error: { code: "NOT_FOUND", message: "Novel tidak ditemukan." },
        } satisfies ApiResponse<NovelDetail | null>,
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        data: detail,
        meta: {
          source: detail.source,
          timestamp: new Date().toISOString(),
        },
      } satisfies ApiResponse<NovelDetail>,
      {
        headers: {
          "Cache-Control": "public, s-maxage=600, stale-while-revalidate=1200",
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
          message: err instanceof Error ? err.message : "Gagal memuat detail novel.",
        },
      } satisfies ApiResponse<NovelDetail | null>,
      { status: 502 }
    );
  }
}
