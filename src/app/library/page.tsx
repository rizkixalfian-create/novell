"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Clock, Heart, Library } from "lucide-react";
import { useApp } from "@/components/AppProvider";

type Tab = "all" | "bookmarks" | "favorites" | "history";

export default function LibraryPage() {
  const { library } = useApp();
  const [tab, setTab] = useState<Tab>("all");

  const filtered = library.filter((item) => {
    if (tab === "bookmarks") return item.isBookmarked;
    if (tab === "favorites") return item.isFavorite;
    if (tab === "history") return Boolean(item.lastChapterSlug);
    return true;
  });

  return (
    <div className="space-y-6 py-4">
      <div className="glass-strong rounded-3xl p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 items-center justify-center rounded-2xl"
            style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
          >
            <Library className="h-5 w-5" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Library &amp; Riwayat</h1>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {library.length} novel tersimpan di koleksi dan riwayat membaca Anda
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: "all", label: "Semua", icon: Library },
            { id: "bookmarks", label: "Bookmark", icon: Bookmark },
            { id: "favorites", label: "Favorit", icon: Heart },
            { id: "history", label: "Riwayat", icon: Clock },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id as Tab)}
              className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold cursor-pointer transition-all"
              style={{
                background: tab === id ? "var(--accent)" : "var(--glass-bg)",
                color: tab === id ? "var(--accent-text)" : "var(--text-secondary)",
              }}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass rounded-3xl p-12 text-center space-y-3">
          <p className="text-lg font-semibold">Koleksi masih kosong</p>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Tambahkan bookmark, favorit, atau mulai membaca novel untuk melihatnya di sini.
          </p>
          <Link
            href="/explore"
            className="inline-block rounded-xl px-5 py-2.5 text-sm font-semibold"
            style={{ background: "var(--accent)", color: "var(--accent-text)" }}
          >
            Jelajahi Novel
          </Link>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item) => (
            <div key={item.novelSlug} className="glass-card flex gap-4 rounded-2xl p-3.5">
              <Link
                href={`/novel/${encodeURIComponent(item.novelSlug)}`}
                className="h-28 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-800/30"
              >
                <img
                  src={item.coverUrl}
                  alt={item.novelTitle}
                  className="h-full w-full object-cover"
                />
              </Link>
              <div className="flex flex-1 flex-col justify-between min-w-0">
                <div>
                  <Link
                    href={`/novel/${encodeURIComponent(item.novelSlug)}`}
                    className="line-clamp-2 text-sm font-semibold hover:underline"
                  >
                    {item.novelTitle}
                  </Link>
                  <p className="text-xs truncate mt-0.5" style={{ color: "var(--text-muted)" }}>
                    {item.author}
                  </p>
                </div>

                {item.lastChapterSlug && (
                  <div className="mt-2 space-y-1">
                    <div className="flex justify-between text-[11px]" style={{ color: "var(--text-muted)" }}>
                      <span className="truncate">{item.lastChapterTitle}</span>
                      <span>{item.progressPercent}%</span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${item.progressPercent}%`,
                          background: "var(--accent)",
                        }}
                      />
                    </div>
                  </div>
                )}

                <div className="mt-2 flex items-center gap-2 text-xs">
                  <Link
                    href={
                      item.lastChapterSlug
                        ? `/read/${encodeURIComponent(item.lastChapterSlug)}`
                        : `/novel/${encodeURIComponent(item.novelSlug)}`
                    }
                    className="font-semibold hover:underline"
                    style={{ color: "var(--accent)" }}
                  >
                    {item.lastChapterSlug ? "Lanjut Baca →" : "Buka Novel →"}
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
