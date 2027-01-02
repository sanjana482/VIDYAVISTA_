// Loads schools from the Django backend (the ones managed in the admin).
import { API_URL } from "./api";
import type { School } from "../data/schools";

type ApiSchool = Partial<School> & {
  schoolId: number;
  name: string;
  area: string;
  city: string;
  state?: string;
  logo?: string;
  logoUrl?: string;
  logo_url?: string;
  brochureUrl?: string;
  brochure_url?: string;
  verified?: boolean;
  views?: number;
};

const FALLBACK_IMAGE = "/images/school-placeholder.svg";

export const mapSchool = (d: ApiSchool): School => ({
  id: d.schoolId,
  name: d.name ?? "",
  area: d.area ?? "",
  city: d.city ?? "",
  state: d.state ?? "",
  board: (d.board ?? "") as School["board"],
  grades: d.grades ?? "",
  type: (d.type === ("Day" as string) ? "Day School" : d.type || "Boarding School") as School["type"],
  gender: (d.gender ?? "Co-ed") as School["gender"],
  rating: Number(d.rating) || 0,
  reviews: d.reviews ?? 0,
  fee: d.fee ?? 0,
  feeMin: d.feeMin || undefined,
  feeMax: d.feeMax || undefined,
  facilities: d.facilities ?? [],
  photos: d.photos ?? 0,
  topRated: !!d.topRated,
  phone: d.phone ?? "",
  image: d.image || FALLBACK_IMAGE,
  logo: d.logo || d.logoUrl || d.logo_url || (d.profile as any)?.logo_url || (d.profile as any)?.logo || undefined,
  logoUrl: d.logoUrl || d.logo || d.logo_url || (d.profile as any)?.logo_url || undefined,
  logo_url: d.logo_url || d.logo || d.logoUrl || (d.profile as any)?.logo_url || undefined,
  brochureUrl: d.brochureUrl || (d as any).brochure_url || (d.profile as any)?.brochure_url || undefined,
  about: d.about || undefined,
  highlights: d.highlights?.length ? d.highlights : undefined,
  faqs: d.faqs?.length ? d.faqs : undefined,
  gallery: d.gallery?.length ? d.gallery : undefined,
  feeSlabs: d.feeSlabs?.length ? d.feeSlabs : undefined,
  feeNote: d.feeNote || undefined,
  feeUpdated: d.feeUpdated || undefined,
  profile: d.profile && Object.values(d.profile).some((v) => v !== undefined && v !== "" && v !== null) ? d.profile : undefined,
  slug: d.slug,
  isFeatured: !!d.isFeatured,
  isRecommended: !!d.isRecommended,
  verified: !!d.verified,
  owner: d.owner ?? null,
  social: d.social && Object.keys(d.social).length ? d.social : undefined,
  reviewList: d.reviewList?.length ? d.reviewList : undefined,
  admissionStatus: d.admissionStatus,
  admissionLabel: d.admissionLabel || undefined,
  admissionSession: d.admissionSession || undefined,
  admissionLastDate: d.admissionLastDate || undefined,
  views: Number(d.views ?? 0),
});

export const slimSchoolForListing = (s: School): School => ({
  id: s.id,
  name: s.name,
  area: s.area,
  city: s.city,
  state: s.state,
  board: s.board,
  grades: s.grades,
  type: s.type,
  gender: s.gender,
  rating: s.rating,
  reviews: s.reviews,
  fee: s.fee,
  feeMin: s.feeMin,
  feeMax: s.feeMax,
  facilities: [],
  photos: s.photos,
  topRated: s.topRated,
  phone: s.phone,
  image: s.image,
  logo: s.logo,
  slug: s.slug,
  isFeatured: s.isFeatured,
  isRecommended: s.isRecommended,
  verified: s.verified,
  admissionStatus: s.admissionStatus,
  admissionLabel: s.admissionLabel,
  views: s.views,
});

const IS_DEV = process.env.NODE_ENV === "development";
const REVALIDATE = IS_DEV ? 0 : 300;
const PAGE = 300; // schools per request

let cachedSchools: School[] | null = null;
let lastFetchTime = 0;
let fetchPromise: Promise<School[]> | null = null;

async function get(path: string, customRevalidate?: number) {
  let lastErr: unknown;
  const reval = customRevalidate !== undefined ? customRevalidate : REVALIDATE;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 25000);
      const res = await fetch(`${API_URL}${path}`, {
        ...(reval === 0 ? { cache: "no-store" as const } : { next: { revalidate: reval } }),
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (res.status < 500) return res;
      lastErr = new Error(`status ${res.status}`);
    } catch (e) {
      lastErr = e;
    }
    await new Promise((r) => setTimeout(r, 800));
  }
  throw new Error(`Cannot reach the API at ${API_URL} (${lastErr instanceof Error ? lastErr.message : lastErr}).`);
}

/** every active school (cached in-memory for instant page loads) */
export async function fetchAllSchools(): Promise<School[]> {
  const now = Date.now();
  if (!IS_DEV && cachedSchools && cachedSchools.length > 0 && now - lastFetchTime < 1800000) {
    return cachedSchools;
  }
  if (fetchPromise) {
    return fetchPromise;
  }

  fetchPromise = (async () => {
    try {
      const first = await get(`/schools/?limit=${PAGE}&page=1`);
      if (!first.ok) throw new Error(`Schools API failed (${first.status})`);
      const j1 = await first.json();
      const totalPages = Math.min(j1.meta?.pages ?? 1, 40);

      const rest: ApiSchool[][] = [];
      for (let i = 2; i <= totalPages; i += 4) {
        const batchIndices: number[] = [];
        for (let b = 0; b < 4 && i + b <= totalPages; b++) {
          batchIndices.push(i + b);
        }
        const batchRes = await Promise.all(
          batchIndices.map(async (pageNum) => {
            try {
              const res = await get(`/schools/?limit=${PAGE}&page=${pageNum}`);
              if (!res.ok) return [];
              return ((await res.json()).data as ApiSchool[]) || [];
            } catch (e) {
              return [];
            }
          })
        );
        rest.push(...batchRes);
      }
      const loaded = ([] as ApiSchool[]).concat(j1.data as ApiSchool[], ...rest.flat()).map(mapSchool);
      if (loaded.length > 0) {
        cachedSchools = loaded;
        lastFetchTime = Date.now();
      }
      return loaded.length > 0 ? loaded : (cachedSchools ?? []);
    } catch (err) {
      console.warn("[schools] fetchAllSchools fallback to cached:", err);
      return cachedSchools ?? [];
    } finally {
      fetchPromise = null;
    }
  })();

  return fetchPromise;
}

/** same as above but never throws - for generateStaticParams / sitemap during a build without backend */
export async function fetchAllSchoolsSafe(): Promise<School[]> {
  try {
    return await fetchAllSchools();
  } catch (e) {
    console.warn("[schools] " + (e instanceof Error ? e.message : e));
    return [];
  }
}

/** one school by its numeric id (old links like /schools/9) */
export async function fetchSchool(id: number, track = false): Promise<School | undefined> {
  const res = await get(`/schools/${id}/${track ? "?track=1" : ""}`, track ? 0 : 120);
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`School API failed (${res.status})`);
  return mapSchool((await res.json()).data);
}

const schoolSlugCache = new Map<string, { school: School | undefined; ts: number }>();

/** one school by its slug: a single request, this is what the school page uses */
export async function fetchSchoolBySlug(slug: string, track = false): Promise<School | undefined> {
  if (!IS_DEV && !track) {
    const hit = schoolSlugCache.get(slug);
    if (hit && Date.now() - hit.ts < 120000) return hit.school;
  }
  const res = await get(`/schools/by-slug/${encodeURIComponent(slug)}/${track ? "?track=1" : ""}`, track ? 0 : 120);
  if (res.status === 404) return undefined;
  if (!res.ok) throw new Error(`School API failed (${res.status})`);
  const school = mapSchool((await res.json()).data);
  if (!IS_DEV && !track) {
    if (schoolSlugCache.size > 500) schoolSlugCache.clear();
    schoolSlugCache.set(slug, { school, ts: Date.now() });
  }
  return school;
}

/** schools in the same city (with fallback to state/type so at least 6 are returned) */
export async function fetchSimilarSchools(s: School, limit = 6): Promise<School[]> {
  try {
    const out: School[] = [];
    const seen = new Set<number>([s.id]);

    const addFrom = (items: ApiSchool[]) => {
      for (const raw of items) {
        const mapped = mapSchool(raw);
        if (!seen.has(mapped.id)) {
          seen.add(mapped.id);
          out.push(mapped);
          if (out.length >= limit) break;
        }
      }
    };

    // Fetch same city and same state in parallel for faster SSR
    const [resCity, resState] = await Promise.all([
      s.city ? get(`/schools/?city=${encodeURIComponent(s.city)}&limit=${limit + 2}`) : Promise.resolve(null),
      s.state ? get(`/schools/?state=${encodeURIComponent(s.state)}&limit=${limit + 4}`) : Promise.resolve(null),
    ]);

    if (resCity?.ok) {
      const j = await resCity.json();
      addFrom((j.data as ApiSchool[]) || []);
    }
    if (out.length < limit && resState?.ok) {
      const j = await resState.json();
      addFrom((j.data as ApiSchool[]) || []);
    }

    // 3. Fallback to same type or general schools if still fewer than limit
    if (out.length < limit) {
      const typeParam = s.type === "Day School" ? "Day" : s.type;
      const resType = await get(`/schools/?type=${encodeURIComponent(typeParam)}&limit=${limit + 6}`);
      if (resType.ok) {
        const j = await resType.json();
        addFrom((j.data as ApiSchool[]) || []);
      }
    }

    if (out.length < limit) {
      const resAny = await get(`/schools/?limit=${limit + 6}`);
      if (resAny.ok) {
        const j = await resAny.json();
        addFrom((j.data as ApiSchool[]) || []);
      }
    }

    return out.slice(0, limit);
  } catch {
    return [];
  }
}
