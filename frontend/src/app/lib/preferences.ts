// Cookie based user preference (school / college type + city/state).
// Cookie name: vv_pref  |  value: URL-encoded JSON  |  expiry: 1 year

export type SchoolTypeLabel =
  | "Day Schools"
  | "Boarding Schools"
  | "Day - Boarding"
  | "Engineering Colleges"
  | "Management Colleges";

export type Preference = {
  type: SchoolTypeLabel;
  /** City for Day Schools, State for Boarding / Engineering / Management. Empty string = not chosen yet. */
  location: string;
};

export const COOKIE_NAME = "vv_pref";

/** fired after the cookie changes so Hero / Footer / Listing can re-read the selected location */
export const PREF_EVENT = "vv-pref";
const notify = () => typeof window !== "undefined" && window.dispatchEvent(new Event(PREF_EVENT));

const MAX_AGE = 60 * 60 * 24 * 365; // 1 year

export const DEFAULT_PREF: Preference = { type: "Boarding Schools", location: "" };

const VALID_TYPES: SchoolTypeLabel[] = [
  "Day Schools",
  "Boarding Schools",
  "Day - Boarding",
  "Engineering Colleges",
  "Management Colleges",
];

export const isBoardingType = (t: string) =>
  t === "Boarding Schools" || t === "Engineering Colleges" || t === "Management Colleges";

export function readPreference(): Preference | null {
  if (typeof document === "undefined") return null;
  const raw = document.cookie
    .split("; ")
    .find((c) => c.startsWith(`${COOKIE_NAME}=`));
  if (!raw) return null;
  try {
    const data = JSON.parse(decodeURIComponent(raw.slice(COOKIE_NAME.length + 1)));
    if (!VALID_TYPES.includes(data?.type)) return null;
    return {
      type: data.type,
      location: typeof data.location === "string" ? data.location.slice(0, 60) : "",
    };
  } catch {
    return null;
  }
}

export function savePreference(pref: Preference) {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie =
    `${COOKIE_NAME}=${encodeURIComponent(JSON.stringify(pref))}` +
    `; Max-Age=${MAX_AGE}; Path=/; SameSite=Lax${secure}`;
  try {
    if (pref.location) {
      const key = isBoardingType(pref.type) ? "vv_last_state" : "vv_last_city";
      window.localStorage.setItem(key, pref.location);
    }
  } catch {
    // ignore storage errors
  }
  notify();
}

export function getSavedLocationFor(type: SchoolTypeLabel): string {
  const pref = readPreference();
  const wantState = isBoardingType(type);
  if (pref?.location && isBoardingType(pref.type) === wantState) {
    return pref.location;
  }
  if (typeof window !== "undefined") {
    try {
      const key = wantState ? "vv_last_state" : "vv_last_city";
      const val = window.localStorage.getItem(key) || "";
      if (val) return val;
    } catch {
      // ignore storage errors
    }
  }
  return "";
}

export function buildCategoryLocationPath(
  tab: "boarding" | "day" | "engineering" | "management",
  location: string
): string {
  const slug = location
    .toLowerCase()
    .trim()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (tab === "boarding") return `/boarding-school-in-${slug}`;
  if (tab === "day") return `/day-school-in-${slug}`;
  if (tab === "engineering") return `/engineering-college-in-${slug}`;
  return `/management-college-in-${slug}`;
}

export function clearPreference() {
  if (typeof document === "undefined") return;
  document.cookie = `${COOKIE_NAME}=; Max-Age=0; Path=/; SameSite=Lax`;
  notify();
}

/** Hero labels ("Day Schools") and URL values -> the values stored in school data ("Day School"). */
export function normalizeType(t: string): "Day School" | "Boarding School" | "Play School" | "" {
  const v = t.trim().toLowerCase();
  if (v === "day schools" || v === "day school" || v === "day") return "Day School";
  if (v === "boarding schools" || v === "boarding school" || v === "full boarding") return "Boarding School";
  if (v === "play school" || v === "play schools" || v === "day-boarding") return "Play School";
  return "";
}

/** School / College data value -> Hero label (used when filters are saved back to cookie). */
export function toHeroType(t: string): SchoolTypeLabel {
  const low = (t || "").trim().toLowerCase();
  if (low.includes("engineering")) return "Engineering Colleges";
  if (low.includes("management")) return "Management Colleges";
  if (low.includes("boarding")) return "Boarding Schools";
  return "Day Schools";
}

/** Home / listing sections list Boarding first: 0 = boarding, 1 = other, 2 = day */
export function typeRank(t: string): number {
  const v = t.toLowerCase();
  const boarding = v.includes("boarding");
  const day = v.includes("day");
  if (boarding && !day) return 0;
  if (boarding && day) return 1;
  return 2;
}

/** Build the clean SEO listing URL from the saved vv_pref cookie. */
export function preferredSchoolsHref(pref?: Preference | null): string {
  const p = pref !== undefined ? pref : readPreference();
  if (!p) return "/schools";
  const rawTypeLower = (p.type || "").toLowerCase();
  const locVal = (p.location || "").trim();
  const locSlug = locVal
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (rawTypeLower.includes("engineering")) {
    return locSlug ? `/engineering-college-in-${locSlug}` : "/schools?type=Engineering";
  }
  if (rawTypeLower.includes("management")) {
    return locSlug ? `/management-college-in-${locSlug}` : "/schools?type=Management";
  }
  const norm = normalizeType(p.type);
  if (norm === "Boarding School") {
    return locSlug ? `/boarding-school-in-${locSlug}` : "/boarding-schools/india";
  }
  if (norm === "Day School") {
    return locSlug ? `/day-school-in-${locSlug}` : "/schools?type=Day+School";
  }
  return "/schools";
}
