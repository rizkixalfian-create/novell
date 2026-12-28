"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, SlidersHorizontal } from "lucide-react";
import type { ApiResponse, NovelItem } from "@/lib/types";
import { NovelCard } from "@/components/NovelCard";
import { NovelGridSkeleton } from "@/components/Skeletons";

const GENRES = [
  { id: "all", label: "Semua Genre" },
  { id: "fiction", label: "Fiction" },
  { id: "fantasy", label: "Fantasy" },
  { id: "adventure", label: "Adventure" },
  { id: "science fiction", label: "Sci-Fi" },
  { id: "romance", label: "Romance" },
  { id: "mystery", label: "Mystery" },
  { id: "horror", label: "Horror" },
];

function ExploreContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [genre, setGenre] = useState(searchParams.get("genre") || "all");
  const [sort, setSort] = useState(searchParams.get("sort") || "popular");
  const [source, setSource] = useState(searchParams.get("source") || "all");
  const [page, setPage] = useState(Number(searchParams.get("page") || "1") || 1);

  const [items, setItems] = useState<NovelItem[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      const qs = new URLSearchParams();
      qs.set("page", String(page));
      qs.set("limit", "16");
      qs.set("sort", sort);
      qs.set("source", source);
      if (query.trim()) qs.set("q", query.trim());
      if (genre !== "all") qs.set("genre", genre);

      try {
        const res = await fetch(`/api/novels?${qs.toString()}`);
        const json = (await res.json()) as ApiResponse<NovelItem[]>;
        if (!active) return;
        if (!json.success) {
          setError(json.error?.message || "Gagal memuat data novel.");
        } else {
          setItems(json.data);
          setTotalPages(Math.max(1, json.meta?.totalPages || 1));
        }
      } catch {
        if (active) setError("Gagal terhubung ke API.");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [page, genre, sort, source, query]);

  function applySearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    const qs = new URLSearchParams();
    if (query.trim()) qs.set("q", query.trim());
    if (genre !== "all") qs.set("genre", genre);
    qs.set("sort", sort);
    router.replace(`/explore?${qs.toString()}`);
  }

  return (
    <div className="space-y-6 py-4">
      <div className="glass-strong rounded-3xl p-5 sm:p-6">
        <div className="flex items-center gap-2 text-lg font-bold">
          <SlidersHorizontal className="h-5 w-5" style={{ color: "var(--accent)" }} />
          Jelajahi Katalog Novel
        </div>

        <form onSubmit={applySearch} className="mt-4 grid gap-3 md:grid-cols-12">
          <div className="glass-subtle flex items-center gap-2 rounded-2xl px-3.5 py-2.5 md:col-span-5">
            <Search className="h-4 w-4 shrink-0" style={{ color: "var(--text-muted)" }} />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari judul atau author..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          <select
            value={genre}
            onChange={(e) => {
              setGenre(e.target.value);
              setPage(1);
            }}
            className="glass-subtle rounded-2xl px-3.5 py-2.5 text-sm outline-none md:col-span-2"
            style={{ color: "var(--text)" }}
          >
            {GENRES.map((g) => (
              <option key={g.id} value={g.id} style={{ color: "#0f172a" }}>
                {g.label}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="glass-subtle rounded-2xl px-3.5 py-2.5 text-sm outline-none md:col-span-2"
            style={{ color: "var(--text)" }}
          >
            <option value="popular" style={{ color: "#0f172a" }}>Terpopuler</option>
            <option value="rating" style={{ color: "#0f172a" }}>Rating Tertinggi</option>
            <option value="title" style={{ color: "#0f172a" }}>Judul A–Z</option>
            <option value="latest" style={{ color: "#0f172a" }}>Terbaru</option>
          </select>

          <select
            value={source}
            onChange={(e) => {
              setSource(e.target.value);
              setPage(1);
            }}
            className="glass-subtle rounded-2xl px-3.5 py-2.5 text-sm outline-none md:col-span-3"
            style={{ color: "var(--text)" }}
          >
            <option value="buku-id" style={{ color: "#0f172a" }}>Novel Indonesia (Buku Indonesia · Cepat)</option>
            <option value="gutendex" style={{ color: "#0f172a" }}>Project Gutenberg (EN · Baca Penuh)</option>
            <option value="sakuranovel" style={{ color: "#0f172a" }}>Sakuranovel (ID · Butuh IP ID)</option>
            <option value="noctua" style={{ color: "#0f172a" }}>NoctuaNovel (ID Adapter)</option>
          </select>
        </form>
      </div>

      {error && (
        <div
          className="glass rounded-2xl p-4 text-sm"
          style={{ borderColor: "var(--danger)", color: "var(--danger)" }}
        >
          {error}
        </div>
      )}

      {loading ? (
        <NovelGridSkeleton count={12} />
      ) : items.length === 0 ? (
        <div className="glass rounded-3xl p-12 text-center">
          <p className="text-lg font-semibold">Tidak ada novel yang cocok</p>
          <p className="mt-1 text-sm" style={{ color: "var(--text-muted)" }}>
            Coba kata kunci lain atau ubah filter genre dan sumber.
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((novel) => (
              <NovelCard key={novel.id} novel={novel} />
            ))}
          </div>

          <div className="flex items-center justify-center gap-3 pt-4">
            <button
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="glass-subtle rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-40 cursor-pointer"
            >
              Sebelumnya
            </button>
            <span className="text-sm font-medium" style={{ color: "var(--text-secondary)" }}>
              Halaman {page} / {Math.min(totalPages, 99)}
            </span>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="glass-subtle rounded-xl px-4 py-2 text-sm font-medium disabled:opacity-40 cursor-pointer"
            >
              Berikutnya
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export default function ExplorePage() {
  return (
    <Suspense fallback={<NovelGridSkeleton count={8} />}>
      <ExploreContent />
    </Suspense>
  );
}
