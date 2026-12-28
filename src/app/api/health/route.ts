import { NextResponse } from "next/server";
import { REPO_AUDIT_LIST } from "@/lib/audit";
import { isSupabaseConfigured } from "@/lib/supabase";

export async function GET() {
  return NextResponse.json({
    success: true,
    data: {
      app: "NovelL",
      version: "1.0.0",
      status: "ok",
      runtime: "vercel-serverless-compatible",
      sources: {
        gutendex: "active (https://gutendex.com/books)",
        noctua: process.env.NOVEL_API_BASE_URL
          ? `proxy (${process.env.NOVEL_API_BASE_URL})`
          : "direct-scrape-fallback (bacalightnovel.co)",
      },
      database: isSupabaseConfigured ? "supabase-connected" : "local-sync-fallback",
      aiService: process.env.AI_RWKV_API_URL
        ? "external-gpu-configured"
        : "decoupled (optional external GPU worker)",
      repoAudit: REPO_AUDIT_LIST,
      timestamp: new Date().toISOString(),
    },
  });
}
