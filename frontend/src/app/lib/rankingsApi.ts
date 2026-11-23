import { API_URL } from "./api";
import { type School } from "../data/schools";

export type CuratedRankedSchoolItem = {
  id: number;
  rank: number;
  custom_badge?: string;
  editorial_review?: string;
  custom_fee_info?: string;
  order: number;
  school: School;
};

export type CuratedRankingFAQ = {
  id: number;
  question: string;
  answer: string;
  order: number;
};

export type CuratedRankingHighlight = {
  id: number;
  text: string;
  order: number;
};

export type CuratedRankingPageDetail = {
  id: number;
  title: string;
  slug: string;
  category: string;
  badge?: string;
  meta_title?: string;
  meta_description?: string;
  keywords?: string;
  canonical_url?: string;
  intro_summary?: string;
  detailed_description?: string;
  conclusion_text?: string;
  hero_image?: string;
  hero_image_url?: string;
  is_published: boolean;
  show_on_homepage: boolean;
  views_count: number;
  created_at: string;
  updated_at: string;
  items: CuratedRankedSchoolItem[];
  faqs: CuratedRankingFAQ[];
  highlights: CuratedRankingHighlight[];
};

export type CuratedRankingPageSummary = {
  id: number;
  title: string;
  slug: string;
  category: string;
  badge?: string;
  meta_title?: string;
  meta_description?: string;
  keywords?: string;
  intro_summary?: string;
  hero_image?: string;
  hero_image_url?: string;
  schools_count: number;
  show_on_homepage: boolean;
  order: number;
  created_at: string;
  updated_at: string;
};

const CACHE_CONFIG: RequestInit =
  process.env.NODE_ENV === "development" ? { cache: "no-store" } : { next: { revalidate: 86400 } };

export async function fetchCuratedRankingDetail(slug: string): Promise<CuratedRankingPageDetail | null> {
  try {
    const res = await fetch(`${API_URL}/curated-rankings/${slug}/`, CACHE_CONFIG);
    if (!res.ok) return null;
    return (await res.json()) as CuratedRankingPageDetail;
  } catch {
    return null;
  }
}

export async function fetchCuratedRankingList(params?: { category?: string; featured?: boolean }): Promise<CuratedRankingPageSummary[]> {
  try {
    const query = new URLSearchParams();
    if (params?.category) query.set("category", params.category);
    if (params?.featured) query.set("featured", "true");
    const qs = query.toString() ? `?${query.toString()}` : "";
    const res = await fetch(`${API_URL}/curated-rankings/${qs}`, CACHE_CONFIG);
    if (!res.ok) return [];
    return (await res.json()) as CuratedRankingPageSummary[];
  } catch {
    return [];
  }
}
