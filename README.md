# NovelL — Platform Baca Novel Modern

Aplikasi web Next.js 15 (App Router) dengan UI *Liquid Glass* (dark & light mode), reader yang
dapat disesuaikan, library lokal, dan integrasi beberapa sumber data novel.

## Stack

- **Next.js 15** (App Router) + **React 19** + **TypeScript**
- **Tailwind CSS v4** (via `@tailwindcss/postcss`)
- **Supabase** (opsional, untuk auth & sinkronisasi cloud)
- Sumber data: **Buku Indonesia** (default, JSON statis GitHub Pages), **Project Gutenberg /
  Gutendex**, **Sakuranovel**, **NoctuaNovel** (adapter)

## Struktur

```
src/
  app/            # Route App Router (halaman + API route)
    api/          # REST API: /api/health, /api/novels, /api/chapters
    novel/[slug]/ # Halaman detail novel
    read/[slug]/  # Reader chapter
    explore/      # Katalog & pencarian
    library/      # Library & riwayat membaca
    admin/        # Dashboard monitoring
  components/     # Komponen UI (Navbar, NovelCard, AppProvider, ...)
  lib/
    sources/      # Adapter sumber data (buku-indonesia, gutendex, sakuranovel, noctua)
    http.ts       # fetchWithRetry + memory cache + rate limit
    novels.ts     # Agregasi sumber & resolver slug
    types.ts      # Tipe data bersama
```

## Menjalankan Lokal

```bash
npm install
npm run dev
```

Buka http://localhost:3000

## Build

```bash
npm install && npm run build
```

## Deploy ke Vercel

1. Import repository ini ke Vercel (framework terdeteksi otomatis: **Next.js**).
2. Install Command biarkan default (`npm install`) — sudah dikonfigurasi di `vercel.json`.
3. Region: `sin1` (Singapore) dipilih agar sumber Indonesia dapat diakses cepat.
4. Opsional: tambahkan Environment Variables (lihat `.env.example`).

## API

| Endpoint | Deskripsi |
| --- | --- |
| `GET /api/health` | Status aplikasi & sumber data |
| `GET /api/novels?limit=8` | Katalog novel (default sumber: `buku-id`) |
| `GET /api/novels?source=all` | Gabungan semua sumber |
| `GET /api/novels/gx-1342` | Detail novel Project Gutenberg |
| `GET /api/chapters/gx-1342--part-1` | Konten chapter |

## Catatan Sumber Data

- **Buku Indonesia** (`khrlanamm.github.io/buku-indonesia`) — JSON statis, cepat (<0.3 dtk),
  tidak diblokir dari serverless. Dipakai sebagai katalog default.
- **Project Gutenberg** — teks chapter diambil langsung dari CDN
  `https://www.gutenberg.org/cache/epub/{id}/pg{id}.txt`; metadata via Gutendex dengan timeout
  pendek + fallback agar tidak pernah 502.
- **Sakuranovel** — kadang diblokir dari IP serverless; nonaktif secara default dan hanya bisa
  diakses jika pengguna memilih sumber tersebut.
