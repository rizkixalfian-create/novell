"use client";

import { useState } from "react";
import Link from "next/link";
import { LogOut, ShieldCheck, User } from "lucide-react";
import { useApp } from "@/components/AppProvider";

export default function AuthPage() {
  const { user, login, logout, library, supabaseReady } = useApp();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    login(email, mode === "register" ? name : undefined);
    setPassword("");
  }

  if (user) {
    return (
      <div className="mx-auto max-w-lg py-8 space-y-6">
        <div className="glass-strong rounded-3xl p-8 text-center space-y-4">
          <div
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl text-white"
            style={{ background: "linear-gradient(135deg, #0284c7, #6366f1)" }}
          >
            <User className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">{user.name}</h1>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {user.email}
            </p>
            <span
              className="mt-2 inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold uppercase"
              style={{ background: "var(--accent-soft)", color: "var(--accent)" }}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              {user.role}
            </span>
          </div>

          <div className="glass-subtle rounded-2xl p-4 text-xs space-y-1" style={{ color: "var(--text-secondary)" }}>
            <p>
              Status Sinkronisasi:{" "}
              <strong>{supabaseReady ? "Supabase Cloud" : "Local Sync (Set ENV untuk Cloud)"}</strong>
            </p>
            <p>Koleksi di Library: <strong>{library.length} novel</strong></p>
          </div>

          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/library"
              className="rounded-xl px-5 py-2.5 text-sm font-semibold"
              style={{ background: "var(--accent)", color: "var(--accent-text)" }}
            >
              Buka Library
            </Link>
            {user.role === "admin" && (
              <Link
                href="/admin"
                className="glass-subtle rounded-xl px-5 py-2.5 text-sm font-semibold"
              >
                Admin Dashboard
              </Link>
            )}
            <button
              onClick={logout}
              className="glass-subtle inline-flex items-center gap-1.5 rounded-xl px-5 py-2.5 text-sm font-semibold cursor-pointer"
              style={{ color: "var(--danger)" }}
            >
              <LogOut className="h-4 w-4" /> Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <div className="glass-strong rounded-3xl p-7 space-y-6">
        <div className="text-center space-y-1">
          <h1 className="text-2xl font-bold tracking-tight">
            {mode === "login" ? "Masuk ke NovelL" : "Buat Akun NovelL"}
          </h1>
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Simpan library, riwayat membaca, dan preferensi reader Anda.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl p-1 glass-subtle">
          <button
            type="button"
            onClick={() => setMode("login")}
            className="rounded-xl py-2 text-xs font-semibold cursor-pointer"
            style={{
              background: mode === "login" ? "var(--accent)" : "transparent",
              color: mode === "login" ? "var(--accent-text)" : "var(--text-secondary)",
            }}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => setMode("register")}
            className="rounded-xl py-2 text-xs font-semibold cursor-pointer"
            style={{
              background: mode === "register" ? "var(--accent)" : "transparent",
              color: mode === "register" ? "var(--accent-text)" : "var(--text-secondary)",
            }}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div className="space-y-1">
              <label className="text-xs font-semibold">Nama Tampilan</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Lucien"
                className="glass-subtle w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
              />
            </div>
          )}

          <div className="space-y-1">
            <label className="text-xs font-semibold">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="glass-subtle w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-semibold">Password</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimal 6 karakter"
              className="glass-subtle w-full rounded-xl px-3.5 py-2.5 text-sm outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-xl py-3 text-sm font-semibold cursor-pointer transition-opacity hover:opacity-90"
            style={{ background: "var(--accent)", color: "var(--accent-text)" }}
          >
            {mode === "login" ? "Masuk" : "Daftar Sekarang"}
          </button>
        </form>

        <p className="text-center text-[11px]" style={{ color: "var(--text-muted)" }}>
          Mode sinkronisasi saat ini:{" "}
          {supabaseReady ? "Supabase Auth terhubung" : "Local session (siap dihubungkan ke Supabase ENV)"}
        </p>
      </div>
    </div>
  );
}
