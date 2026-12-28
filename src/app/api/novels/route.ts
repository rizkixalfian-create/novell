import { NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/http";
import { getNovels } from "@/lib/novels";
import type { ApiResponse, NovelItem } from "@/lib/types";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).max(100).optional().default(1),
  limit: z.coerce.number().int().min(4).max(32).optional().default(16),
  q: z.string().max(120).optional(),
  genre: z.string().max(40).optional(),
  sort: z.enum(["popular", "latest", "rating", "title"]).optional().default("popular"),
  source: z.enum(["all", "buku-id", "sakuranovel", "noctua", "gutendex"]).optional().default("buku-id"),
});

export async function GET(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`novels:${ip}`, 90, 60_000);
  if (!rl.allowed) {
    const body: ApiResponse<NovelItem[]> = {
      success: false,
      data: [],
      error: { code: "RATE_LIMITED", message: "Terlalu banyak permintaan. Coba sebentar lagi." },
    };
    return NextResponse.json(body, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const parsed = querySchema.safeParse({
    page: searchParams.get("page") ?? undefined,
    limit: searchParams.get("limit") ?? undefined,
    q: searchParams.get("q") ?? undefined,
    genre: searchParams.get("genre") ?? undefined,
    sort: searchParams.get("sort") ?? undefined,
    source: searchParams.get("source") ?? undefined,
  });

  if (!parsed.success) {
    const body: ApiResponse<NovelItem[]> = {
      success: false,
      data: [],
      error: { code: "VALIDATION_ERROR", message: "Parameter query tidak valid." },
    };
    return NextResponse.json(body, { status: 400 });
  }

  try {
    const result = await getNovels({
      page: parsed.data.page,
      limit: parsed.data.limit,
      search: parsed.data.q,
      genre: parsed.data.genre,
      sort: parsed.data.sort,
      source: parsed.data.source,
    });

    const body: ApiResponse<NovelItem[]> = {
      success: true,
      data: result.items,
      meta: {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
        source: result.activeSources.join(",") || "none",
        cached: result.cached,
        timestamp: new Date().toISOString(),
      },
    };

    return NextResponse.json(body, {
      headers: {
        "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600",
        "X-RateLimit-Remaining": String(rl.remaining),
      },
    });
  } catch (err) {
    const body: ApiResponse<NovelItem[]> = {
      success: false,
      data: [],
      error: {
        code: "UPSTREAM_ERROR",
        message: err instanceof Error ? err.message : "Gagal memuat data novel dari sumber.",
      },
    };
    return NextResponse.json(body, { status: 502 });
  }
}
