import { API_URL } from "./api";
import { buildCollegeDetailPath } from "./urlHelpers";

export type HigherEdSection = "engineering" | "management";

export type CollegeListItem = {
  id: number;
  slug: string;
  canonical_key: string;
  name: string;
  popular_name?: string | null;
  city: string;
  state: string;
  locality?: string | null;
  sections: string[];
  streams?: string[];
  specialties?: string[];
  institution_type?: string | null;
  ownership?: string | null;
  established_year?: number | null;
  affiliation?: string | null;
  accreditation?: string[];
  logo_url?: string;
  cover_image_url?: string;
  highest_package_lpa?: string | number | null;
  average_package_lpa?: string | number | null;
  median_package_lpa?: string | number | null;
  placement_percent?: string | number | null;
  rating?: number;
  effective_rating?: number;
  effective_views?: number;
  effective_reviews_count?: number;
  is_verified?: boolean;
  is_featured?: boolean;
  is_recommended?: boolean;
  top_rated?: boolean;
  min_fee_inr?: number | null;
  max_fee_inr?: number | null;
  courses_count?: number;
  top_courses?: string[];
  exams?: string[];
  short_description?: string;
  ranking_badge?: string;
};

export type CollegeDetail = CollegeListItem & {
  address?: string | null;
  pincode?: string | null;
  website?: string | null;
  description?: string | null;
  campus_description?: string | null;
  seo_title?: string | null;
  seo_description?: string | null;
  focus_keyword?: string | null;
  courses?: Array<{
    id: number;
    degree: string;
    specialization?: string;
    display_name?: string;
    level?: string;
    stream?: string;
    duration?: string;
    seats?: number | null;
    eligibility?: string;
    exams_accepted?: string[];
    fee_min_inr?: number | null;
    fee_max_inr?: number | null;
    fee_raw_text?: string;
  }>;
  fees?: Array<{
    id: number;
    fee_type: string;
    label: string;
    category?: string;
    period?: string;
    duration_years?: string | number | null;
    annual_fee_min_inr?: number | null;
    annual_fee_max_inr?: number | null;
    total_fee_min_inr?: number | null;
    total_fee_max_inr?: number | null;
    raw_text?: string | null;
  }>;
  placements?: Array<{
    id: number;
    year?: string;
    course?: string;
    highest_package_lpa?: string | number | null;
    average_package_lpa?: string | number | null;
    median_package_lpa?: string | number | null;
    placement_percent?: string | number | null;
    students_placed?: number | null;
    recruiters_count?: number | null;
  }>;
  recruiters?: Array<{ id: number; company_name: string }>;
  cutoffs?: Array<{
    id: number;
    exam: string;
    year?: number | null;
    round?: string;
    course: string;
    quota?: string;
    category?: string;
    gender?: string;
    opening_rank?: string | number | null;
    closing_rank?: string | number | null;
    metric_label?: string | null;
  }>;
  rankings?: Array<{
    id: number;
    agency: string;
    year?: number | null;
    category?: string;
    rank: number;
  }>;
  scholarships?: Array<{
    id: number;
    name: string;
    amount_raw?: string | null;
    eligibility?: string | null;
    details?: string | null;
  }>;
  facilities?: Array<{ id: number; facility: string; description?: string | null }>;
  highlights?: Array<{ id: number; label: string; value: string }>;
  important_dates?: Array<{
    id: number;
    event: string;
    date_text: string;
    exam?: string | null;
    status?: string | null;
  }>;
  entrance_exams?: Array<{ id: number; exam: string; event?: string | null; date_text?: string | null }>;
  faqs?: Array<{ id: number; question: string; answer: string }>;
  images?: Array<{ id: number; kind?: string | null; caption?: string | null; url: string }>;
  similar_colleges?: CollegeListItem[];
};

export type CollegeFacets = {
  counts: { total: number; engineering: number; management: number };
  states: Array<{ name: string; count: number }>;
  cities: Array<{ name: string; count: number }>;
  ownerships: Array<{ name: string; count: number }>;
  institutionTypes: Array<{ name: string; count: number }>;
  exams: Array<{ name: string; count: number }>;
};

export function collegePath(c: Pick<CollegeListItem, "slug" | "id" | "name" | "city" | "state" | "sections">): string {
  return buildCollegeDetailPath(c);
}

export function formatInrCompact(amount?: number | null): string {
  if (!amount || !Number.isFinite(amount) || amount <= 0) return "";
  if (amount >= 100000) {
    const l = amount / 100000;
    return `₹${l >= 10 ? l.toFixed(1).replace(/\.0$/, "") : l.toFixed(2).replace(/\.?0+$/, "")}L`;
  }
  if (amount >= 1000) {
    return `₹${Math.round(amount / 1000)}K`;
  }
  return `₹${Math.round(amount)}`;
}

export function formatCollegeFee(minFee?: number | null, maxFee?: number | null): string {
  const min = Number(minFee || 0);
  const max = Number(maxFee || 0);
  if (min > 0 && max > min) return `${formatInrCompact(min)} – ${formatInrCompact(max)}`;
  if (min > 0) return formatInrCompact(min);
  if (max > 0) return formatInrCompact(max);
  return "On enquiry";
}

function buildCollegeQuery(params: Record<string, string | number | undefined>): string {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== "") {
      qs.set(k, String(v));
    }
  });
  return qs.toString();
}

export async function fetchColleges(params: Record<string, string | number | undefined> = {}): Promise<{
  data: CollegeListItem[];
  meta: { total: number; page: number; limit: number; pages: number };
}> {
  const q = buildCollegeQuery(params);
  const base = API_URL.replace(/\/$/, "");
  try {
    const res = await fetch(`${base}/colleges/?${q}`, { next: { revalidate: 120 } });
    if (!res.ok) return { data: [], meta: { total: 0, page: 1, limit: 20, pages: 1 } };
    const json = await res.json();
    return {
      data: Array.isArray(json?.data) ? json.data : [],
      meta: json?.meta || { total: 0, page: 1, limit: 20, pages: 1 },
    };
  } catch {
    return { data: [], meta: { total: 0, page: 1, limit: 20, pages: 1 } };
  }
}

const _clientCache = new Map<
  string,
  Promise<{ data: CollegeListItem[]; meta: { total: number; page: number; limit: number; pages: number } }>
>();

export function fetchCollegesClient(params: Record<string, string | number | undefined> = {}) {
  const q = buildCollegeQuery(params);
  const cached = _clientCache.get(q);
  if (cached) return cached;
  const base = API_URL.replace(/\/$/, "");
  const req = fetch(`${base}/colleges/?${q}`, { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) return { data: [] as CollegeListItem[], meta: { total: 0, page: 1, limit: 20, pages: 1 } };
      const json = await res.json();
      return {
        data: (Array.isArray(json?.data) ? json.data : []) as CollegeListItem[],
        meta: json?.meta || { total: 0, page: 1, limit: 20, pages: 1 },
      };
    })
    .catch(() => ({ data: [] as CollegeListItem[], meta: { total: 0, page: 1, limit: 20, pages: 1 } }));
  _clientCache.set(q, req);
  req.then((r) => {
    if (!r.data.length) _clientCache.delete(q);
  });
  return req;
}

export async function fetchCollegeBySlug(slug: string): Promise<CollegeDetail | null> {
  const base = API_URL.replace(/\/$/, "");
  try {
    const res = await fetch(`${base}/colleges/${encodeURIComponent(slug)}/`, { next: { revalidate: 120 } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchCollegeFacets(section?: string, states?: string[]): Promise<CollegeFacets> {
  const base = API_URL.replace(/\/$/, "");
  const qp = new URLSearchParams();
  if (section) qp.set("section", section);
  if (states && states.length) qp.set("state", states.join(","));
  const qs = qp.toString() ? `?${qp.toString()}` : "";
  try {
    const res = await fetch(`${base}/colleges/facets/${qs}`, { next: { revalidate: 180 } });
    if (!res.ok) {
      return { counts: { total: 0, engineering: 0, management: 0 }, states: [], cities: [], ownerships: [], institutionTypes: [], exams: [] };
    }
    return await res.json();
  } catch {
    return { counts: { total: 0, engineering: 0, management: 0 }, states: [], cities: [], ownerships: [], institutionTypes: [], exams: [] };
  }
}

export async function fetchCollegeFacetsClient(section?: string, states?: string[]): Promise<CollegeFacets> {
  const base = API_URL.replace(/\/$/, "");
  const qp = new URLSearchParams();
  if (section) qp.set("section", section);
  if (states && states.length) qp.set("state", states.join(","));
  const qs = qp.toString() ? `?${qp.toString()}` : "";
  try {
    const res = await fetch(`${base}/colleges/facets/${qs}`, { cache: "no-store" });
    if (!res.ok) {
      return { counts: { total: 0, engineering: 0, management: 0 }, states: [], cities: [], ownerships: [], institutionTypes: [], exams: [] };
    }
    return await res.json();
  } catch {
    return { counts: { total: 0, engineering: 0, management: 0 }, states: [], cities: [], ownerships: [], institutionTypes: [], exams: [] };
  }
}
