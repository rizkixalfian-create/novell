"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Compass, Code2, Library, Moon, Shield, Sun, User } from "lucide-react";
import { useApp } from "./AppProvider";

const NAV_ITEMS = [
  { href: "/", label: "Beranda", icon: BookOpen },
  { href: "/explore", label: "Jelajahi", icon: Compass },
  { href: "/library", label: "Library", icon: Library },
  { href: "/developer", label: "Developer", icon: Code2 },
];

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme, user } = useApp();

  return (
    <header className="sticky top-0 z-40 px-4 pt-3 pb-2">
      <nav className="glass-strong mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl px-4 py-2.5">
        <Link href="/" className="flex items-center gap-2.5 group">
          <span
            className="flex h-9 w-9 items-center justify-center rounded-xl font-bold text-white shadow-sm transition-transform group-hover:scale-105"
            style={{ background: "linear-gradient(135deg, #0284c7, #6366f1)" }}
          >
            N
          </span>
          <div className="leading-tight">
            <span className="text-base font-bold tracking-tight">NovelL</span>
            <span className="block text-[10px] font-medium" style={{ color: "var(--text-muted)" }}>
              Liquid Glass Reader
            </span>
          </div>
        </Link>

        <div className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all"
                style={{
                  background: active ? "var(--accent-soft)" : "transparent",
                  color: active ? "var(--accent)" : "var(--text-secondary)",
                }}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
          {user?.role === "admin" && (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-sm font-medium transition-all"
              style={{
                background: pathname.startsWith("/admin") ? "var(--accent-soft)" : "transparent",
                color: pathname.startsWith("/admin") ? "var(--accent)" : "var(--text-secondary)",
              }}
            >
              <Shield className="h-4 w-4" />
              Admin
            </Link>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Aktifkan Light Mode" : "Aktifkan Dark Mode"}
            className="glass-subtle flex h-9 w-9 items-center justify-center rounded-xl transition-transform hover:scale-105 active:scale-95 cursor-pointer"
            title={theme === "dark" ? "Light Mode" : "Dark Mode"}
          >
            {theme === "dark" ? (
              <Sun className="h-4 w-4" style={{ color: "var(--warning)" }} />
            ) : (
              <Moon className="h-4 w-4" style={{ color: "var(--accent)" }} />
            )}
          </button>

          <Link
            href="/auth"
            className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition-all hover:opacity-90"
            style={{
              background: user ? "var(--accent-soft)" : "var(--accent)",
              color: user ? "var(--accent)" : "var(--accent-text)",
            }}
          >
            <User className="h-4 w-4" />
            <span className="hidden sm:inline">{user ? user.name : "Masuk"}</span>
          </Link>
        </div>
      </nav>

      {/* Mobile bottom quick navigation */}
      <div className="fixed bottom-3 left-3 right-3 z-40 md:hidden">
        <div className="glass-strong mx-auto flex max-w-md items-center justify-around rounded-2xl px-2 py-2">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className="flex flex-col items-center gap-0.5 rounded-xl px-3 py-1 text-[11px] font-medium"
                style={{
                  color: active ? "var(--accent)" : "var(--text-muted)",
                }}
              >
                <Icon className="h-4 w-4" />
                {label}
              </Link>
            );
          })}
        </div>
      </div>
    </header>
  );
}
