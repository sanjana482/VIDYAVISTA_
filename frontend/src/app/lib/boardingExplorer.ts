import { API_URL } from "./api";

export type ExplorerScope = "state" | "city";

export type BoardExplorerMeta = {
  slug: "cbse" | "ib" | "icse" | "igcse" | "state-board";
  label: string;
  apiBoard: string;
  shortDesc: string;
  accentFrom: string;
  accentTo: string;
};

export const BOARD_EXPLORER_ITEMS: BoardExplorerMeta[] = [
  {
    slug: "cbse",
    label: "CBSE",
    apiBoard: "CBSE",
    shortDesc: "CBSE Boarding",
    accentFrom: "#0795DC",
    accentTo: "#0A7BBF",
  },
  {
    slug: "ib",
    label: "IB",
    apiBoard: "IB",
    shortDesc: "IB World Schools",
    accentFrom: "#EC0E58",
    accentTo: "#FF6B9A",
  },
  {
    slug: "icse",
    label: "ICSE",
    apiBoard: "ICSE",
    shortDesc: "ICSE / ISC Boarding",
    accentFrom: "#0A7BBF",
    accentTo: "#38BDF8",
  },
  {
    slug: "igcse",
    label: "IGCSE",
    apiBoard: "Cambridge",
    shortDesc: "Cambridge IGCSE",
    accentFrom: "#FF6B9A",
    accentTo: "#EC0E58",
  },
  {
    slug: "state-board",
    label: "State Board",
    apiBoard: "State Board",
    shortDesc: "State Curriculum",
    accentFrom: "#38BDF8",
    accentTo: "#0795DC",
  },
];

export type BoardingSchoolLite = {
  schoolId: number;
  slug?: string;
  name: string;
  area?: string;
  city?: string;
  state?: string;
  board?: string;
  grades?: string;
  type?: string;
  gender?: string;
  rating?: number;
  reviews?: number;
  views?: number;
  fee?: number;
  feeMin?: number;
  feeMax?: number;
  facilities?: string[];
  photos?: string[];
  image?: string;
  logo?: string;
  logoUrl?: string;
  topRated?: boolean;
  verified?: boolean;
};

export type DirectoryItem = {
  name: string;
  slug: string;
  count: number;
  subtitle: string;
};

export function getBoardMeta(slug: string): BoardExplorerMeta | null {
  const norm = (slug || "").trim().toLowerCase();
  return BOARD_EXPLORER_ITEMS.find((b) => b.slug === norm) || null;
}

export function normalizeScope(scope: string): ExplorerScope | null {
  const norm = (scope || "").trim().toLowerCase();
  if (norm === "state" || norm === "city") return norm;
  return null;
}

export function slugifyPlace(value: string): string {
  return (value || "")
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function schoolProfileHref(school: BoardingSchoolLite): string {
  if (school.slug && school.slug.trim()) {
    return `/schools/${school.slug.trim()}`;
  }
  return `/schools/${school.schoolId}`;
}

export function formatInrCompact(amount?: number): string {
  if (!amount || !Number.isFinite(amount) || amount <= 0) return "";
  if (amount >= 100000) {
    const lakhs = amount / 100000;
    return `₹${lakhs >= 10 ? lakhs.toFixed(1).replace(/\.0$/, "") : lakhs.toFixed(2).replace(/\.?0+$/, "")}L`;
  }
  if (amount >= 1000) {
    return `₹${Math.round(amount / 1000)}K`;
  }
  return `₹${Math.round(amount)}`;
}

export function formatBoardingFee(school: BoardingSchoolLite): string {
  const min = Number(school.feeMin || 0);
  const max = Number(school.feeMax || 0);
  const single = Number(school.fee || 0);
  if (min > 0 && max > 0 && max !== min) {
    return `${formatInrCompact(min)} – ${formatInrCompact(max)} / yr`;
  }
  if (min > 0) return `${formatInrCompact(min)} / yr`;
  if (max > 0) return `${formatInrCompact(max)} / yr`;
  if (single > 0) return `${formatInrCompact(single)} / yr`;
  return "Fee on enquiry";
}

function normalizeSchool(raw: Record<string, unknown>): BoardingSchoolLite | null {
  const idRaw = raw.schoolId ?? raw.id;
  const schoolId = Number(idRaw);
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  if (!name || !Number.isFinite(schoolId)) return null;
  const photos = Array.isArray(raw.photos)
    ? raw.photos.filter((p): p is string => typeof p === "string" && p.trim().length > 0)
    : [];
  const facilities = Array.isArray(raw.facilities)
    ? raw.facilities.filter((f): f is string => typeof f === "string" && f.trim().length > 0)
    : [];
  return {
    schoolId,
    slug: typeof raw.slug === "string" ? raw.slug.trim() : undefined,
    name,
    area: typeof raw.area === "string" ? raw.area.trim() : "",
    city: typeof raw.city === "string" ? raw.city.trim() : "",
    state: typeof raw.state === "string" ? raw.state.trim() : "",
    board: typeof raw.board === "string" ? raw.board.trim() : "",
    grades: typeof raw.grades === "string" ? raw.grades.trim() : "",
    type: typeof raw.type === "string" ? raw.type.trim() : "",
    gender: typeof raw.gender === "string" ? raw.gender.trim() : "",
    rating: Number(raw.rating || 0),
    reviews: Number(raw.reviews || 0),
    views: Number(raw.views || 0),
    fee: Number(raw.fee || 0),
    feeMin: Number(raw.feeMin || 0),
    feeMax: Number(raw.feeMax || 0),
    facilities,
    photos,
    image: typeof raw.image === "string" ? raw.image.trim() : undefined,
    logo: typeof raw.logo === "string" ? raw.logo.trim() : undefined,
    logoUrl: typeof raw.logoUrl === "string" ? raw.logoUrl.trim() : undefined,
    topRated: Boolean(raw.topRated),
    verified: Boolean(raw.verified),
  };
}

function extractSchoolsPayload(data: unknown): {
  items: BoardingSchoolLite[];
  totalPages: number;
} {
  if (!data || typeof data !== "object") return { items: [], totalPages: 1 };
  const obj = data as Record<string, unknown>;
  const list = Array.isArray(obj.data)
    ? obj.data
    : Array.isArray(obj.schools)
      ? obj.schools
      : Array.isArray(obj.results)
        ? obj.results
        : Array.isArray(data)
          ? data
          : [];
  const items: BoardingSchoolLite[] = [];
  for (const row of list) {
    if (row && typeof row === "object") {
      const normalized = normalizeSchool(row as Record<string, unknown>);
      if (normalized) items.push(normalized);
    }
  }
  const metaObj =
    obj.meta && typeof obj.meta === "object"
      ? (obj.meta as Record<string, unknown>)
      : null;
  const pagination =
    obj.pagination && typeof obj.pagination === "object"
      ? (obj.pagination as Record<string, unknown>)
      : null;
  const totalPagesRaw = Number(
    metaObj?.pages ??
      metaObj?.totalPages ??
      pagination?.totalPages ??
      pagination?.pages ??
      obj.totalPages ??
      obj.total_pages ??
      obj.pages ??
      1
  );
  const totalPages = Number.isFinite(totalPagesRaw) && totalPagesRaw > 0 ? totalPagesRaw : 1;
  return { items, totalPages };
}

export async function fetchBoardBoardingSchools(
  boardSlug: string
): Promise<BoardingSchoolLite[]> {
  const meta = getBoardMeta(boardSlug);
  if (!meta) return [];
  const base = API_URL.replace(/\/$/, "");
  const limit = 500;
  const all: BoardingSchoolLite[] = [];
  const seen = new Set<number>();

  try {
    const firstUrl = `${base}/schools/?type=${encodeURIComponent("Boarding School")}&board=${encodeURIComponent(meta.apiBoard)}&limit=${limit}&page=1`;
    const firstRes = await fetch(firstUrl, { next: { revalidate: 300 } });
    if (!firstRes.ok) return [];
    const firstData = await firstRes.json();
    const { items, totalPages } = extractSchoolsPayload(firstData);
    for (const s of items) {
      if (!seen.has(s.schoolId)) {
        seen.add(s.schoolId);
        all.push(s);
      }
    }

    const pagesToFetch = Math.min(totalPages, 10);
    if (pagesToFetch > 1) {
      const restPromises: Promise<BoardingSchoolLite[]>[] = [];
      for (let page = 2; page <= pagesToFetch; page += 1) {
        const url = `${base}/schools/?type=${encodeURIComponent("Boarding School")}&board=${encodeURIComponent(meta.apiBoard)}&limit=${limit}&page=${page}`;
        restPromises.push(
          fetch(url, { next: { revalidate: 300 } })
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => (d ? extractSchoolsPayload(d).items : []))
            .catch(() => [])
        );
      }
      const restLists = await Promise.all(restPromises);
      for (const batch of restLists) {
        for (const s of batch) {
          if (!seen.has(s.schoolId)) {
            seen.add(s.schoolId);
            all.push(s);
          }
        }
      }
    }
  } catch {
    return all;
  }

  return all;
}

export function buildDirectoryItems(
  schools: BoardingSchoolLite[],
  scope: ExplorerScope
): DirectoryItem[] {
  const buckets = new Map<
    string,
    {
      name: string;
      slug: string;
      count: number;
      cityCounts: Map<string, number>;
      stateCounts: Map<string, number>;
    }
  >();

  for (const s of schools) {
    const rawPlace = scope === "state" ? s.state || "" : s.city || "";
    const name = rawPlace.trim();
    if (!name) continue;
    const slug = slugifyPlace(name);
    if (!slug) continue;

    let entry = buckets.get(slug);
    if (!entry) {
      entry = {
        name,
        slug,
        count: 0,
        cityCounts: new Map(),
        stateCounts: new Map(),
      };
      buckets.set(slug, entry);
    }
    entry.count += 1;

    const cityName = (s.city || "").trim();
    if (cityName) {
      entry.cityCounts.set(cityName, (entry.cityCounts.get(cityName) || 0) + 1);
    }
    const stateName = (s.state || "").trim();
    if (stateName) {
      entry.stateCounts.set(stateName, (entry.stateCounts.get(stateName) || 0) + 1);
    }
  }

  const items: DirectoryItem[] = [];
  buckets.forEach((entry) => {
    let subtitle = "";
    if (scope === "state") {
      const topCities = Array.from(entry.cityCounts.entries())
        .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
        .slice(0, 2)
        .map(([c]) => c);
      subtitle = topCities.length > 0 ? topCities.join(", ") : "Boarding hubs";
    } else {
      const topState = Array.from(entry.stateCounts.entries()).sort(
        (a, b) => b[1] - a[1] || a[0].localeCompare(b[0])
      )[0]?.[0];
      subtitle = topState || "India";
    }
    items.push({
      name: entry.name,
      slug: entry.slug,
      count: entry.count,
      subtitle,
    });
  });

  return items.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

export function matchSchoolsByLocation(
  schools: BoardingSchoolLite[],
  scope: ExplorerScope,
  locationSlug: string
): { locationName: string; schools: BoardingSchoolLite[] } {
  const target = (locationSlug || "").trim().toLowerCase();
  const matched = schools.filter((s) => {
    const val = scope === "state" ? s.state || "" : s.city || "";
    return slugifyPlace(val) === target;
  });

  let locationName = "";
  if (matched.length > 0) {
    locationName = (
      scope === "state" ? matched[0].state || "" : matched[0].city || ""
    ).trim();
  }
  if (!locationName) {
    locationName = target
      .split("-")
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(" ");
  }

  return { locationName, schools: matched };
}
