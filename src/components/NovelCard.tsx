"use client";

import Link from "next/link";
import { Bookmark, Heart, Star } from "lucide-react";
import type { NovelItem } from "@/lib/types";
import { useApp } from "./AppProvider";

export function NovelCard({ novel }: { novel: NovelItem }) {
  const { library, toggleBookmark, toggleFavorite } = useApp();
  const entry = library.find((i) => i.novelSlug === novel.slug);
  const isBookmarked = Boolean(entry?.isBookmarked);
  const isFavorite = Boolean(entry?.isFavorite);

  return (
    <article className="glass-card group relative flex flex-col overflow-hidden rounded-2xl">
      <Link href={`/novel/${encodeURIComponent(novel.slug)}`} className="block">
        <div className="relative aspect-[2/3] w-full overflow-hidden bg-slate-800/30">
          {novel.coverUrl ? (
            <img
              src={novel.coverUrl}
              alt={novel.title}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div
              className="flex h-full w-full flex-col items-center justify-center p-4 text-center"
              style={{
                background: "linear-gradient(145deg, rgba(2,132,199,0.35), rgba(99,102,241,0.45), rgba(15,23,42,0.85))",
              }}
            >
              <span className="text-3xl font-extrabold text-white/90 tracking-tight">
                {novel.title.slice(0, 1).toUpperCase()}
              </span>
              <span className="mt-2 line-clamp-3 text-xs font-semibold text-white/90">
                {novel.title}
              </span>
            </div>
          )}

          <div
            className="absolute inset-x-0 bottom-0 h-20"
            style={{
              background: "linear-gradient(to top, rgba(2,6,23,0.86), transparent)",
            }}
          />

          <div className="absolute left-2.5 top-2.5 flex items-center gap-1 rounded-full bg-black/55 px-2 py-0.5 text-[11px] font-semibold text-amber-300 backdrop-blur-md">
            <Star className="h-3 w-3 fill-amber-300" />
            {novel.rating.toFixed(1)}
          </div>

          <span className="absolute right-2.5 top-2.5 rounded-full bg-black/55 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-sky-200 backdrop-blur-md">
            {novel.source === "sakuranovel"
              ? "ID · Sakura"
              : novel.source === "noctua"
              ? "ID · Noctua"
              : novel.language}
          </span>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-3.5">
        <Link
          href={`/novel/${encodeURIComponent(novel.slug)}`}
          className="line-clamp-2 text-sm font-semibold leading-snug hover:underline"
        >
          {novel.title}
        </Link>
        <p className="mt-1 line-clamp-1 text-xs" style={{ color: "var(--text-muted)" }}>
          {novel.author}
        </p>

        <div className="mt-2.5 flex flex-wrap gap-1">
          {novel.genres.slice(0, 2).map((genre) => (
            <span
              key={genre}
              className="rounded-lg px-2 py-0.5 text-[10px] font-medium"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              {genre}
            </span>
          ))}
        </div>

        <div
          className="mt-auto flex items-center justify-between border-t pt-2.5 text-xs"
          style={{ borderColor: "var(--glass-border-subtle)", marginTop: "0.75rem" }}
        >
          <span className="truncate text-[11px]" style={{ color: "var(--text-muted)" }}>
            {novel.latestChapter || novel.status}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() =>
                toggleFavorite({
                  novelSlug: novel.slug,
                  novelTitle: novel.title,
                  coverUrl: novel.coverUrl,
                  author: novel.author,
                  source: novel.source,
                })
              }
              aria-label="Favorit"
              className="rounded-lg p-1.5 transition-colors hover:bg-white/10 cursor-pointer"
            >
              <Heart
                className="h-3.5 w-3.5"
                style={{
                  color: isFavorite ? "var(--danger)" : "var(--text-muted)",
                  fill: isFavorite ? "var(--danger)" : "none",
                }}
              />
            </button>
            <button
              onClick={() =>
                toggleBookmark({
                  novelSlug: novel.slug,
                  novelTitle: novel.title,
                  coverUrl: novel.coverUrl,
                  author: novel.author,
                  source: novel.source,
                })
              }
              aria-label="Bookmark"
              className="rounded-lg p-1.5 transition-colors hover:bg-white/10 cursor-pointer"
            >
              <Bookmark
                className="h-3.5 w-3.5"
                style={{
                  color: isBookmarked ? "var(--accent)" : "var(--text-muted)",
                  fill: isBookmarked ? "var(--accent)" : "none",
                }}
              />
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
