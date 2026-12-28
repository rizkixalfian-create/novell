import type { RepoAuditEntry } from "@/lib/types";

export const REPO_AUDIT_LIST: RepoAuditEntry[] = [
  {
    name: "Tlntin/ChatRWKV-Novel-api",
    url: "https://github.com/Tlntin/ChatRWKV-Novel-api",
    stack: "Python · FastAPI · CUDA / RWKV-4-Novel",
    license: "Tersedia di repo",
    lastActivity: "24 April 2023 (4 commits, 11 stars, 2 forks)",
    vercelCompatible: false,
    status: "Incompatible (GPU)",
    summary:
      "Server FastAPI untuk generasi teks novel menggunakan model AI RWKV-4-Novel. Membutuhkan nvidia-driver, nvidia-cuda, dan GPU lokal.",
    recommendation:
      "Dipisahkan dari serverless Vercel. NovelL menyediakan endpoint stub/konfigurasi opsional AI_RWKV_API_URL agar dapat dihubungkan ke worker GPU terpisah kapan saja.",
  },
  {
    name: "ap-atul/novel-api",
    url: "https://github.com/ap-atul/novel-api",
    stack: "Java · Android JAR · ReadLightNovel scraper",
    license: "Open Source (lihat repo)",
    lastActivity: "Rilis v0.1 (JAR)",
    vercelCompatible: false,
    status: "Incompatible (Java/Android)",
    summary:
      "Library Java berbasis listener (NClient/NListener) yang dirancang khusus untuk aplikasi Android seperti mangatain, men-scrape readlightnovel.org.",
    recommendation:
      "Tidak dapat dijalankan langsung di runtime Node.js/Vercel serverless. Konsep antarmuka browse/search/novel/chapter/genres diadaptasi ke backend TypeScript NovelL.",
  },
  {
    name: "SahrulRamadhanHardiansyah/novel-api",
    url: "https://github.com/SahrulRamadhanHardiansyah/novel-api",
    stack: "Python · Flask · BeautifulSoup4 · Requests",
    license: "MIT License",
    lastActivity: "NoctuaNovel API (bacalightnovel.co)",
    vercelCompatible: true,
    status: "Integrated (Adapted)",
    summary:
      "API scraping real-time untuk situs bacalightnovel.co dengan endpoint /api/terbaru, /api/pilihan-editor, /api/rekomendasi, /api/search, /api/novel/<slug>, dan /api/chapter/<slug>.",
    recommendation:
      "Diadaptasi langsung ke src/lib/sources/noctua.ts (mendukung NOVEL_API_BASE_URL maupun direct fetch ringan dengan Cheerio, timeout, retry, dan caching). Dilengkapi fallback legal Project Gutenberg / Gutendex API agar data novel selalu aktif dan nyata.",
  },
];

export const DEVELOPER_PROFILE = {
  name: "Lucien",
  username: "Lucienskiy",
  role: "Software Engineer & Programmer",
  status: "Technology Enthusiast",
  website: "https://lucienexe-portofolio.vercel.app",
  instagram: "@lucienskiy",
  instagramUrl: "https://instagram.com/lucienskiy",
  telegram: "https://t.me/Lucienexeid",
  email: "lucienexe.id@gmail.com",
  whatsappChannel: "https://whatsapp.com/channel/0029VbEJLM00wajq1Ycr3T1P",
  discord: "lucienexe",
  avatar: "/images/developer-lucien.png",
};
