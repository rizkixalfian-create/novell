export type NovelStatus = "Ongoing" | "Completed" | "Public Domain" | "Unknown";

export type NovelSource = "buku-id" | "sakuranovel" | "noctua" | "gutendex";

export interface NovelItem {
  id: string;
  slug: string;
  title: string;
  author: string;
  coverUrl: string;
  synopsis: string;
  genres: string[];
  status: NovelStatus;
  rating: number;
  ratingCount: number;
  views: number;
  latestChapter?: string;
  updatedAt?: string;
  language: string;
  source: NovelSource;
  sourceUrl?: string;
  downloadUrl?: string;
}

export interface ChapterSummary {
  slug: string;
  number: number;
  title: string;
  url?: string;
  releasedAt?: string;
}

export interface NovelDetail extends NovelItem {
  chapters: ChapterSummary[];
  alternateTitles?: string[];
  publisher?: string;
  wordCountEstimate?: number;
}

export interface ChapterContent {
  novelSlug: string;
  novelTitle: string;
  chapterSlug: string;
  title: string;
  content: string[];
  prevSlug: string | null;
  nextSlug: string | null;
  source: NovelSource;
  sourceUrl?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
    source?: string;
    cached?: boolean;
    timestamp: string;
  };
  error?: {
    code: string;
    message: string;
  };
}

export interface LibraryEntry {
  novelSlug: string;
  novelTitle: string;
  coverUrl: string;
  author: string;
  source: NovelSource;
  isBookmarked: boolean;
  isFavorite: boolean;
  lastChapterSlug?: string;
  lastChapterTitle?: string;
  progressPercent: number;
  updatedAt: string;
}

export interface UserComment {
  id: string;
  novelSlug: string;
  authorName: string;
  rating: number;
  body: string;
  createdAt: string;
}

export interface ReaderSettings {
  fontSize: number;
  fontFamily: "serif" | "sans" | "mono";
  lineHeight: number;
  maxWidth: "narrow" | "medium" | "wide";
}

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  fontSize: 18,
  fontFamily: "serif",
  lineHeight: 1.85,
  maxWidth: "medium",
};

export interface RepoAuditEntry {
  name: string;
  url: string;
  stack: string;
  license: string;
  lastActivity: string;
  vercelCompatible: boolean;
  status: "Integrated (Adapted)" | "Incompatible (GPU)" | "Incompatible (Java/Android)";
  summary: string;
  recommendation: string;
}
