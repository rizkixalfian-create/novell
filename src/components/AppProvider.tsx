"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  DEFAULT_READER_SETTINGS,
  type LibraryEntry,
  type ReaderSettings,
  type UserComment,
} from "@/lib/types";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

type Theme = "dark" | "light";

interface ToastItem {
  id: string;
  message: string;
  type: "info" | "success" | "error";
}

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: "reader" | "admin";
}

interface AppContextValue {
  theme: Theme;
  toggleTheme: () => void;
  toast: (message: string, type?: ToastItem["type"]) => void;
  library: LibraryEntry[];
  toggleBookmark: (entry: Omit<LibraryEntry, "isBookmarked" | "isFavorite" | "progressPercent" | "updatedAt">) => void;
  toggleFavorite: (entry: Omit<LibraryEntry, "isBookmarked" | "isFavorite" | "progressPercent" | "updatedAt">) => void;
  updateProgress: (
    novelSlug: string,
    meta: {
      novelTitle: string;
      coverUrl: string;
      author: string;
      source: LibraryEntry["source"];
      lastChapterSlug: string;
      lastChapterTitle: string;
      progressPercent: number;
    }
  ) => void;
  readerSettings: ReaderSettings;
  updateReaderSettings: (partial: Partial<ReaderSettings>) => void;
  comments: Record<string, UserComment[]>;
  addComment: (novelSlug: string, rating: number, body: string, authorName?: string) => void;
  user: AuthUser | null;
  login: (email: string, name?: string) => void;
  logout: () => void;
  supabaseReady: boolean;
}

const AppContext = createContext<AppContextValue | null>(null);

const STORAGE_KEYS = {
  theme: "novell_theme",
  library: "novell_library",
  reader: "novell_reader_settings",
  comments: "novell_comments",
  user: "novell_user",
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [library, setLibrary] = useState<LibraryEntry[]>([]);
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>(DEFAULT_READER_SETTINGS);
  const [comments, setComments] = useState<Record<string, UserComment[]>>({});
  const [user, setUser] = useState<AuthUser | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEYS.theme) as Theme | null;
      if (savedTheme === "dark" || savedTheme === "light") {
        setTheme(savedTheme);
        document.documentElement.setAttribute("data-theme", savedTheme);
      } else {
        const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
        const initial: Theme = prefersDark ? "dark" : "light";
        setTheme(initial);
        document.documentElement.setAttribute("data-theme", initial);
      }

      const savedLib = localStorage.getItem(STORAGE_KEYS.library);
      if (savedLib) setLibrary(JSON.parse(savedLib));

      const savedReader = localStorage.getItem(STORAGE_KEYS.reader);
      if (savedReader) setReaderSettings({ ...DEFAULT_READER_SETTINGS, ...JSON.parse(savedReader) });

      const savedComments = localStorage.getItem(STORAGE_KEYS.comments);
      if (savedComments) setComments(JSON.parse(savedComments));

      const savedUser = localStorage.getItem(STORAGE_KEYS.user);
      if (savedUser) setUser(JSON.parse(savedUser));
    } catch {
      // Ignore storage errors
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    document.documentElement.setAttribute("data-theme", theme);
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {}
  }, [theme, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.library, JSON.stringify(library));
    } catch {}
  }, [library, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.reader, JSON.stringify(readerSettings));
    } catch {}
  }, [readerSettings, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEYS.comments, JSON.stringify(comments));
    } catch {}
  }, [comments, hydrated]);

  const toast = useCallback((message: string, type: ToastItem["type"] = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
  }, []);

  const toggleBookmark = useCallback(
    (entry: Omit<LibraryEntry, "isBookmarked" | "isFavorite" | "progressPercent" | "updatedAt">) => {
      setLibrary((prev) => {
        const existing = prev.find((i) => i.novelSlug === entry.novelSlug);
        if (existing) {
          const nextState = !existing.isBookmarked;
          toast(nextState ? "Ditambahkan ke Library" : "Dihapus dari Bookmark", "success");
          return prev.map((i) =>
            i.novelSlug === entry.novelSlug
              ? { ...i, isBookmarked: nextState, updatedAt: new Date().toISOString() }
              : i
          );
        }
        toast("Ditambahkan ke Library", "success");
        return [
          {
            ...entry,
            isBookmarked: true,
            isFavorite: false,
            progressPercent: 0,
            updatedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    [toast]
  );

  const toggleFavorite = useCallback(
    (entry: Omit<LibraryEntry, "isBookmarked" | "isFavorite" | "progressPercent" | "updatedAt">) => {
      setLibrary((prev) => {
        const existing = prev.find((i) => i.novelSlug === entry.novelSlug);
        if (existing) {
          const nextState = !existing.isFavorite;
          toast(nextState ? "Ditandai sebagai Favorit" : "Dihapus dari Favorit", "success");
          return prev.map((i) =>
            i.novelSlug === entry.novelSlug
              ? { ...i, isFavorite: nextState, updatedAt: new Date().toISOString() }
              : i
          );
        }
        toast("Ditandai sebagai Favorit", "success");
        return [
          {
            ...entry,
            isBookmarked: false,
            isFavorite: true,
            progressPercent: 0,
            updatedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    [toast]
  );

  const updateProgress = useCallback(
    (
      novelSlug: string,
      meta: {
        novelTitle: string;
        coverUrl: string;
        author: string;
        source: LibraryEntry["source"];
        lastChapterSlug: string;
        lastChapterTitle: string;
        progressPercent: number;
      }
    ) => {
      setLibrary((prev) => {
        const existing = prev.find((i) => i.novelSlug === novelSlug);
        if (existing) {
          return prev.map((i) =>
            i.novelSlug === novelSlug
              ? { ...i, ...meta, updatedAt: new Date().toISOString() }
              : i
          );
        }
        return [
          {
            novelSlug,
            novelTitle: meta.novelTitle,
            coverUrl: meta.coverUrl,
            author: meta.author,
            source: meta.source,
            isBookmarked: false,
            isFavorite: false,
            lastChapterSlug: meta.lastChapterSlug,
            lastChapterTitle: meta.lastChapterTitle,
            progressPercent: meta.progressPercent,
            updatedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    []
  );

  const updateReaderSettings = useCallback((partial: Partial<ReaderSettings>) => {
    setReaderSettings((prev) => ({ ...prev, ...partial }));
  }, []);

  const addComment = useCallback(
    (novelSlug: string, rating: number, body: string, authorName?: string) => {
      const trimmed = body.trim();
      if (!trimmed) return;
      const newComment: UserComment = {
        id: `${Date.now()}`,
        novelSlug,
        authorName: authorName || user?.name || "Pembaca NovelL",
        rating: Math.max(1, Math.min(5, rating)),
        body: trimmed,
        createdAt: new Date().toISOString(),
      };
      setComments((prev) => ({
        ...prev,
        [novelSlug]: [newComment, ...(prev[novelSlug] || [])],
      }));
      toast("Ulasan berhasil dikirim!", "success");
    },
    [toast, user]
  );

  const login = useCallback(
    (email: string, name?: string) => {
      const isAdmin = email.toLowerCase() === "lucienexe.id@gmail.com";
      const nextUser: AuthUser = {
        id: `usr-${Date.now()}`,
        email: email.trim(),
        name: name?.trim() || email.split("@")[0] || "Reader",
        role: isAdmin ? "admin" : "reader",
      };
      setUser(nextUser);
      try {
        localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(nextUser));
      } catch {}
      toast(`Selamat datang, ${nextUser.name}!`, "success");
    },
    [toast]
  );

  const logout = useCallback(() => {
    setUser(null);
    if (isSupabaseConfigured && supabase) {
      supabase.auth.signOut().catch(() => {});
    }
    try {
      localStorage.removeItem(STORAGE_KEYS.user);
    } catch {}
    toast("Anda telah keluar.", "info");
  }, [toast]);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        toast,
        library,
        toggleBookmark,
        toggleFavorite,
        updateProgress,
        readerSettings,
        updateReaderSettings,
        comments,
        addComment,
        user,
        login,
        logout,
        supabaseReady: isSupabaseConfigured,
      }}
    >
      {children}
      {/* Toast Stack */}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="glass-strong pointer-events-auto rounded-2xl px-4 py-2.5 text-sm font-medium shadow-lg"
            style={{
              borderColor:
                t.type === "error"
                  ? "var(--danger)"
                  : t.type === "success"
                  ? "var(--success)"
                  : "var(--glass-border)",
            }}
          >
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
