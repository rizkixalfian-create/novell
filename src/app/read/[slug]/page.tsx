"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  RefreshCw,
  Settings2,
} from "lucide-react";
import type { ApiResponse, ChapterContent } from "@/lib/types";
import { useApp } from "@/components/AppProvider";

const MAX_WIDTH_MAP = {
  narrow: "max-w-xl",
  medium: "max-w-3xl",
  wide: "max-w-5xl",
};

const FETCH_TIMEOUT_MS = 10_000;

export default function ReaderPage() {
  const params = useParams<{ slug: string }>();
  const chapterSlug = decodeURIComponent(params.slug || "");
  const { readerSettings, updateReaderSettings, updateProgress } = useApp();

  const [chapter, setChapter] = useState<ChapterContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showSettings, setShowSettings] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  // Fetch chapter dengan AbortController: loading tidak pernah menggantung
  // selamanya. Dependency effect hanya chapterSlug + reloadKey (bersih).
  useEffect(() => {
    if (!chapterSlug) {
      setLoading(false);
      setError("Chapter tidak ditemukan.");
      return;
    }

    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    setLoading(true);
    setError(null);

    (async () => {
      try {
        const res = await fetch(`/api/chapters/${encodeURIComponent(chapterSlug)}`, {
          signal: controller.signal,
        });
        const json = (await res.json()) as ApiResponse<ChapterContent | null>;
        if (!active) return;
        if (!json.success || !json.data) {
          setError(json.error?.message || "Gagal memuat chapter.");
        } else {
          setChapter(json.data);
        }
      } catch (err) {
        if (!active) return;
        setError(
          controller.signal.aborted
            ? "Waktu permintaan habis (10 detik). Silakan coba lagi."
            : "Gagal menghubungi server reader."
        );
      } finally {
        if (active) {
          clearTimeout(timer);
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [chapterSlug, reloadKey]);

  // Simpan progress hanya sekali per chapter. Ref guard memastikan
  // updateProgress (meski stabil) tidak memicu fetch ulang / re-render loop.
  const lastProgressRef = useRef<string | null>(null);
  useEffect(() => {
    if (!chapter) return;
    const key = `${chapter.novelSlug}:${chapter.chapterSlug}`;
    if (lastProgressRef.current === key) return;
    lastProgressRef.current = key;

    const gutenbergId = chapter.novelSlug.startsWith("gx-")
      ? chapter.novelSlug.replace(/^gx-/, "")
      : "";
    updateProgress(chapter.novelSlug, {
      novelTitle: chapter.novelTitle,
      coverUrl: gutenbergId
        ? `https://www.gutenberg.org/cache/epub/${gutenbergId}/pg${gutenbergId}.cover.medium.jpg`
        : "",
      author: chapter.source === "gutendex" ? "Project Gutenberg" : "Novel Indonesia",
      source: chapter.source,
      lastChapterSlug: chapter.chapterSlug,
      lastChapterTitle: chapter.title,
      progressPercent: chapter.nextSlug ? 45 : 100,
    });
  }, [chapter, updateProgress]);

  const fontClass =
    readerSettings.fontFamily === "serif"
      ? "reader-serif"
      : readerSettings.fontFamily === "mono"
      ? "reader-mono"
      : "reader-sans";

  return (
    <div className={`mx-auto space-y-6 py-4 ${MAX_WIDTH_MAP[readerSettings.maxWidth]}`}>
      {/* Sticky Reader Toolbar */}
      <div className="glass-strong sticky top-[76px] z-30 flex items-center justify-between gap-2 rounded-2xl px-4 py-2.5">
        <Link
          href={chapter ? `/novel/${encodeURIComponent(chapter.novelSlug)}` : "/explore"}
          className="inline-flex items-center gap-1.5 text-sm font-medium hover:underline truncate"
        >
          <ArrowLeft className="h-4 w-4 shrink-0" />
          <span className="truncate">{chapter?.novelTitle || "Kembali"}</span>
        </Link>

        <button
          onClick={() => setShowSettings((v) => !v)}
          className="glass-subtle inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold cursor-pointer"
        >
          <Settings2 className="h-4 w-4" style={{ color: "var(--accent)" }} />
          Tampilan
        </button>
      </div>

      {/* Reader Settings Drawer */}
      {showSettings && (
        <div className="glass-strong rounded-3xl p-5 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                Ukuran Font: {readerSettings.fontSize}px
              </label>
              <input
                type="range"
                min={14}
                max={28}
                value={readerSettings.fontSize}
                onChange={(e) => updateReaderSettings({ fontSize: Number(e.target.value) })}
                className="w-full accent-sky-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                Line Height: {readerSettings.lineHeight}
              </label>
              <input
                type="range"
                min={1.4}
                max={2.4}
                step={0.1}
                value={readerSettings.lineHeight}
                onChange={(e) => updateReaderSettings({ lineHeight: Number(e.target.value) })}
                className="w-full accent-sky-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4">
            <div className="space-y-1.5">
              <span className="block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                Jenis Font
              </span>
              <div className="flex gap-1.5">
                {(["serif", "sans", "mono"] as const).map((f) => (
                  <button
                    key={f}
                    onClick={() => updateReaderSettings({ fontFamily: f })}
                    className="rounded-xl px-3 py-1.5 text-xs font-medium capitalize cursor-pointer"
                    style={{
                      background:
                        readerSettings.fontFamily === f ? "var(--accent)" : "var(--glass-bg)",
                      color:
                        readerSettings.fontFamily === f ? "var(--accent-text)" : "var(--text)",
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
                Lebar Bacaan
              </span>
              <div className="flex gap-1.5">
                {(["narrow", "medium", "wide"] as const).map((w) => (
                  <button
                    key={w}
                    onClick={() => updateReaderSettings({ maxWidth: w })}
                    className="rounded-xl px-3 py-1.5 text-xs font-medium capitalize cursor-pointer"
                    style={{
                      background:
                        readerSettings.maxWidth === w ? "var(--accent)" : "var(--glass-bg)",
                      color:
                        readerSettings.maxWidth === w ? "var(--accent-text)" : "var(--text)",
                    }}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chapter Content */}
      {loading ? (
        <div className="glass rounded-3xl p-8 space-y-4">
          <div className="skeleton h-7 w-2/3 rounded-lg" />
          <div className="skeleton h-4 w-full rounded-md" />
          <div className="skeleton h-4 w-11/12 rounded-md" />
          <div className="skeleton h-4 w-4/5 rounded-md" />
          <div className="skeleton h-4 w-full rounded-md" />
        </div>
      ) : error || !chapter ? (
        <div className="glass rounded-3xl p-10 text-center space-y-4">
          <p className="font-semibold" style={{ color: "var(--danger)" }}>
            {error || "Chapter tidak ditemukan."}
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
              Kembali menjelajahi novel
            </Link>
          </div>
        </div>
      ) : (
        <article className="glass rounded-3xl p-6 sm:p-10 md:p-12 space-y-6">
          <header className="border-b pb-5" style={{ borderColor: "var(--glass-border-subtle)" }}>
            <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--accent)" }}>
              {chapter.novelTitle}
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight">{chapter.title}</h1>
          </header>

          <div
            className={`${fontClass} space-y-5`}
            style={{
              fontSize: `${readerSettings.fontSize}px`,
              lineHeight: readerSettings.lineHeight,
              color: "var(--text)",
            }}
          >
            {chapter.content.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>

          {chapter.sourceUrl && (
            <div
              className="border-t pt-4 text-xs flex items-center justify-between"
              style={{ borderColor: "var(--glass-border-subtle)", color: "var(--text-muted)" }}
            >
              <span>Sumber legal: {chapter.source}</span>
              <a
                href={chapter.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 hover:underline"
                style={{ color: "var(--accent)" }}
              >
                Buka sumber <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}
        </article>
      )}

      {/* Navigation Buttons */}
      {chapter && !loading && !error && (
        <div className="flex items-center justify-between gap-3">
          {chapter.prevSlug ? (
            <Link
              href={`/read/${encodeURIComponent(chapter.prevSlug)}`}
              className="glass-subtle inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
            >
              <ChevronLeft className="h-4 w-4" /> Chapter Sebelumnya
            </Link>
          ) : (
            <span />
          )}

          {chapter.nextSlug ? (
            <Link
              href={`/read/${encodeURIComponent(chapter.nextSlug)}`}
              className="inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
              style={{ background: "var(--accent)", color: "var(--accent-text)" }}
            >
              Chapter Berikutnya <ChevronRight className="h-4 w-4" />
            </Link>
          ) : (
            <Link
              href={`/novel/${encodeURIComponent(chapter.novelSlug)}`}
              className="glass-subtle inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-semibold"
            >
              Selesai · Kembali ke Novel
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
