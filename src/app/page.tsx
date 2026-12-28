"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Flame, Search, Sparkles, TrendingUp, BookOpenCheck } from "lucide-react";
import type { ApiResponse, NovelItem } from "@/lib/types";
import { NovelCard } from "@/components/NovelCard";
import { NovelGridSkeleton } from "@/components/Skeletons";

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [popular, setPopular] = useState<NovelItem[]>([]);
  const [recommended, setRecommended] = useState<NovelItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSource, setActiveSource] = useState<string>("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/novels?limit=16&sort=popular");
        const json = (await res.json()) as ApiResponse<NovelItem[]>;
        if (!active) return;
        if (!json.success) {
          setError(json.error?.message || "Gagal memuat daftar novel.");
        } else {
          setPopular(json.data.slice(0, 8));
          setRecommended(json.data.slice(8, 16).length ? json.data.slice(8, 16) : json.data.slice(0, 8));
          setActiveSource(json.meta?.source || "gutendex");
        }
      } catch {
        if (active) setError("Tidak dapat terhubung ke server API NovelL.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = search.trim();
    router.push(q ? `/explore?q=${encodeURIComponent(q)}` : "/explore");
  }

  return (
    <div className="space-y-12 py-4">
      {/* Hero Section */}
      <section className="glass-strong relative overflow-hidden rounded-[2rem] p-6 sm:p-10 md:p-12">
        <div
          className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl opacity-35"
          style={{ background: "radial-gradient(circle, #38bdf8, transparent 70%)" }}
        />
        <div
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full blur-3xl opacity-30"
          style={{ background: "radial-gradient(circle, #6366f1, transparent 70%)" }}
        />

        <div className="relative max-w-2xl">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
            style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Liquid Glass · Dark &amp; Light Mode
          </span>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl leading-[1.12]">
            Baca novel lebih tenang, cepat, dan nyaman di{" "}
            <span style={{ color: "var(--accent)" }}>NovelL</span>
          </h1>

          <p className="mt-4 text-sm sm:text-base leading-relaxed" style={{ color: "var(--text-secondary)" }}>
            Platform baca novel modern siap deploy ke Vercel. Mengintegrasikan adaptasi NoctuaNovel
            dan sumber publik terverifikasi Project Gutenberg dengan reader yang dapat disesuaikan
            sepenuhnya.
          </p>

          <form onSubmit={handleSearch} className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <div className="glass-subtle flex flex-1 items-center gap-2.5 rounded-2xl px-4 py-3">
              <Search className="h-4 w-4 shrink-0" style={{ color: "var(--text-muted)" }} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari judul novel atau penulis..."
                className="w-full bg-transparent text-sm outline-none placeholder:opacity-60"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-6 py-3 text-sm font-semibold transition-transform hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              style={{ background: "var(--accent)", color: "var(--accent-text)" }}
            >
              Cari Novel
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-5 flex flex-wrap items-center gap-3 text-xs" style={{ color: "var(--text-muted)" }}>
            <span className="inline-flex items-center gap-1.5">
              <BookOpenCheck className="h-3.5 w-3.5" style={{ color: "var(--success)" }} />
              Sumber aktif: <strong className="uppercase">{activeSource || "Memuat..."}</strong>
            </span>
            <span>·</span>
            <Link href="/explore" className="hover:underline" style={{ color: "var(--accent)" }}>
              Lihat semua katalog
            </Link>
          </div>
        </div>
      </section>

      {/* Error Banner */}
      {error && (
        <div
          className="glass rounded-2xl p-4 text-sm"
          style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
        >
          {error}
        </div>
      )}

      {/* Popular / Trending */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <Flame className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Populer &amp; Trending</h2>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Novel dengan jumlah pembaca dan unduhan tertinggi
              </p>
            </div>
          </div>
          <Link
            href="/explore?sort=popular"
            className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
            style={{ color: "var(--accent)" }}
          >
            Semua <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <NovelGridSkeleton count={8} />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {popular.map((novel) => (
              <NovelCard key={novel.id} novel={novel} />
            ))}
          </div>
        )}
      </section>

      {/* Recommended */}
      <section className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-xl"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <TrendingUp className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-xl font-bold tracking-tight">Rekomendasi &amp; Terbaru</h2>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Kurasi bacaan pilihan untuk memulai sesi membaca Anda
              </p>
            </div>
          </div>
          <Link
            href="/explore?sort=rating"
            className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
            style={{ color: "var(--accent)" }}
          >
            Jelajahi <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <NovelGridSkeleton count={4} />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {recommended.map((novel) => (
              <NovelCard key={`rec-${novel.id}`} novel={novel} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
