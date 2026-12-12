// Admin "Listing SEO Studio" -> website.
// One place that turns (default templates + the per-URL manual override) into the words and the
// show/hide switches of a listing page such as /boarding-schools/karnataka.
//
// Order of power for every text:   manual override for this exact URL  >  existing curated/location
// content (decided by the page)  >  default template of the page type  >  global template  >  built-in text.
import { API_URL } from "./api";

export type TypeKey = "Day School" | "Boarding School" | "Play School";
export type Tri = "inherit" | "show" | "hide";
export type BlockId = "top" | "about" | "highlights" | "reviews" | "faqs" | "sections";
export type SectionId = "gender" | "fees" | "board" | "region" | "city" | "area";
export type Faq = { q: string; a: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = Record<string, any>;
export type ListingSeoPayload = { url: string; data: Loose | null; templates: Loose & { _saved?: string[] } } | null;

export const BLOCK_IDS: BlockId[] = ["top", "about", "highlights", "reviews", "faqs", "sections"];
export const SECTION_IDS: SectionId[] = ["gender", "fees", "board", "region", "city", "area"];
export const SESSION_YEAR = "2027-28";

const TYPE_KEY: Record<TypeKey, "boarding" | "day" | "play"> = { "Boarding School": "boarding", "Day School": "day", "Play School": "play" };
const TYPE_WORD: Record<TypeKey, string> = { "Boarding School": "Boarding", "Day School": "Day", "Play School": "Play" };

export async function fetchListingSeo(path: string): Promise<ListingSeoPayload> {
  try {
    const url = path.startsWith("/") ? path : `/${path}`;
    const res = await fetch(`${API_URL}/listing-seo/?url=${encodeURIComponent(url)}`, { cache: "no-store" });
    if (!res.ok) return null;
    const j = await res.json();
    return j?.ok ? (j as ListingSeoPayload) : null;
  } catch {
    return null;
  }
}

/** "{type} Schools in {location}" -> "Residential Schools in Karnataka". Unknown {words} are left as they are. */
export function fillTemplate(tpl: unknown, vars: Record<string, string | number | undefined>): string {
  if (typeof tpl !== "string") return "";
  return tpl.replace(/\{\{?(\w+)\}?\}/g, (m, k: string) => (vars[k] === undefined ? m : String(vars[k]))).replace(/\s{2,}/g, " ").trim();
}

const filled = (v: unknown) => (typeof v === "string" ? v.trim() !== "" : Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null);

/** global template, then the page type's template on top. Blank values never wipe a value that is set. */
function mergeTemplates(global: Loose = {}, typed: Loose = {}): Loose {
  const out: Loose = { ...global };
  for (const [k, v] of Object.entries(typed)) {
    if (v && typeof v === "object" && !Array.isArray(v)) out[k] = { ...(out[k] ?? {}), ...v };
    else if (filled(v)) out[k] = v;
  }
  return out;
}

const cleanFaqs = (v: unknown, vars: Record<string, string | number | undefined>): Faq[] =>
  (Array.isArray(v) ? v : [])
    .map((f: Loose) => ({ q: fillTemplate(f?.q ?? f?.question, vars), a: fillTemplate(f?.a ?? f?.answer, vars) }))
    .filter((f) => f.q && f.a);
const cleanList = (v: unknown, vars: Record<string, string | number | undefined>): string[] =>
  (Array.isArray(v) ? v : []).map((x) => fillTemplate(x, vars)).filter(Boolean);

export type ListingVars = { state?: string; city?: string; location: string; count: number; board?: string; area?: string };

export type ResolvedListing = {
  /** the word that replaces {type}: "Residential", or Boarding / Day / Play */
  typeWord: string;
  /** "{typeWord} Schools" */
  plural: string;
  /** Number of top schools to show on listing page (default 10) */
  topCount: number;
  /** typed by hand for this exact URL (state / city wise) */
  manual: { metaTitle: string; metaDescription: string; h1: string; subtitle: string; aboutHeading: string; aboutBody: string; topHeading: string; highlightsHeading: string; faqHeading: string; reviewsHeading: string; highlights: string[]; faqs: Faq[] };
  /** default template of this page type */
  tpl: { metaTitle: string; metaDescription: string; h1: string; subtitle: string; aboutHeading: string; aboutBody: string; topHeading: string; highlightsHeading: string; faqHeading: string; reviewsHeading: string; highlights: string[]; faqs: Faq[] };
  block: (id: BlockId) => boolean;
  section: (id: SectionId) => boolean;
  sectionHeading: (id: SectionId) => string | null;
  sectionIntro: (id: SectionId) => string | null;
};

export function resolveListing(payload: ListingSeoPayload, typeKey: TypeKey, v: ListingVars): ResolvedListing {
  const t = payload?.templates;
  // a template counts only after the admin pressed "Save template (Apply)" for it
  const saved: string[] = t?._saved ?? [];
  const key = TYPE_KEY[typeKey];
  const tpl = mergeTemplates(saved.includes("global") ? t?.global : {}, saved.includes(key) ? t?.[key] : {});
  const entry: Loose = payload?.data ?? {};
  const typeWord = String(tpl.typeLabel || "").trim() || TYPE_WORD[typeKey];
  const vars = { type: typeWord, category: `${typeWord} Schools`, state: v.state ?? "", city: v.city ?? "", location: v.location, board: v.board ?? "", area: v.area ?? "", count: v.count, year: SESSION_YEAR };

  const tri = (val: unknown): Tri => (val === "show" || val === "hide" ? val : "inherit");
  const visible = (manual: unknown, base: unknown) => {
    const m = tri(manual);
    return m === "show" ? true : m === "hide" ? false : base !== false;
  };
  const text = (src: Loose, key: string) => fillTemplate(src[key], vars);

  return {
    typeWord,
    plural: `${typeWord} Schools`,
    topCount: Math.max(1, Math.min(50, Number(entry.topCount) || Number(tpl.topCount) || 10)),
    manual: {
      metaTitle: text(entry, "metaTitle"), metaDescription: text(entry, "metaDescription"), h1: text(entry, "title"), subtitle: text(entry, "subtitle"),
      aboutHeading: text(entry, "aboutHeading"), aboutBody: text(entry, "aboutBody"), topHeading: text(entry, "topHeading"),
      highlightsHeading: text(entry, "highlightsHeading"), faqHeading: text(entry, "faqHeading"), reviewsHeading: text(entry, "reviewsHeading"),
      highlights: cleanList(entry.highlights, vars), faqs: cleanFaqs(entry.faqs, vars),
    },
    tpl: {
      metaTitle: text(tpl, "metaTitleTemplate"), metaDescription: text(tpl, "metaDescriptionTemplate"), h1: text(tpl, "h1Template"), subtitle: text(tpl, "heroDescriptionTemplate") || text(tpl, "subtitleTemplate"),
      aboutHeading: text(tpl, "aboutHeading"), aboutBody: text(tpl, "aboutBody"), topHeading: text(tpl, "topHeading"),
      highlightsHeading: text(tpl, "highlightsHeading"), faqHeading: text(tpl, "faqHeading"), reviewsHeading: text(tpl, "reviewsHeading"),
      highlights: cleanList(tpl.highlights, vars), faqs: cleanFaqs(tpl.faqs, vars),
    },
    block: (id) => visible(entry.blocks?.[id], tpl.blocks?.[id]),
    section: (id) => visible(entry.sections?.[id], tpl.sections?.[id]),
    sectionHeading: (id) => text(entry.headings ?? {}, id) || text(tpl, `${id}Heading`) || null,
    sectionIntro: (id) => text(entry.intros ?? {}, id) || text(tpl, `${id}Subtext`) || null,
  };
}