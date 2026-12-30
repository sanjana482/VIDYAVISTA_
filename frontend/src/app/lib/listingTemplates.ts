import { API_URL } from "./api";

export type Tri = "inherit" | "show" | "hide";
export type TypeKey = "Day School" | "Boarding School" | "Engineering" | "Management" | "Play School";
export type BlockId = "top" | "about" | "highlights" | "reviews" | "faqs" | "sections";
export type SectionId = "gender" | "fees" | "board" | "region" | "city" | "area";
export type Faq = { q: string; a: string };
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Loose = Record<string, any>;
export type ListingSeoPayload = { url: string; data: Loose | null; templates: Loose & { _saved?: string[] } } | null;

export const BLOCK_IDS: BlockId[] = ["top", "about", "highlights", "reviews", "faqs", "sections"];
export const SECTION_IDS: SectionId[] = ["gender", "fees", "board", "region", "city", "area"];
export const SESSION_YEAR = "2027-28";

const TYPE_KEY: Record<TypeKey, "boarding" | "day" | "engineering" | "management"> = {
  "Boarding School": "boarding",
  "Day School": "day",
  "Engineering": "engineering",
  "Management": "management",
  "Play School": "day",
};
const TYPE_WORD: Record<TypeKey, string> = {
  "Boarding School": "Boarding",
  "Day School": "Day",
  "Engineering": "Engineering",
  "Management": "Management",
  "Play School": "Day",
};

export async function fetchListingSeo(path: string): Promise<ListingSeoPayload> {
  try {
    const url = path.startsWith("/") ? path : `/${path}`;
    const res = await fetch(`${API_URL}/listing-seo/?url=${encodeURIComponent(url)}`, { next: { revalidate: 120 } });
    if (!res.ok) return null;
    const j = await res.json();
    return j?.ok ? (j as ListingSeoPayload) : null;
  } catch {
    return null;
  }
}

export function fillTemplate(tpl: unknown, vars: Record<string, string | number | undefined>): string {
  if (typeof tpl !== "string") return "";
  return tpl.replace(/\{\{?(\w+)\}?\}/g, (m, k: string) => (vars[k] === undefined ? m : String(vars[k]))).replace(/\s{2,}/g, " ").trim();
}

const filled = (v: unknown) => (typeof v === "string" ? v.trim() !== "" : Array.isArray(v) ? v.length > 0 : v !== undefined && v !== null);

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
  typeWord: string;
  plural: string;
  topCount: number;
  manual: {
    metaTitle: string; metaDescription: string; h1: string; subtitle: string;
    aboutHeading: string; aboutBody: string; topHeading: string; highlightsHeading: string;
    faqHeading: string; reviewsHeading: string; highlights: string[]; faqs: Faq[];
  };
  tpl: {
    metaTitle: string; metaDescription: string; h1: string; subtitle: string;
    aboutHeading: string; aboutBody: string; topHeading: string; highlightsHeading: string;
    faqHeading: string; reviewsHeading: string; highlights: string[]; faqs: Faq[];
  };
  block: (id: BlockId) => boolean;
  section: (id: SectionId) => boolean;
  sectionHeading: (id: SectionId) => string | null;
  sectionIntro: (id: SectionId) => string | null;
};

export function resolveListing(payload: ListingSeoPayload, typeKey: TypeKey, v: ListingVars): ResolvedListing {
  const t = payload?.templates;
  const saved: string[] = t?._saved ?? [];
  const key = TYPE_KEY[typeKey];
  const tpl = mergeTemplates(saved.includes("global") ? t?.global : {}, saved.includes(key) ? t?.[key] : {});
  const entry: Loose = payload?.data ?? {};
  const typeWord = String(tpl.typeLabel || "").trim() || TYPE_WORD[typeKey];
  const isCollege = typeKey === "Engineering" || typeKey === "Management";
  const noun = isCollege ? "Colleges" : "Schools";
  const vars = {
    type: typeWord,
    category: `${typeWord} ${noun}`,
    state: v.state ?? "",
    city: v.city ?? "",
    location: v.location,
    board: v.board ?? "",
    area: v.area ?? "",
    count: v.count,
    year: SESSION_YEAR,
  };
  const tri = (val: unknown): Tri => (val === "show" || val === "hide" ? val : "inherit");
  const visible = (manual: unknown, base: unknown) => {
    const m = tri(manual);
    return m === "show" ? true : m === "hide" ? false : base !== false;
  };
  const text = (src: Loose, k: string) => fillTemplate(src[k], vars);
  return {
    typeWord,
    plural: `${typeWord} ${noun}`,
    topCount: Math.max(1, Math.min(10, Number(entry.topCount) || Number(tpl.topCount) || 10)),
    manual: {
      metaTitle: text(entry, "metaTitle"),
      metaDescription: text(entry, "metaDescription"),
      h1: text(entry, "title"),
      subtitle: text(entry, "subtitle"),
      aboutHeading: text(entry, "aboutHeading"),
      aboutBody: text(entry, "aboutBody"),
      topHeading: text(entry, "topHeading"),
      highlightsHeading: text(entry, "highlightsHeading"),
      faqHeading: text(entry, "faqHeading"),
      reviewsHeading: text(entry, "reviewsHeading"),
      highlights: cleanList(entry.highlights, vars),
      faqs: cleanFaqs(entry.faqs, vars),
    },
    tpl: {
      metaTitle: text(tpl, "metaTitleTemplate"),
      metaDescription: text(tpl, "metaDescriptionTemplate"),
      h1: text(tpl, "h1Template"),
      subtitle: text(tpl, "heroDescriptionTemplate") || text(tpl, "subtitleTemplate"),
      aboutHeading: text(tpl, "aboutHeading"),
      aboutBody: text(tpl, "aboutBody"),
      topHeading: text(tpl, "topHeading"),
      highlightsHeading: text(tpl, "highlightsHeading"),
      faqHeading: text(tpl, "faqHeading"),
      reviewsHeading: text(tpl, "reviewsHeading"),
      highlights: cleanList(tpl.highlights, vars),
      faqs: cleanFaqs(tpl.faqs, vars),
    },
    block: (id) => visible(entry.blocks?.[id], tpl.blocks?.[id]),
    section: (id) => visible(entry.sections?.[id], tpl.sections?.[id]),
    sectionHeading: (id) => text(entry.headings ?? {}, id) || text(tpl, `${id}Heading`) || null,
    sectionIntro: (id) => text(entry.intros ?? {}, id) || text(tpl, `${id}Subtext`) || null,
  };
}
