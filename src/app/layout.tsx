import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppProvider } from "@/components/AppProvider";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";

export const metadata: Metadata = {
  title: {
    default: "NovelL — Platform Baca Novel Modern",
    template: "%s | NovelL",
  },
  description:
    "NovelL adalah platform baca novel modern dengan antarmuka Liquid Glass (Dark & Light Mode), reader nyaman, sinkronisasi library, dan integrasi sumber data novel nyata.",
  keywords: ["NovelL", "baca novel", "light novel", "web novel", "liquid glass", "reader"],
  authors: [{ name: "Lucien (Lucienskiy)", url: "https://lucienexe-portofolio.vercel.app" }],
  openGraph: {
    title: "NovelL — Platform Baca Novel Modern",
    description:
      "Baca novel favorit dengan tampilan Liquid Glass yang elegan, cepat, dan nyaman di semua perangkat.",
    type: "website",
    locale: "id_ID",
    siteName: "NovelL",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#070b14" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" data-theme="dark" suppressHydrationWarning>
      <body className="antialiased">
        <AppProvider>
          <Navbar />
          <main className="mx-auto min-h-[75vh] max-w-7xl px-4 pt-4">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
