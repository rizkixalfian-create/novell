"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  BookOpen,
  ExternalLink,
  Heart,
  MessageSquare,
  RefreshCw,
  Send,
  Star,
} from "lucide-react";
import type { ApiResponse, NovelDetail } from "@/lib/types";
import { useApp } from "@/components/AppProvider";

export default function NovelDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = decodeURIComponent(params.slug || "");
  const { library, toggleBookmark, toggleFavorite, comments, addComment } = useApp();

  const [novel, setNovel] = useState<NovelDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [commentBody, setCommentBody] = useState("");
  const [commentRating, setCommentRating] = useState(5);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      setError("Novel tidak ditemukan.");
      return;
    }

    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10_000);

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/novels/${encodeURIComponent(slug)}`, {
          signal: controller.signal,
        });
        const json = (await res.json()) as ApiResponse<NovelDetail | null>;
        if (!active) return;
        if (!json.success || !json.data) {
          setError(json.error?.message || "Novel tidak ditemukan.");
        } else {
          setNovel(json.data);
        }
      } catch {
        if (!active) return;
        setError(
          controller.signal.aborted
            ? "Waktu permintaan habis (10 detik). Silakan coba lagi."
            : "Gagal memuat detail novel."
        );
      } finally {
        if (active) {
          clearTimeout(timer);
          setLoading(false);
        }
      }
    }
    load();
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [slug, reloadKey]);

  if (loading) {
    return (
      <div className="glass-strong rounded-3xl p-8 space-y-6">
        <div className="flex flex-col md:flex-row gap-8">
          <div className="skeleton aspect-[2/3] w-48 shrink-0 rounded-2xl" />
          <div className="flex-1 space-y-4">
            <div className="skeleton h-8 w-3/4 rounded-lg" />
            <div className="skeleton h-4 w-1/3 rounded-lg" />
            <div className="skeleton h-24 w-full rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !novel) {
    return (
      <div className="glass rounded-3xl p-12 text-center space-y-4">
        <p className="text-lg font-semibold" style={{ color: "var(--danger)" }}>
          {error || "Novel tidak ditemukan."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            onClick={() => setReloadKey((k) => k + 1)}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold cursor-pointer"
            style={{ background: "var(--accent)", color: "var(--accent-text)" }}
          >
            <RefreshCw className="h-4 w-4" /> Coba Lagi
          </button>
          <Link
            href="/explore"
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium glass-subtle"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali ke Jelajahi
          </Link>
        </div>
      </div>
    );
  }

  const libEntry = library.find((i) => i.novelSlug === novel.slug);
  const novelComments = comments[novel.slug] || [];
  const firstChapter = novel.chapters[0];

  function handleSubmitComment(e: React.FormEvent) {
    e.preventDefault();
    if (!novel || !commentBody.trim()) return;
    addComment(novel.slug, commentRating, commentBody);
    setCommentBody("");
  }

  return (
    <div className="space-y-8 py-4">
      <Link
        href="/explore"
        className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline"
        style={{ color: "var(--text-secondary)" }}
      >
        <ArrowLeft className="h-4 w-4" /> Kembali
      </Link>

      {/* Main Info Card */}
      <section className="glass-strong rounded-3xl p-6 md:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:gap-8">
          <div className="mx-auto w-48 shrink-0 md:mx-0 md:w-56">
            <div className="overflow-hidden rounded-2xl shadow-xl aspect-[2/3] bg-slate-800/30">
              <img src={novel.coverUrl} alt={novel.title} className="h-full w-full object-cover" />
            </div>
          </div>

          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
              >
                {novel.status}
              </span>
              <span className="glass-subtle rounded-full px-3 py-1 text-xs font-medium uppercase">
                {novel.source} · {novel.language}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-400">
                <Star className="h-3.5 w-3.5 fill-amber-400" />
                {novel.rating.toFixed(1)} ({novel.ratingCount})
              </span>
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{novel.title}</h1>
            <p className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
              Oleh <span style={{ color: "var(--text)" }}>{novel.author}</span>
            </p>

            <div className="flex flex-wrap gap-1.5">
              {novel.genres.map((g) => (
                <Link
                  key={g}
                  href={`/explore?genre=${encodeURIComponent(g)}`}
                  className="glass-subtle rounded-lg px-2.5 py-1 text-xs font-medium hover:underline"
                >
                  {g}
                </Link>
              ))}
            </div>

            <p className="text-sm leading-relaxed" style={{ color: "var(--text-secondary)" }}>
              {novel.synopsis}
            </p>

            <div className="flex flex-wrap gap-3 pt-2">
              {firstChapter && (
                <Link
                  href={`/read/${encodeURIComponent(
                    libEntry?.lastChapterSlug || firstChapter.slug
                  )}`}
                  className="inline-flex items-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold transition-transform hover:scale-[1.02]"
                  style={{ background: "var(--accent)", color: "var(--accent-text)" }}
                >
                  <BookOpen className="h-4 w-4" />
                  {libEntry?.lastChapterSlug ? "Lanjut Membaca" : "Mulai Baca"}
                </Link>
              )}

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
                className="glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium cursor-pointer"
              >
                <Bookmark
                  className="h-4 w-4"
                  style={{
                    color: libEntry?.isBookmarked ? "var(--accent)" : "var(--text)",
                    fill: libEntry?.isBookmarked ? "var(--accent)" : "none",
                  }}
                />
                {libEntry?.isBookmarked ? "Tersimpan" : "Bookmark"}
              </button>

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
                className="glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium cursor-pointer"
              >
                <Heart
                  className="h-4 w-4"
                  style={{
                    color: libEntry?.isFavorite ? "var(--danger)" : "var(--text)",
                    fill: libEntry?.isFavorite ? "var(--danger)" : "none",
                  }}
                />
                Favorit
              </button>

              {novel.sourceUrl && (
                <a
                  href={novel.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="glass-subtle inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium"
                >
                  <ExternalLink className="h-4 w-4" />
                  Sumber Asli
                </a>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Chapter List */}
      <section className="glass rounded-3xl p-6 space-y-4">
        <h2 className="text-lg font-bold">Daftar Chapter ({novel.chapters.length})</h2>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {novel.chapters.map((ch) => (
            <Link
              key={ch.slug}
              href={`/read/${encodeURIComponent(ch.slug)}`}
              className="glass-subtle flex items-center justify-between rounded-2xl px-4 py-3 text-sm transition-all hover:translate-x-1"
            >
              <span className="truncate font-medium">{ch.title}</span>
              <span className="text-xs shrink-0 ml-2" style={{ color: "var(--accent)" }}>
                Baca →
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* Ratings & Comments */}
      <section className="glass rounded-3xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-5 w-5" style={{ color: "var(--accent)" }} />
          <h2 className="text-lg font-bold">Rating &amp; Komentar ({novelComments.length})</h2>
        </div>

        <form onSubmit={handleSubmitComment} className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>
              Penilaian Anda:
            </span>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setCommentRating(star)}
                className="cursor-pointer"
                aria-label={`${star} bintang`}
              >
                <Star
                  className="h-4 w-4"
                  style={{
                    color: star <= commentRating ? "#fbbf24" : "var(--text-muted)",
                    fill: star <= commentRating ? "#fbbf24" : "none",
                  }}
                />
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder="Tulis pendapat atau ulasan Anda tentang novel ini..."
            className="glass-subtle w-full rounded-2xl p-3.5 text-sm outline-none resize-none"
          />

          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
            style={{ background: "var(--accent)", color: "var(--accent-text)" }}
          >
            <Send className="h-4 w-4" /> Kirim Ulasan
          </button>
        </form>

        {novelComments.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Belum ada komentar. Jadilah yang pertama mengulas novel ini!
          </p>
        ) : (
          <div className="space-y-3">
            {novelComments.map((c) => (
              <div key={c.id} className="glass-subtle rounded-2xl p-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold">{c.authorName}</span>
                  <span className="text-amber-400">{"★".repeat(c.rating)}</span>
                </div>
                <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
                  {c.body}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
