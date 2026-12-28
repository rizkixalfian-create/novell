import Link from "next/link";
import { DEVELOPER_PROFILE } from "@/lib/audit";

export function Footer() {
  return (
    <footer className="mt-20 px-4 pb-24 md:pb-10">
      <div className="glass mx-auto max-w-7xl rounded-3xl p-6 md:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span
                className="flex h-8 w-8 items-center justify-center rounded-xl text-sm font-bold text-white"
                style={{ background: "linear-gradient(135deg, #0284c7, #6366f1)" }}
              >
                N
              </span>
              <span className="text-lg font-bold tracking-tight">NovelL</span>
            </div>
            <p className="mt-2 max-w-md text-sm" style={{ color: "var(--text-muted)" }}>
              Platform baca novel modern dengan arsitektur Vercel serverless, tema Liquid Glass
              Dark &amp; Light Mode, serta sumber data terverifikasi (NoctuaNovel adapter &amp; Project
              Gutenberg public domain).
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm" style={{ color: "var(--text-secondary)" }}>
            <Link href="/" className="hover:underline">Beranda</Link>
            <Link href="/explore" className="hover:underline">Jelajahi</Link>
            <Link href="/library" className="hover:underline">Library</Link>
            <Link href="/developer" className="hover:underline">Developer</Link>
            <Link href="/admin" className="hover:underline">Admin</Link>
          </div>
        </div>

        <div
          className="mt-6 flex flex-col gap-2 border-t pt-4 text-xs sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: "var(--glass-border-subtle)", color: "var(--text-muted)" }}
        >
          <span>© {new Date().getFullYear()} NovelL · Dibangun oleh {DEVELOPER_PROFILE.name} (@{DEVELOPER_PROFILE.username})</span>
          <a
            href={DEVELOPER_PROFILE.website}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:underline"
            style={{ color: "var(--accent)" }}
          >
            lucienexe-portofolio.vercel.app
          </a>
        </div>
      </div>
    </footer>
  );
}
