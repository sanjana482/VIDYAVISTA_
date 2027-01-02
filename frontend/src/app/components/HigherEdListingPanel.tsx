"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { API_URL } from "../lib/api";
import { formatViews } from "../lib/formatViews";
import { resolveListing, type ResolvedListing, type TypeKey } from "../lib/listingTemplates";
import { useListingSeoPayload } from "../lib/useListingSeo";
import {
  collegePath,
  fetchCollegeFacetsClient,
  fetchCollegesClient,
  formatCollegeFee,
  type CollegeFacets,
  type CollegeListItem,
  type HigherEdSection,
} from "../lib/collegesApi";
import AboutReadMore from "./AboutReadMore";
import CornerRibbon from "./CornerRibbon";
import Icon, { Stars } from "./Icon";
import ListingDescription from "./ListingDescription";
import ListingHelplineBar from "./ListingHelplineBar";
import ListingEditorialBlock from "./ListingEditorialBlock";
import SchoolSkeletonCard from "./SchoolSkeletonCard";

type SwitchCat = "all" | "boarding" | "day" | "engineering" | "management";

type Props = {
  initialSection: HigherEdSection;
  initialState?: string;
  initialCity?: string;
  onSwitchCategory?: (cat: SwitchCat) => void;
};

type CollegeFilters = {
  q: string;
  states: string[];
  cities: string[];
  exams: string[];
  ownerships: string[];
  instTypes: string[];
  minFee: string;
  maxFee: string;
};

const EMPTY_FILTERS: CollegeFilters = {
  q: "",
  states: [],
  cities: [],
  exams: [],
  ownerships: [],
  instTypes: [],
  minFee: "",
  maxFee: "",
};

const PAGE_SIZE = 10;

const FEE_PRESETS = [
  { label: "Below ₹1 Lakh", max: "100000" },
  { label: "Below ₹3 Lakh", max: "300000" },
  { label: "Below ₹5 Lakh", max: "500000" },
  { label: "Below ₹10 Lakh", max: "1000000" },
];

const HERO_GRADIENTS: [string, string][] = [
  ["#0795DC", "#0B4D78"],
  ["#EC0E58", "#9B0A3B"],
  ["#0E7490", "#0B2A47"],
  ["#6D28D9", "#3B1578"],
];

function splitCsv(val: string | null): string[] {
  return (val || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function getMonogram(name: string): string {
  const words = name.replace(/[^a-zA-Z\s]/g, "").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase() || "VV";
}

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border-t border-[#E1E7EE] py-3 first:border-t-0 first:pt-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left text-xs font-extrabold uppercase tracking-wider text-[#0B2A47]"
      >
        <span>{title}</span>
        <span className={`text-[#0A7BBF] transition ${open ? "" : "-rotate-90"}`}>⌄</span>
      </button>
      {open && <div className="mt-2 space-y-0.5">{children}</div>}
    </div>
  );
}

function RadioRow({
  label,
  checked,
  onPick,
  count,
}: {
  label: string;
  checked: boolean;
  onPick: () => void;
  count?: number;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2 text-sm text-[#4E5A68] transition hover:bg-[#F1F8FC]">
      <input type="radio" checked={checked} onClick={onPick} onChange={() => {}} className="h-4 w-4 accent-[#0795DC]" />
      <span className="flex-1">{label}</span>
      {typeof count === "number" && <span className="text-xs text-[#8896A6]">{count}</span>}
    </label>
  );
}

type OptItem = { name: string; count?: number };

function CheckList({
  noun,
  options,
  selected,
  onToggle,
  searchable = false,
  limit = 6,
}: {
  noun: string;
  options: OptItem[];
  selected: string[];
  onToggle: (val: string) => void;
  searchable?: boolean;
  limit?: number;
}) {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.name.toLowerCase().includes(q));
  }, [options, search]);

  const shown = expanded || search.trim() ? filtered : filtered.slice(0, limit);

  if (options.length === 0) {
    return <p className="px-1 py-1.5 text-xs text-[#8896A6]">No {noun} available for current selection</p>;
  }

  return (
    <div>
      {searchable && options.length > 5 && (
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={`Search ${noun}...`}
          className="mb-1.5 h-9 w-full rounded-lg border border-[#D6DDE5] bg-[#FAFBFD] px-2.5 text-xs text-[#0B2A47] outline-none placeholder:text-[#8896A6] focus:border-[#0795DC]"
        />
      )}
      <div className="max-h-56 space-y-0.5 overflow-y-auto pr-1">
        {shown.map((opt) => {
          const isChecked = selected.some((s) => s.toLowerCase() === opt.name.toLowerCase());
          return (
            <label
              key={opt.name}
              className="flex cursor-pointer items-center gap-2.5 rounded-lg px-1 py-1.5 text-sm text-[#4E5A68] transition hover:bg-[#F1F8FC]"
            >
              <input
                type="checkbox"
                checked={isChecked}
                onChange={() => onToggle(opt.name)}
                className="h-4 w-4 rounded accent-[#0795DC]"
              />
              <span className="flex-1 truncate">{opt.name}</span>
              {typeof opt.count === "number" && (
                <span className="text-xs font-medium text-[#8896A6]">{opt.count}</span>
              )}
            </label>
          );
        })}
      </div>
      {filtered.length > limit && !search.trim() && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="mt-1 px-1 text-xs font-bold text-[#0A7BBF] hover:underline"
        >
          {expanded ? "Show fewer" : `+${filtered.length - limit} more ${noun}`}
        </button>
      )}
    </div>
  );
}

function CollegeHeroSpotlight({
  colleges,
  section,
}: {
  colleges: CollegeListItem[];
  section: HigherEdSection;
}) {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    setIdx(0);
  }, [colleges.length, section]);

  useEffect(() => {
    if (paused || colleges.length < 2) return;
    const id = window.setInterval(() => setIdx((p) => (p + 1) % colleges.length), 5000);
    return () => window.clearInterval(id);
  }, [paused, colleges.length]);

  if (!colleges.length) return null;
  const c = colleges[idx % colleges.length];
  const [c1, c2] = HERO_GRADIENTS[c.id % HERO_GRADIENTS.length];
  const feeStr = formatCollegeFee(c.min_fee_inr, c.max_fee_inr);
  const views = Number(c.effective_views || 0);
  const where = [c.city, c.state].filter(Boolean).join(", ");
  const tagPrimary =
    (c.exams && c.exams[0]) || c.ownership || (section === "engineering" ? "B.Tech / M.Tech" : "MBA / PGDM");

  return (
    <aside
      className="relative w-full max-w-[460px] overflow-hidden rounded-[22px] border border-[#E3EAF2] bg-white shadow-[0_18px_50px_rgba(15,39,66,.12)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="flex items-center justify-between px-4 py-3">
        <span className="inline-flex items-center gap-2 text-xs font-extrabold text-[#0795DC]">
          <span className="h-2 w-2 rounded-full bg-[#0795DC]" />
          Featured {section === "engineering" ? "Engineering" : "Management"} Colleges
        </span>
        {colleges.length > 1 && (
          <div className="flex gap-1.5">
            <button
              type="button"
              aria-label="Previous featured college"
              onClick={() => setIdx((p) => (p - 1 + colleges.length) % colleges.length)}
              className="h-7 w-7 rounded-full border border-[#D5DFEA] bg-white text-xs font-bold text-[#0F2742] hover:border-[#0795DC]"
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Next featured college"
              onClick={() => setIdx((p) => (p + 1) % colleges.length)}
              className="h-7 w-7 rounded-full border border-[#D5DFEA] bg-white text-xs font-bold text-[#0F2742] hover:border-[#0795DC]"
            >
              →
            </button>
          </div>
        )}
      </div>

      <div
        className="relative flex min-h-[128px] items-end justify-between gap-3 px-5 pb-5 pt-11 text-white"
        style={{ backgroundImage: `linear-gradient(120deg, ${c1}, ${c2})` }}
      >
        <span className="absolute left-5 top-3.5 rounded-full bg-[#FBBF24] px-2.5 py-1 text-[11px] font-extrabold text-[#3B2A00]">
          ★ Featured partner
        </span>
        {Number(c.effective_rating || 0) > 0 && (
          <span className="absolute right-4 top-3.5 rounded-full bg-black/30 px-2.5 py-0.5 text-xs font-extrabold">
            {Number(c.effective_rating).toFixed(1)} ★
          </span>
        )}
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-lg font-extrabold leading-snug">{c.name}</h3>
          <p className="mt-1 truncate text-xs text-white/90">{where}</p>
        </div>
        <span
          className="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-2xl bg-white/95 text-lg font-black shadow-md"
          style={{ color: c1 }}
        >
          {c.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={c.logo_url} alt="" className="h-full w-full object-contain p-1" />
          ) : (
            getMonogram(c.name)
          )}
        </span>
      </div>

      <div className="px-5 pb-2 pt-3.5">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-lg bg-[#E7F3FB] px-2.5 py-1 text-xs font-bold text-[#0A69A8]">{tagPrimary}</span>
          {c.institution_type && (
            <span className="rounded-lg bg-[#F1F5F9] px-2.5 py-1 text-xs font-bold text-[#334155]">
              {c.institution_type}
            </span>
          )}
          {views > 0 && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#CBE7F8] bg-[#EEF6FC] px-2.5 py-1 text-xs font-bold text-[#0A5C91]">
              <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <span>{formatViews(views)} views</span>
            </span>
          )}
        </div>

        <div className="mt-4 flex items-end justify-between gap-3 pb-3">
          <div>
            <small className="block text-xs text-[#64748B]">
              {feeStr !== "On enquiry" ? "Annual / Course Fee" : c.average_package_lpa ? "Avg Placement Package" : "Fees"}
            </small>
            <b className="text-xl font-extrabold text-[#0F2742]">
              {feeStr !== "On enquiry"
                ? feeStr
                : c.average_package_lpa
                  ? `₹${c.average_package_lpa} LPA`
                  : "Ask college"}
            </b>
          </div>
          <Link
            href={collegePath(c)}
            className="rounded-full bg-[#E11D48] px-5 py-2.5 text-sm font-extrabold text-white shadow-md shadow-[#E11D48]/25 transition hover:bg-[#CF1040]"
          >
            Enquire now
          </Link>
        </div>
      </div>

      {colleges.length > 1 && (
        <div className="flex items-center justify-center gap-1.5 pb-4">
          {colleges.map((x, i) => (
            <button
              key={x.id}
              type="button"
              aria-label={`Show ${x.name}`}
              onClick={() => setIdx(i)}
              className={`h-2 rounded-full transition-all ${i === idx ? "w-6 bg-[#0795DC]" : "w-2 bg-[#CBD5E1]"}`}
            />
          ))}
        </div>
      )}
    </aside>
  );
}

export default function HigherEdListingPanel({ initialSection, initialState, initialCity, onSwitchCategory }: Props) {
  const router = useRouter();
  const handleCategorySwitch = (cat: SwitchCat) => {
    if (onSwitchCategory) {
      handleCategorySwitch(cat);
      return;
    }
    if (cat === "engineering") router.push("/schools?type=Engineering");
    else if (cat === "management") router.push("/schools?type=Management");
    else if (cat === "boarding") router.push("/schools?type=Boarding+School");
    else if (cat === "day") router.push("/schools?type=Day+School");
    else router.push("/schools");
  };
  const searchParams = useSearchParams();
  const seoPayload = useListingSeoPayload();

  const section: HigherEdSection = initialSection;
  const isEng = section === "engineering";
  const typeKey: TypeKey = isEng ? "Engineering" : "Management";

  // Read filters from URL searchParams
  const urlFilters = useMemo<CollegeFilters>(() => {
    return {
      q: searchParams.get("q") || "",
      states: splitCsv(searchParams.get("state") || initialState || null),
      cities: splitCsv(searchParams.get("city") || initialCity || null),
      exams: splitCsv(searchParams.get("exam")),
      ownerships: splitCsv(searchParams.get("ownership")),
      instTypes: splitCsv(searchParams.get("institution_type") || searchParams.get("instituteType")),
      minFee: searchParams.get("minFee") || "",
      maxFee: searchParams.get("maxFee") || "",
    };
  }, [searchParams, initialState, initialCity]);

  const [applied, setApplied] = useState<CollegeFilters>(urlFilters);
  const [draft, setDraft] = useState<CollegeFilters>(urlFilters);
  const [heroSearch, setHeroSearch] = useState(urlFilters.q);
  const [sort, setSort] = useState(searchParams.get("sort") || "recommended");
  const [page, setPage] = useState(Math.max(1, Number(searchParams.get("page") || 1) || 1));
  const [showFilters, setShowFilters] = useState(false);

  // Sync URL -> state when navigation happens externally (Navbar / Hero / Categories)
  useEffect(() => {
    setApplied(urlFilters);
    setDraft(urlFilters);
    setHeroSearch(urlFilters.q);
    setSort(searchParams.get("sort") || "recommended");
    setPage(Math.max(1, Number(searchParams.get("page") || 1) || 1));
  }, [urlFilters, searchParams]);

  // Facets (Base for states/exams/ownership/types + Cascaded cities for draftStates)
  const [facets, setFacets] = useState<CollegeFacets>({
    counts: { total: 0, engineering: 0, management: 0 },
    states: [],
    cities: [],
    ownerships: [],
    institutionTypes: [],
    exams: [],
  });
  const [cityFacets, setCityFacets] = useState<Array<{ name: string; count: number }>>([]);

  useEffect(() => {
    let alive = true;
    fetchCollegeFacetsClient(section).then((f) => {
      if (alive) {
        setFacets(f);
        if (draft.states.length === 0) setCityFacets(f.cities);
      }
    });
    return () => {
      alive = false;
    };
  }, [section]);

  // Cascade cities whenever draft.states changes!
  useEffect(() => {
    let alive = true;
    fetchCollegeFacetsClient(section, draft.states).then((f) => {
      if (!alive) return;
      setCityFacets(f.cities);
      // Drop any selected draft cities that don't belong to the selected states
      if (draft.states.length > 0) {
        const validSet = new Set(f.cities.map((c) => c.name.toLowerCase()));
        setDraft((prev) => {
          const filteredCities = prev.cities.filter((ct) => validSet.has(ct.toLowerCase()));
          return filteredCities.length === prev.cities.length ? prev : { ...prev, cities: filteredCities };
        });
      }
    });
    return () => {
      alive = false;
    };
  }, [section, draft.states.join(",")]);

  // Main college results
  const [colleges, setColleges] = useState<CollegeListItem[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: PAGE_SIZE, pages: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    fetchCollegesClient({
      section,
      q: applied.q || undefined,
      state: applied.states.length ? applied.states.join(",") : undefined,
      city: applied.cities.length ? applied.cities.join(",") : undefined,
      exam: applied.exams.length ? applied.exams.join(",") : undefined,
      ownership: applied.ownerships.length ? applied.ownerships.join(",") : undefined,
      institution_type: applied.instTypes.length ? applied.instTypes.join(",") : undefined,
      minFee: applied.minFee || undefined,
      maxFee: applied.maxFee || undefined,
      sort,
      page,
      limit: PAGE_SIZE,
    })
      .then((res) => {
        if (!alive) return;
        setColleges(res.data);
        setMeta(res.meta);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [section, applied, sort, page]);

  // Strictly Admin-Featured colleges for Hero Spotlight (ZERO fallback to non-featured!)
  const [featuredColleges, setFeaturedColleges] = useState<CollegeListItem[]>([]);
  useEffect(() => {
    let alive = true;
    fetchCollegesClient({
      section,
      featured: 1,
      state: applied.states.length ? applied.states.join(",") : undefined,
      city: applied.cities.length ? applied.cities.join(",") : undefined,
      limit: 8,
      sort: "rating",
    }).then((res) => {
      if (!alive) return;
      const strictLocal = res.data.filter((c) => c.is_featured);
      if (strictLocal.length > 0) {
        setFeaturedColleges(strictLocal);
      } else if (applied.states.length || applied.cities.length) {
        // Still only featured colleges of this same category, never random ones
        fetchCollegesClient({ section, featured: 1, limit: 8, sort: "rating" }).then((allFeat) => {
          if (alive) setFeaturedColleges(allFeat.data.filter((c) => c.is_featured));
        });
      } else {
        setFeaturedColleges([]);
      }
    });
    return () => {
      alive = false;
    };
  }, [section, applied.states.join(","), applied.cities.join(",")]);

  // Strictly Top 10 Colleges for below-listing "Top 10" section (respects selected location)
  const [topColleges, setTopColleges] = useState<CollegeListItem[]>([]);
  useEffect(() => {
    let alive = true;
    fetchCollegesClient({
      section,
      state: applied.states.length ? applied.states.join(",") : undefined,
      city: applied.cities.length ? applied.cities.join(",") : undefined,
      limit: 10,
      sort: "rating",
    }).then((res) => {
      if (alive) setTopColleges(res.data.slice(0, 10));
    });
    return () => {
      alive = false;
    };
  }, [section, applied.states.join(","), applied.cities.join(",")]);

  // Quick Enquiry Modal state
  const [enquireCollege, setEnquireCollege] = useState<CollegeListItem | null>(null);
  const [enqName, setEnqName] = useState("");
  const [enqPhone, setEnqPhone] = useState("");
  const [enqCourse, setEnqCourse] = useState("");
  const [enqBusy, setEnqBusy] = useState(false);
  const [enqSent, setEnqSent] = useState("");
  const [enqErr, setEnqErr] = useState("");

  async function submitQuickEnquiry(e: FormEvent) {
    e.preventDefault();
    if (!enquireCollege) return;
    setEnqErr("");
    setEnqSent("");
    if (!enqName.trim() || enqPhone.replace(/\D/g, "").length < 10) {
      setEnqErr("Please enter your name and valid 10-digit mobile number.");
      return;
    }
    setEnqBusy(true);
    try {
      const base = API_URL.replace(/\/$/, "");
      const res = await fetch(`${base}/enquiries/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName: enquireCollege.name,
          parentName: enqName.trim(),
          mobile: enqPhone.trim(),
          city: enquireCollege.city || "",
          className: enqCourse || (isEng ? "B.Tech / Engineering" : "MBA / Management"),
          note: `College Listing Enquiry (${typeKey}) — ${enquireCollege.slug}`,
          source: `/schools?type=${typeKey}`,
        }),
      });
      if (!res.ok) throw new Error("Failed");
      setEnqSent("Enquiry sent! A VidyaVista counsellor will contact you shortly.");
      setEnqName("");
      setEnqPhone("");
    } catch {
      setEnqErr("Could not submit right now. Please try again.");
    } finally {
      setEnqBusy(false);
    }
  }

  // Push URL state cleanly
  const syncUrl = useCallback(
    (next: CollegeFilters, nextSort = sort, nextPage = 1) => {
      const qs = new URLSearchParams();
      qs.set("type", isEng ? "Engineering" : "Management");
      if (next.q.trim()) qs.set("q", next.q.trim());
      if (next.states.length) qs.set("state", next.states.join(","));
      if (next.cities.length) qs.set("city", next.cities.join(","));
      if (next.exams.length) qs.set("exam", next.exams.join(","));
      if (next.ownerships.length) qs.set("ownership", next.ownerships.join(","));
      if (next.instTypes.length) qs.set("institution_type", next.instTypes.join(","));
      if (next.minFee) qs.set("minFee", next.minFee);
      if (next.maxFee) qs.set("maxFee", next.maxFee);
      if (nextSort && nextSort !== "recommended") qs.set("sort", nextSort);
      if (nextPage > 1) qs.set("page", String(nextPage));
      router.replace(`/schools?${qs.toString()}`, { scroll: false });
    },
    [isEng, router, sort]
  );

  const applyDraft = () => {
    setApplied(draft);
    setPage(1);
    setShowFilters(false);
    syncUrl(draft, sort, 1);
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
  };

  const clearAll = () => {
    setDraft(EMPTY_FILTERS);
    setApplied(EMPTY_FILTERS);
    setHeroSearch("");
    setSort("recommended");
    setPage(1);
    setShowFilters(false);
    router.replace(`/schools?type=${isEng ? "Engineering" : "Management"}`, { scroll: false });
  };

  const toggleDraft = (
    key: "states" | "cities" | "exams" | "ownerships" | "instTypes",
    val: string
  ) => {
    setDraft((prev) => {
      const exists = prev[key].some((x) => x.toLowerCase() === val.toLowerCase());
      return {
        ...prev,
        [key]: exists ? prev[key].filter((x) => x.toLowerCase() !== val.toLowerCase()) : [...prev[key], val],
      };
    });
  };

  const removeAppliedFilter = (
    key: "states" | "cities" | "exams" | "ownerships" | "instTypes" | "q" | "fee",
    val?: string
  ) => {
    let next: CollegeFilters;
    if (key === "q") next = { ...applied, q: "" };
    else if (key === "fee") next = { ...applied, minFee: "", maxFee: "" };
    else next = { ...applied, [key]: applied[key].filter((x) => x.toLowerCase() !== (val || "").toLowerCase()) };
    setApplied(next);
    setDraft(next);
    if (key === "q") setHeroSearch("");
    setPage(1);
    syncUrl(next, sort, 1);
  };

  const onHeroSubmit = (e: FormEvent) => {
    e.preventDefault();
    const next = { ...draft, q: heroSearch.trim() };
    setDraft(next);
    setApplied(next);
    setPage(1);
    syncUrl(next, sort, 1);
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
  };

  // Dynamic Location & SEO copy resolution (Admin Listing SEO Studio!)
  const locName = applied.cities[0] || applied.states[0] || "India";
  const categoryTotal = isEng ? facets.counts.engineering : facets.counts.management;
  const shownTotal = meta.total || categoryTotal;

  const resolvedSeo: ResolvedListing = useMemo(
    () =>
      resolveListing(seoPayload, typeKey, {
        location: locName,
        state: applied.states[0],
        city: applied.cities[0],
        count: shownTotal,
      }),
    [seoPayload, typeKey, locName, applied.states, applied.cities, shownTotal]
  );

  const h1Text =
    resolvedSeo.manual.h1 ||
    resolvedSeo.tpl.h1 ||
    `Best ${typeKey} Colleges in ${locName} 2027-28`;

  const titleParts =
    h1Text.match(/^(.*?\bin\s+)(.+)$/i) ||
    h1Text.match(/^(.*?)\s+(20\d\d-\d\d)$/) ||
    h1Text.match(/^(.*\S)\s+(\S+)$/);

  const heroDesc =
    resolvedSeo.manual.subtitle ||
    resolvedSeo.tpl.subtitle ||
    (isEng
      ? `Looking for the best Engineering colleges in ${locName}? VidyaVista lists ${shownTotal}+ B.Tech & M.Tech colleges in ${locName}. Compare JEE/State CET cutoffs, fees, average placement packages and enquire directly for 2027-28 admission.`
      : `Explore premier Management (MBA / PGDM) colleges in ${locName}. VidyaVista lists ${shownTotal}+ business schools in ${locName}. Compare CAT/MAT/XAT cutoffs, fees, ROI, average CTC packages and apply directly for 2027-28 admission.`);

  const badgeText =
    seoPayload?.data?.badge ||
    (isEng ? "Find top engineering colleges" : "Find top MBA & PGDM colleges");

  // Dynamic About, Highlights, Top 10, FAQs
  const aboutHeading =
    resolvedSeo.manual.aboutHeading ||
    resolvedSeo.tpl.aboutHeading ||
    `About ${typeKey} Colleges in ${locName}`;

  const feeNumbers = colleges.map((c) => c.min_fee_inr || 0).filter((f) => f > 0);
  const minListedFee = feeNumbers.length ? Math.min(...feeNumbers) : 0;
  const maxListedFee = Math.max(...colleges.map((c) => c.max_fee_inr || c.min_fee_inr || 0), 0);
  const avgPackages = colleges.map((c) => Number(c.average_package_lpa || 0)).filter((p) => p > 0);
  const avgCtcSummary = avgPackages.length
    ? (avgPackages.reduce((a, b) => a + b, 0) / avgPackages.length).toFixed(1)
    : "";
  const topExamsSummary = facets.exams
    .slice(0, 5)
    .map((e) => e.name)
    .join(", ");

  const aboutBody =
    resolvedSeo.manual.aboutBody ||
    resolvedSeo.tpl.aboutBody ||
    `VidyaVista brings together ${shownTotal} verified ${typeKey} colleges in ${locName}${topExamsSummary ? ` accepting ${topExamsSummary}` : ""}. Students and parents can compare tuition fees${minListedFee ? ` starting from ${formatCollegeFee(minListedFee, maxListedFee)}` : ""}, course specializations, average placement packages, verified campus details, and real campus view trends before shortlisting and applying directly with zero brokerage.`;

  const highlightsHeading =
    resolvedSeo.manual.highlightsHeading ||
    resolvedSeo.tpl.highlightsHeading ||
    `Key highlights of ${typeKey} Colleges in ${locName}`;

  const highlightsList =
    resolvedSeo.manual.highlights.length > 0
      ? resolvedSeo.manual.highlights
      : resolvedSeo.tpl.highlights.length > 0
        ? resolvedSeo.tpl.highlights
        : [
            `${shownTotal}+ ${typeKey.toLowerCase()} colleges listed in ${locName}`,
            ...(topExamsSummary ? [`Accepted entrance exams: ${topExamsSummary}`] : []),
            ...(minListedFee
              ? [`Annual/course fees from ${formatCollegeFee(minListedFee, maxListedFee)}`]
              : ["Compare private, autonomous & government college fee slabs"]),
            ...(avgCtcSummary
              ? [`Average placement CTC around ₹${avgCtcSummary} LPA across top campuses`]
              : ["Verified placement statistics & top corporate recruiters"]),
            ...(facets.states.length > 0 && locName === "India"
              ? [`Covers ${facets.states.length}+ states including ${facets.states.slice(0, 3).map((s) => s.name).join(", ")}`]
              : [`Explore top localities & cities across ${locName}`]),
          ];

  const topHeading =
    resolvedSeo.manual.topHeading ||
    resolvedSeo.tpl.topHeading ||
    `Top 10 ${typeKey} Colleges in ${locName}`;

  const top10List = topColleges.slice(0, Math.min(10, resolvedSeo.topCount || 10));

  const faqHeading =
    resolvedSeo.manual.faqHeading ||
    resolvedSeo.tpl.faqHeading ||
    `FAQs about ${typeKey} Colleges in ${locName}`;

  const faqList =
    resolvedSeo.manual.faqs.length > 0
      ? resolvedSeo.manual.faqs
      : resolvedSeo.tpl.faqs.length > 0
        ? resolvedSeo.tpl.faqs
        : [
            {
              q: `How many ${typeKey} colleges are listed in ${locName} on VidyaVista?`,
              a: `Currently ${shownTotal}+ ${typeKey.toLowerCase()} colleges in ${locName} are available on VidyaVista with course fees, entrance exam details, placements and direct admission enquiry support.`,
            },
            {
              q: `Which entrance exams are accepted by ${typeKey} colleges in ${locName}?`,
              a: topExamsSummary
                ? `Major entrance exams accepted include ${topExamsSummary}. Use the Entrance Exam filter on the left to narrow down colleges accepting your exam score.`
                : isEng
                  ? "Major exams accepted include JEE Main, JEE Advanced, GATE, and state engineering CETs."
                  : "Major exams accepted include CAT, MAT, XAT, CMAT, ATMA and state management ICET exams.",
            },
            {
              q: `What is the typical fee structure for ${typeKey} programs in ${locName}?`,
              a: minListedFee
                ? `Tuition fees in ${locName} start around ${formatCollegeFee(minListedFee)} and vary based on government vs private ownership, specialization, and hostel facilities.`
                : "Fees vary between government/public institutes and private universities. Open any college profile or click Enquire for the complete fee breakdown.",
            },
            {
              q: `Can I apply directly to ${typeKey} colleges through VidyaVista?`,
              a: "Yes. Click the Enquire button on any college card or profile page to get direct counselling, fee brochures, scholarship options, and 2027-28 admission assistance.",
            },
          ];

  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.title = resolvedSeo.manual.metaTitle || resolvedSeo.tpl.metaTitle || `${h1Text} | VidyaVista`;
    }
  }, [resolvedSeo.manual.metaTitle, resolvedSeo.tpl.metaTitle, h1Text]);

  const activeCount =
    applied.states.length +
    applied.cities.length +
    applied.exams.length +
    applied.ownerships.length +
    applied.instTypes.length +
    (applied.minFee || applied.maxFee ? 1 : 0) +
    (applied.q ? 1 : 0);

  const numInput =
    "h-11 w-full rounded-xl border border-[#D6DDE5] bg-white px-3 text-sm text-[#0B2A47] outline-none placeholder:text-[#8896A6] focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15";

  const renderFilterGroups = (isMobile = false) => (
    <>
      <FilterGroup title="Category / Type">
        <RadioRow label="All Schools" checked={false} onPick={() => { if (isMobile) setShowFilters(false); handleCategorySwitch("all"); }} />
        <RadioRow label="Boarding School" checked={false} onPick={() => { if (isMobile) setShowFilters(false); handleCategorySwitch("boarding"); }} />
        <RadioRow label="Day School" checked={false} onPick={() => { if (isMobile) setShowFilters(false); handleCategorySwitch("day"); }} />
        <RadioRow
          label="Engineering Colleges"
          checked={isEng}
          count={facets.counts.engineering}
          onPick={() => { if (isMobile) setShowFilters(false); if (!isEng) handleCategorySwitch("engineering"); }}
        />
        <RadioRow
          label="Management Colleges"
          checked={!isEng}
          count={facets.counts.management}
          onPick={() => { if (isMobile) setShowFilters(false); if (isEng) handleCategorySwitch("management"); }}
        />
      </FilterGroup>

      <FilterGroup title="State">
        <CheckList
          noun="states"
          searchable
          options={facets.states}
          selected={draft.states}
          onToggle={(v) => toggleDraft("states", v)}
        />
      </FilterGroup>

      <FilterGroup title={draft.states.length === 1 ? `City in ${draft.states[0]}` : "City"}>
        <CheckList
          noun="cities"
          searchable
          options={cityFacets}
          selected={draft.cities}
          onToggle={(v) => toggleDraft("cities", v)}
        />
      </FilterGroup>

      <FilterGroup title={isEng ? "Engineering Exams" : "Management Exams"}>
        <CheckList
          noun="exams"
          searchable
          options={facets.exams}
          selected={draft.exams}
          onToggle={(v) => toggleDraft("exams", v)}
        />
      </FilterGroup>

      <FilterGroup title="Ownership">
        <CheckList
          noun="ownership types"
          options={facets.ownerships}
          selected={draft.ownerships}
          onToggle={(v) => toggleDraft("ownerships", v)}
        />
      </FilterGroup>

      <FilterGroup title="Annual Fees">
        <div className="grid grid-cols-2 gap-2 pb-2">
          <input
            inputMode="numeric"
            placeholder="Min ₹"
            value={draft.minFee}
            onChange={(e) => setDraft({ ...draft, minFee: e.target.value.replace(/\D/g, "") })}
            className={numInput}
          />
          <input
            inputMode="numeric"
            placeholder="Max ₹"
            value={draft.maxFee}
            onChange={(e) => setDraft({ ...draft, maxFee: e.target.value.replace(/\D/g, "") })}
            className={numInput}
          />
        </div>
        {FEE_PRESETS.map((p) => {
          const picked = draft.maxFee === p.max && !draft.minFee;
          return (
            <RadioRow
              key={p.label}
              label={p.label}
              checked={picked}
              onPick={() => setDraft({ ...draft, minFee: "", maxFee: picked ? "" : p.max })}
            />
          );
        })}
      </FilterGroup>

      {facets.institutionTypes.length > 0 && (
        <FilterGroup title="Institute Type">
          <CheckList
            noun="institute types"
            searchable
            options={facets.institutionTypes}
            selected={draft.instTypes}
            onToggle={(v) => toggleDraft("instTypes", v)}
          />
        </FilterGroup>
      )}
    </>
  );

  return (
    <div className="bg-white">
      {/* ================= HERO SECTION (Matches SchoolsHero.tsx) ================= */}
      <section className="relative z-40 bg-gradient-to-br from-[#E6F4FC] via-white to-[#FDE8EF]">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#0795DC]/10 blur-3xl" />
          <div className="absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-[#EC0E58]/10 blur-3xl" />
        </div>

        <div className="relative mx-auto max-w-[1720px] px-4 sm:px-6 pb-10 pt-6 lg:px-8 xl:px-12">
          <nav aria-label="Breadcrumb" className="text-sm text-[#5C6A7B]">
            <Link href="/" className="hover:text-[#0A7BBF]">Home</Link>
            <span className="mx-2">›</span>
            <Link href="/schools" className="hover:text-[#0A7BBF]">Schools & Colleges</Link>
            <span className="mx-2">›</span>
            <span className="font-semibold text-[#0B2A47]">{typeKey} Colleges</span>
            {locName !== "India" && (
              <>
                <span className="mx-2">›</span>
                <span className="text-[#0B2A47]">{locName}</span>
              </>
            )}
          </nav>

          <div className="mt-8 grid items-center gap-10 lg:grid-cols-[1.25fr_0.75fr]">
            <div>
              <span className="inline-flex rounded-full border border-[#D6DDE5] bg-white px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0A5C91] shadow-sm">
                {badgeText}
              </span>

              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#0B2A47] sm:text-5xl">
                {titleParts ? (
                  <>
                    {titleParts[1].trimEnd()}{" "}
                    <span className="bg-gradient-to-r from-[#0795DC] to-[#EC0E58] bg-clip-text text-transparent">
                      {titleParts[2]}
                    </span>
                  </>
                ) : (
                  h1Text
                )}
              </h1>

              <div className="mt-5">
                <ListingDescription key={heroDesc} description={heroDesc} maxLength={180} />
              </div>

              <div className="mt-6 flex flex-wrap gap-3 text-sm text-[#4E5A68]">
                <span className="rounded-full border border-[#D6DDE5] bg-white px-4 py-2 shadow-sm">
                  <strong className="font-extrabold text-[#0A5C91]">{shownTotal}</strong> {typeKey.toLowerCase()} colleges
                </span>
                <span className="rounded-full border border-[#D6DDE5] bg-white px-4 py-2 shadow-sm">
                  <strong className="font-extrabold text-[#0A5C91]">
                    {applied.states.length > 0 ? cityFacets.length : facets.states.length}
                  </strong>{" "}
                  {applied.states.length > 0 ? "cities" : "states"}
                </span>
                <span className="rounded-full border border-[#D6DDE5] bg-white px-4 py-2 shadow-sm">
                  <strong className="font-extrabold text-[#0A5C91]">{facets.exams.length}</strong> entrance exams
                </span>
                <span className="rounded-full border border-[#D6DDE5] bg-white px-4 py-2 font-semibold shadow-sm">
                  Fees · Placements · Admission
                </span>
              </div>
            </div>

            {/* Strictly Featured Spotlight if marked in Admin, else HeroVisual-style Summary Card */}
            <div className="flex flex-col items-center gap-3 lg:items-end">
              {featuredColleges.length > 0 ? (
                <CollegeHeroSpotlight colleges={featuredColleges} section={section} />
              ) : (
                <div className="w-full max-w-[460px] rounded-[22px] border border-[#DCE6F0] bg-white p-6 shadow-[0_18px_50px_rgba(15,39,66,.10)]">
                  <div className="flex items-center justify-between border-b border-[#EDF2F7] pb-3.5">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-[#0795DC]">
                      {typeKey} Snapshot · {locName}
                    </span>
                    <span className="rounded-full bg-[#E1F1FA] px-2.5 py-1 text-[11px] font-bold text-[#0A5C91]">
                      2027-28 Verified
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-2xl bg-[#F6FAFD] p-3.5 border border-[#E5EEF6]">
                      <div className="text-[11px] font-bold uppercase text-[#64748B]">Colleges Listed</div>
                      <div className="mt-1 text-2xl font-extrabold text-[#0B2A47]">{shownTotal}+</div>
                    </div>
                    <div className="rounded-2xl bg-[#FFF5F8] p-3.5 border border-[#FCD4E2]">
                      <div className="text-[11px] font-bold uppercase text-[#8A7A82]">Avg Package</div>
                      <div className="mt-1 text-2xl font-extrabold text-[#C8104F]">
                        {avgCtcSummary ? `₹${avgCtcSummary} LPA` : "Verified"}
                      </div>
                    </div>
                  </div>
                  {facets.exams.length > 0 && (
                    <div className="mt-4">
                      <div className="text-[11px] font-bold uppercase text-[#64748B] mb-2">Accepted Entrance Exams</div>
                      <div className="flex flex-wrap gap-1.5">
                        {facets.exams.slice(0, 6).map((ex) => (
                          <button
                            key={ex.name}
                            type="button"
                            onClick={() => {
                              const next = { ...EMPTY_FILTERS, ...applied, exams: [ex.name] };
                              setDraft(next);
                              setApplied(next);
                              setPage(1);
                              syncUrl(next, sort, 1);
                              document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
                            }}
                            className="rounded-lg bg-[#EEF6FC] px-2.5 py-1 text-xs font-bold text-[#0A5C91] hover:bg-[#0795DC] hover:text-white transition"
                          >
                            {ex.name}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Count strip under right card */}
              <div className="grid w-full max-w-[460px] grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-[#D6DDE5] bg-white/90 px-2 py-2 shadow-sm">
                  <div className="text-base font-extrabold text-[#0A5C91]">{shownTotal}</div>
                  <div className="text-[11px] leading-tight text-[#5C6A7B]">{typeKey} in {locName}</div>
                </div>
                <div className="rounded-xl border border-[#D6DDE5] bg-white/90 px-2 py-2 shadow-sm">
                  <div className="text-base font-extrabold text-[#D97706]">
                    {avgCtcSummary ? `₹${avgCtcSummary} LPA` : "Verified"}
                  </div>
                  <div className="text-[11px] leading-tight text-[#5C6A7B]">avg placement</div>
                </div>
                <div className="rounded-xl border border-[#D6DDE5] bg-white/90 px-2 py-2 shadow-sm">
                  <div className="text-base font-extrabold text-[#0F2742]">
                    {minListedFee ? formatCollegeFee(minListedFee) : "Compare"}
                  </div>
                  <div className="text-[11px] leading-tight text-[#5C6A7B]">fees from</div>
                </div>
              </div>
            </div>
          </div>

          {/* Search bar centered at bottom of hero (matching SchoolSearchBar) */}
          <form onSubmit={onHeroSubmit} className="relative z-50 mx-auto mt-8 max-w-3xl">
            <div className="flex items-center gap-2 rounded-2xl border border-[#D6DDE5] bg-white p-2 shadow-xl shadow-[#0B2A47]/8">
              <Icon name="search" className="ml-2 h-5 w-5 shrink-0 text-[#0795DC]" />
              <input
                type="text"
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                placeholder={`Search ${typeKey.toLowerCase()} college, city, degree or exam (e.g. Andhra University, JEE, CAT)...`}
                className="h-11 w-full bg-transparent px-2 text-sm text-[#0B2A47] outline-none placeholder:text-[#8896A6]"
              />
              {heroSearch && (
                <button
                  type="button"
                  onClick={() => {
                    setHeroSearch("");
                    if (applied.q) removeAppliedFilter("q");
                  }}
                  className="px-2 text-xs font-bold text-[#707E8F] hover:text-[#EC0E58]"
                >
                  Clear
                </button>
              )}
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-gradient-to-r from-[#0795DC] to-[#0A5C91] px-5 py-2.5 text-sm font-extrabold text-white shadow-sm hover:opacity-95 transition"
              >
                Search
              </button>
            </div>
          </form>
          <div className="mx-auto mt-5 max-w-5xl relative z-10">
            <ListingEditorialBlock
              variant="top"
              category={typeKey === "Management" ? "management" : "engineering"}
              locationTitle={applied.cities[0] || applied.states[0] || "India"}
              stateTitle={applied.states[0] || ""}
              cityName={applied.cities[0] || ""}
              isAllIndia={!applied.cities[0] && !applied.states[0]}
            />
          </div>
        </div>
      </section>

      {/* ================= MAIN 2-COL LISTING (Matches SchoolListing.tsx) ================= */}
      <section id="results" data-page="listing" className="relative z-10 scroll-mt-24 bg-white py-6 sm:py-8">
        <div className="mx-auto grid max-w-[1720px] grid-cols-[minmax(0,1fr)] gap-6 px-4 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)] 2xl:grid-cols-[300px_minmax(0,1fr)] lg:px-8 xl:px-12">
          {/* ---------- Filters ---------- */}
          <aside>
            <button
              type="button"
              onClick={() => setShowFilters(true)}
              className="sticky top-[84px] z-30 mb-4 flex w-full items-center justify-between rounded-xl border border-[#D6DDE5] bg-white px-4 py-3.5 text-sm font-extrabold text-[#0A5C91] shadow-sm lg:hidden"
            >
              <span className="flex items-center gap-2">
                <Icon name="filters" className="h-4 w-4" /> Filters
                {activeCount > 0 && (
                  <span className="rounded-full bg-[#EC0E58] px-2 py-0.5 text-[11px] font-bold text-white">
                    {activeCount}
                  </span>
                )}
              </span>
              <span className="text-xs font-semibold text-[#707E8F]">{meta.total} colleges</span>
            </button>

            <div className="hidden lg:sticky lg:top-24 lg:block">
              <div className="flex flex-col rounded-2xl border border-[#E1E7EE] bg-white shadow-lg shadow-[#0B2A47]/5">
                <div className="flex items-center justify-between gap-3 border-b border-[#E1E7EE] px-4 py-3">
                  <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B2A47]">
                    <Icon name="filters" className="h-5 w-5 text-[#0A7BBF]" /> Filters
                  </h2>
                  <button
                    type="button"
                    onClick={clearAll}
                    className="vv-wiggle-host inline-flex items-center gap-1.5 text-xs font-semibold text-[#EC0E58] hover:text-[#C8104F]"
                  >
                    <Icon name="trash" className="vv-wiggle h-4 w-4" /> Clear all
                  </button>
                </div>

                <div className="max-h-[calc(100vh-14rem)] space-y-1 overflow-y-auto px-4 py-3.5">
                  {renderFilterGroups(false)}
                </div>

                <div className="border-t border-[#E1E7EE] p-3.5">
                  <button
                    type="button"
                    onClick={applyDraft}
                    className="vv-btn w-full rounded-xl bg-gradient-to-r from-[#0795DC] to-[#0A5C91] py-3 text-sm font-extrabold text-white shadow-md shadow-[#0795DC]/20 hover:opacity-95 transition"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </div>

            {mounted &&
              showFilters &&
              createPortal(
                <div className="fixed inset-0 z-[120] flex flex-col bg-white lg:hidden">
                  <div className="border-b border-[#E1E7EE] px-5 py-3.5">
                    <div className="flex items-center justify-between gap-3">
                      <h2 className="flex items-center gap-2 text-base font-extrabold text-[#0B2A47]">
                        <Icon name="filters" className="h-5 w-5 text-[#0A7BBF]" /> Filters
                      </h2>
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={clearAll} className="text-xs font-semibold text-[#EC0E58]">
                          Clear all
                        </button>
                        <button
                          type="button"
                          aria-label="Close filters"
                          onClick={() => setShowFilters(false)}
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3F8] text-[#0B2A47]"
                        >
                          <Icon name="x" className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  </div>
                  <div className="flex-1 space-y-1 overflow-y-auto px-5 py-4">{renderFilterGroups(true)}</div>
                  <div className="border-t border-[#E1E7EE] bg-white p-4">
                    <button
                      type="button"
                      onClick={applyDraft}
                      className="w-full rounded-xl bg-gradient-to-r from-[#0795DC] to-[#0A5C91] py-3.5 text-sm font-extrabold text-white"
                    >
                      Apply Filters
                    </button>
                  </div>
                </div>,
                document.body
              )}
          </aside>

          {/* ---------- Results Column ---------- */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#0B2A47]">
                  {typeKey} Colleges in {locName}
                </h2>
                <p className="mt-1 text-sm text-[#707E8F]">
                  Showing {colleges.length} of {meta.total} colleges
                </p>
              </div>
              <label className="flex items-center gap-3 text-sm text-[#5C6A7B]">
                Sort by
                <select
                  value={sort}
                  onChange={(e) => {
                    const nextSort = e.target.value;
                    setSort(nextSort);
                    setPage(1);
                    syncUrl(applied, nextSort, 1);
                  }}
                  className="h-9 sm:h-10 rounded-lg border border-[#D6DDE5] bg-white px-3 text-xs sm:text-sm font-semibold text-[#0B2A47] outline-none focus:border-[#0795DC] focus:ring-2 focus:ring-[#0795DC]/15"
                >
                  <option value="recommended">Recommended</option>
                  <option value="rating">Highest rated</option>
                  <option value="views">Most viewed</option>
                  <option value="package">Highest package</option>
                  <option value="fee-low">Fees: low to high</option>
                  <option value="fee-high">Fees: high to low</option>
                </select>
              </label>
            </div>

            {/* Active filter chips */}
            {activeCount > 0 && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {applied.q && (
                  <button
                    type="button"
                    onClick={() => removeAppliedFilter("q")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE7F8] bg-[#EEF6FC] px-3 py-1 text-xs font-bold text-[#0A5C91]"
                  >
                    Search: &ldquo;{applied.q}&rdquo; ✕
                  </button>
                )}
                {applied.states.map((st) => (
                  <button
                    key={`st-${st}`}
                    type="button"
                    onClick={() => removeAppliedFilter("states", st)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE7F8] bg-[#EEF6FC] px-3 py-1 text-xs font-bold text-[#0A5C91]"
                  >
                    State: {st} ✕
                  </button>
                ))}
                {applied.cities.map((ct) => (
                  <button
                    key={`ct-${ct}`}
                    type="button"
                    onClick={() => removeAppliedFilter("cities", ct)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#CBE7F8] bg-[#EEF6FC] px-3 py-1 text-xs font-bold text-[#0A5C91]"
                  >
                    City: {ct} ✕
                  </button>
                ))}
                {applied.exams.map((ex) => (
                  <button
                    key={`ex-${ex}`}
                    type="button"
                    onClick={() => removeAppliedFilter("exams", ex)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#FCD4E2] bg-[#FFF2F6] px-3 py-1 text-xs font-bold text-[#C8104F]"
                  >
                    Exam: {ex} ✕
                  </button>
                ))}
                {applied.ownerships.map((ow) => (
                  <button
                    key={`ow-${ow}`}
                    type="button"
                    onClick={() => removeAppliedFilter("ownerships", ow)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D6DDE5] bg-[#F8FAFC] px-3 py-1 text-xs font-bold text-[#0B2A47]"
                  >
                    {ow} ✕
                  </button>
                ))}
                {applied.instTypes.map((it) => (
                  <button
                    key={`it-${it}`}
                    type="button"
                    onClick={() => removeAppliedFilter("instTypes", it)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D6DDE5] bg-[#F8FAFC] px-3 py-1 text-xs font-bold text-[#0B2A47]"
                  >
                    {it} ✕
                  </button>
                ))}
                {(applied.minFee || applied.maxFee) && (
                  <button
                    type="button"
                    onClick={() => removeAppliedFilter("fee")}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#D6DDE5] bg-[#F8FAFC] px-3 py-1 text-xs font-bold text-[#0B2A47]"
                  >
                    Fee {applied.minFee ? `₹${Number(applied.minFee).toLocaleString("en-IN")}+` : ""}{" "}
                    {applied.maxFee ? `≤ ₹${Number(applied.maxFee).toLocaleString("en-IN")}` : ""} ✕
                  </button>
                )}
              </div>
            )}


            {/* Cards Stack */}
            <div className="mt-4 space-y-3.5">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => <SchoolSkeletonCard key={i} />)
              ) : colleges.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#C9D3DE] bg-[#F6FAFD] p-10 text-center">
                  <p className="text-lg font-extrabold text-[#0B2A47]">No colleges match these filters</p>
                  <p className="mt-2 text-sm text-[#707E8F]">
                    Try clearing a filter or broadening your state / city / exam selection.
                  </p>
                  <button
                    type="button"
                    onClick={clearAll}
                    className="vv-btn mt-5 rounded-xl bg-[#0A5C91] px-6 py-3 text-sm font-bold text-white hover:bg-[#0795DC]"
                  >
                    Clear all filters
                  </button>
                </div>
              ) : (
                colleges.map((c) => {
                  const viewsCount = Number(c.effective_views || 0);
                  const ratingVal = Number(c.effective_rating || c.rating || 4.4);
                  const revCount = Number(c.effective_reviews_count || 0);
                  const feeStr = formatCollegeFee(c.min_fee_inr, c.max_fee_inr);
                  return (
                    <article
                      key={c.id}
                      className="vv-ribbon-host vv-card group relative min-w-0 overflow-hidden rounded-2xl border border-[#E1E7EE] bg-white p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-transparent hover:shadow-xl hover:shadow-[#0795DC]/15 sm:p-4"
                    >
                      <span aria-hidden className="vv-card-ring" />
                      <span
                        aria-hidden
                        className="pointer-events-none absolute left-0 top-1/2 h-0 w-1.5 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-[#EC0E58] to-[#0795DC] opacity-0 shadow-[0_0_14px_rgba(236,14,88,0.55)] transition-all duration-500 ease-out group-hover:h-3/5 group-hover:opacity-100"
                      />

                      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[240px_minmax(0,1fr)] xl:min-h-[190px] xl:grid-cols-[260px_minmax(0,1fr)_230px] 2xl:grid-cols-[270px_minmax(0,1fr)_240px]">
                        {/* Col 1: Cover / Campus Visual */}
                        <div className="relative h-44 w-full overflow-hidden rounded-xl bg-gradient-to-br from-[#0B2A47] via-[#0A5C91] to-[#0795DC] md:h-full md:min-h-[190px]">
                          {c.cover_image_url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={c.cover_image_url}
                              alt={`${c.name} campus`}
                              loading="lazy"
                              className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110"
                            />
                          ) : (
                            <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-white">
                              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-2xl font-black tracking-wider backdrop-blur-sm">
                                {c.logo_url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img src={c.logo_url} alt="" className="h-12 w-12 rounded-xl object-contain bg-white p-1" />
                                ) : (
                                  getMonogram(c.name)
                                )}
                              </div>
                              <span className="mt-2.5 text-[11px] font-bold uppercase tracking-widest text-white/85">
                                {isEng ? "Engineering Campus" : "Management B-School"}
                              </span>
                            </div>
                          )}

                          {c.is_featured && <CornerRibbon label="Featured" radius="1rem" />}

                          {c.is_verified && (
                            <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-lg bg-[#0F7A3D] px-3 py-1.5 text-xs font-extrabold text-white shadow-md">
                              <Icon name="check" className="h-3.5 w-3.5 text-white" />
                              Verified
                            </span>
                          )}

                          {c.top_rated && (
                            <span
                              className={`absolute left-3 ${c.is_featured || c.is_verified ? "bottom-3" : "top-3"} rounded-lg bg-[#0795DC] px-3 py-1.5 text-xs font-extrabold text-white shadow`}
                            >
                              <span className="inline-flex items-center gap-1">
                                <Icon name="star" filled className="h-3.5 w-3.5" /> Top rated
                              </span>
                            </span>
                          )}

                          {Number(c.courses_count || 0) > 0 && (
                            <span className="absolute bottom-3 right-3 rounded-lg bg-[#0B2A47]/85 px-2.5 py-1.5 text-xs font-bold text-white">
                              <Icon name="graduation" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" />
                              {c.courses_count} courses
                            </span>
                          )}
                        </div>

                        {/* Col 2: Details */}
                        <div className="flex min-w-0 flex-col justify-between py-0.5">
                          <div>
                            <h3 className="text-base font-extrabold leading-snug text-[#0B2A47] sm:text-lg" title={c.name}>
                              <Link href={collegePath(c)} className="transition-colors duration-300 group-hover:text-[#0A7BBF]">
                                {c.name}
                              </Link>
                            </h3>
                            <p className="mt-1.5 line-clamp-1 text-sm text-[#707E8F]">
                              <Icon name="mapPin" className="mr-1 inline h-4 w-4 text-[#EC0E58]" />
                              {[c.locality, c.city, c.state].filter(Boolean).join(", ")}
                            </p>
                          </div>

                          <div className="mt-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="rounded-lg bg-[#E1F1FA] px-3 py-1.5 font-extrabold text-[#0A5C91]">
                                {c.ownership || (isEng ? "Engineering" : "Management")}
                              </span>
                              {c.institution_type && (
                                <span className="rounded-lg bg-[#F1F5F9] px-2.5 py-1.5 font-bold text-[#334155]">
                                  {c.institution_type}
                                </span>
                              )}
                              {c.average_package_lpa && (
                                <span className="rounded-lg bg-[#ECFDF5] px-2.5 py-1.5 font-bold text-[#047857]">
                                  Avg CTC ₹{c.average_package_lpa} LPA
                                </span>
                              )}
                            </div>

                            {c.exams && c.exams.length > 0 && (
                              <p className="mt-2.5 line-clamp-1 text-xs font-medium text-[#5C6A7B]">
                                Exams: {c.exams.slice(0, 4).join(" · ")}
                              </p>
                            )}
                            {c.top_courses && c.top_courses.length > 0 && (
                              <p className="mt-1 line-clamp-1 text-xs font-medium text-[#5C6A7B]">
                                Programs: {c.top_courses.slice(0, 3).join(", ")}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Col 3: Views + Rating + Fee + Actions (exact SchoolListing right panel) */}
                        <div className="flex flex-col border-t border-[#E1E7EE] pt-4 md:col-span-2 xl:col-span-1 xl:justify-between xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0 xl:text-right">
                          <div className="flex items-center justify-between gap-2 xl:flex-col xl:items-end xl:gap-1.5">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {viewsCount > 0 && (
                                <span
                                  className="inline-flex items-center gap-1 rounded-lg bg-[#EEF6FC] px-2.5 py-1.5 text-xs font-extrabold text-[#0A5C91]"
                                  title={`${viewsCount.toLocaleString("en-IN")} views`}
                                >
                                  <svg
                                    viewBox="0 0 24 24"
                                    className="h-3.5 w-3.5 text-[#0795DC]"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="2"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden="true"
                                  >
                                    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
                                    <circle cx="12" cy="12" r="3" />
                                  </svg>
                                  <span>{formatViews(viewsCount)} views</span>
                                </span>
                              )}
                              <span className="rounded-lg bg-[#FDE8EF] px-3 py-1.5 text-sm font-extrabold text-[#C8104F]">
                                <Icon name="star" filled className="mr-1 inline h-4 w-4 align-[-2px]" />
                                {ratingVal.toFixed(1)}
                                {revCount > 0 ? (
                                  <span className="ml-1 text-xs font-semibold text-[#7A3551]">({revCount})</span>
                                ) : null}
                              </span>
                            </div>

                            <div>
                              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#707E8F]">
                                {feeStr !== "On enquiry" ? "Total / Annual Fee" : "Admission Fee"}
                              </span>
                              <span className="text-lg font-extrabold text-[#0B2A47]">{feeStr}</span>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center gap-2 xl:justify-end">
                            <Link
                              href={collegePath(c)}
                              className="flex-1 rounded-xl border border-[#D6DDE5] bg-white px-4 py-2.5 text-center text-xs font-extrabold text-[#0B2A47] transition hover:border-[#0795DC] hover:text-[#0795DC] xl:flex-none"
                            >
                              View College
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                setEnquireCollege(c);
                                setEnqCourse(c.top_courses?.[0] || typeKey);
                                setEnqSent("");
                                setEnqErr("");
                              }}
                              className="vv-btn flex-1 rounded-xl bg-gradient-to-r from-[#EC0E58] to-[#C8104F] px-4 py-2.5 text-xs font-extrabold text-white shadow-sm hover:opacity-95 xl:flex-none"
                            >
                              Enquire →
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })
              )}
            </div>

            {/* Pagination */}
            {meta.pages > 1 && (
              <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => {
                    const np = Math.max(1, page - 1);
                    setPage(np);
                    syncUrl(applied, sort, np);
                    document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="rounded-xl border border-[#D6DDE5] bg-white px-4 py-2 text-xs font-bold text-[#0B2A47] disabled:opacity-40 hover:border-[#0795DC]"
                >
                  ← Prev
                </button>
                {Array.from({ length: Math.min(7, meta.pages) }, (_, i) => {
                  const start = Math.max(1, Math.min(page - 3, meta.pages - 6));
                  const pnum = start + i;
                  return (
                    <button
                      key={pnum}
                      type="button"
                      onClick={() => {
                        setPage(pnum);
                        syncUrl(applied, sort, pnum);
                        document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
                      }}
                      className={`h-9 w-9 rounded-xl text-xs font-extrabold transition ${
                        pnum === page
                          ? "bg-[#0B2A47] text-white"
                          : "border border-[#D6DDE5] bg-white text-[#0B2A47] hover:border-[#0795DC]"
                      }`}
                    >
                      {pnum}
                    </button>
                  );
                })}
                <button
                  type="button"
                  disabled={page >= meta.pages}
                  onClick={() => {
                    const np = Math.min(meta.pages, page + 1);
                    setPage(np);
                    syncUrl(applied, sort, np);
                    document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="rounded-xl border border-[#D6DDE5] bg-white px-4 py-2 text-xs font-bold text-[#0B2A47] disabled:opacity-40 hover:border-[#0795DC]"
                >
                  Next →
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================= BELOW LISTING: ABOUT, HIGHLIGHTS, TOP 10, STATES, FAQS ================= */}
      {resolvedSeo.block("about") && (
        <section className="mx-auto max-w-[1720px] border-t border-[#E1E7EE] px-4 sm:px-6 pt-10 lg:px-8 xl:px-12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{aboutHeading}</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Updated for 2027-28 Session
            </span>
          </div>
          <div className="mt-4 max-w-4xl">
            <AboutReadMore text={aboutBody} previewLength={160} className="leading-8 text-[#4E5A68]" />
          </div>
        </section>
      )}

      {resolvedSeo.block("highlights") && highlightsList.length > 0 && (
        <section className="mx-auto max-w-[1720px] px-4 sm:px-6 py-10 lg:px-8 xl:px-12">
          <h2 className="text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{highlightsHeading}</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {highlightsList.map((h) => (
              <li
                key={h}
                className="flex gap-3 rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] px-4 py-4 text-sm font-semibold text-[#4E5A68]"
              >
                <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-[#0795DC]" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {resolvedSeo.block("top") && top10List.length > 0 && (
        <section className="mx-auto max-w-[1720px] px-4 sm:px-6 pb-10 lg:px-8 xl:px-12">
          <h2 className="text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{topHeading}</h2>
          <p className="mt-1 text-sm text-[#626F7D]">
            Top {top10List.length} ranked {typeKey.toLowerCase()} colleges in {locName} by rating, fees & campus views.
          </p>
          <ol className="mt-5 grid gap-3 md:grid-cols-2">
            {top10List.map((c, i) => {
              const views = Number(c.effective_views || 0);
              const feeStr = formatCollegeFee(c.min_fee_inr, c.max_fee_inr);
              return (
                <li key={c.id}>
                  <Link
                    href={collegePath(c)}
                    className="flex items-center gap-4 rounded-2xl border border-[#E1E7EE] bg-white p-4 transition hover:border-[#0795DC] hover:shadow-md"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E1F1FA] text-sm font-extrabold text-[#0A5C91]">
                      {i + 1}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-extrabold text-[#0B2A47]">{c.name}</span>
                      <span className="block truncate text-sm text-[#707E8F]">
                        {[c.city, c.state].filter(Boolean).join(", ")}
                        {feeStr !== "On enquiry" ? ` · Fee ${feeStr}` : ""}
                        {c.average_package_lpa ? ` · Avg ₹${c.average_package_lpa} LPA` : ""}
                      </span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      {views > 0 && (
                        <span className="hidden sm:inline-flex items-center gap-1 rounded-md bg-[#EEF6FC] px-2 py-0.5 text-[11px] font-bold text-[#0A5C91]">
                          {formatViews(views)} views
                        </span>
                      )}
                      <span className="flex items-center gap-1 text-sm font-extrabold text-[#C8104F]">
                        <Icon name="star" filled className="h-4 w-4" />
                        {Number(c.effective_rating || 4.4).toFixed(1)}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {facets.states.length > 0 && (
        <nav aria-label="Browse colleges by state" className="mx-auto max-w-[1720px] px-4 sm:px-6 pb-10 lg:px-8 xl:px-12">
          <h2 className="text-xl font-extrabold text-[#0B2A47]">
            Browse {typeKey} Colleges by State
          </h2>
          <div className="mt-4 flex flex-wrap gap-2.5">
            {facets.states.slice(0, 24).map((st) => {
              const isSelected = applied.states.some((s) => s.toLowerCase() === st.name.toLowerCase());
              return (
                <button
                  key={st.name}
                  type="button"
                  onClick={() => {
                    const next = { ...EMPTY_FILTERS, states: [st.name] };
                    setDraft(next);
                    setApplied(next);
                    setPage(1);
                    syncUrl(next, sort, 1);
                    document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    isSelected
                      ? "border-[#0795DC] bg-[#0795DC] text-white"
                      : "border-[#D6DDE5] bg-white text-[#0A5C91] hover:border-[#0795DC]"
                  }`}
                >
                  {typeKey} Colleges in {st.name} ({st.count})
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {resolvedSeo.block("faqs") && faqList.length > 0 && (
        <section className="bg-gradient-to-b from-[#F6FAFD] to-[#FDE8EF]/60 py-14">
          <div className="mx-auto max-w-3xl px-5">
            <div className="text-center">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#EC0E58]">Got questions?</p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B2A47] sm:text-4xl">{faqHeading}</h2>
              <p className="mt-3 text-[#626F7D]">
                Quick answers to the questions students and parents ask most about {typeKey.toLowerCase()} admissions.
              </p>
            </div>
            <div className="mt-8 space-y-3">
              {faqList.map((item, i) => {
                const isOpen = openFaq === i;
                return (
                  <article
                    key={item.q}
                    className={`rounded-2xl border bg-white transition ${
                      isOpen ? "border-[#0795DC] shadow-md shadow-[#0795DC]/10" : "border-[#E1E7EE] hover:border-[#9ED8F5]"
                    }`}
                  >
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaq(isOpen ? null : i)}
                      className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                    >
                      <span className="font-bold text-[#0B2A47]">{item.q}</span>
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-lg transition ${
                          isOpen ? "rotate-45 bg-[#EC0E58] text-white" : "bg-[#E1F1FA] text-[#0A5C91]"
                        }`}
                      >
                        +
                      </span>
                    </button>
                    {isOpen && <p className="px-6 pb-5 leading-7 text-[#626F7D]">{item.a}</p>}
                  </article>
                );
              })}
            </div>
          </div>
        </section>
      )}

      <ListingEditorialBlock
        variant="bottom"
        category={typeKey === "Management" ? "management" : "engineering"}
        locationTitle={applied.cities[0] || applied.states[0] || "India"}
        stateTitle={applied.states[0] || ""}
        cityName={applied.cities[0] || ""}
        isAllIndia={!applied.cities[0] && !applied.states[0]}
      />

            <ListingHelplineBar category={typeKey === "Management" ? "management" : "engineering"} />

      {/* ================= QUICK ADMISSION ENQUIRY MODAL ================= */}
      {enquireCollege && (
        <div
          className="fixed inset-0 z-[140] flex items-center justify-center bg-[#0B2A47]/60 p-4 backdrop-blur-sm"
          onClick={() => setEnquireCollege(null)}
        >
          <div
            className="w-full max-w-md rounded-3xl border border-[#DCE6F0] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#0795DC]">
                  Admission Enquiry 2027-28
                </span>
                <h3 className="mt-1 text-lg font-extrabold text-[#0B2A47]">{enquireCollege.name}</h3>
                <p className="text-xs text-[#64748B]">
                  {[enquireCollege.city, enquireCollege.state].filter(Boolean).join(", ")}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setEnquireCollege(null)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F5F9] text-[#0B2A47]"
              >
                <Icon name="x" className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={submitQuickEnquiry} className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">Student / Parent Name *</label>
                <input
                  type="text"
                  required
                  value={enqName}
                  onChange={(e) => setEnqName(e.target.value)}
                  placeholder="Enter full name"
                  className="h-11 w-full rounded-xl border border-[#D6DDE5] px-3.5 text-sm text-[#0B2A47] outline-none focus:border-[#0795DC]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={enqPhone}
                  onChange={(e) => setEnqPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="h-11 w-full rounded-xl border border-[#D6DDE5] px-3.5 text-sm text-[#0B2A47] outline-none focus:border-[#0795DC]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#475569]">Course Interested</label>
                <input
                  type="text"
                  value={enqCourse}
                  onChange={(e) => setEnqCourse(e.target.value)}
                  placeholder={isEng ? "e.g. B.Tech CSE / ECE" : "e.g. MBA / PGDM"}
                  className="h-11 w-full rounded-xl border border-[#D6DDE5] px-3.5 text-sm text-[#0B2A47] outline-none focus:border-[#0795DC]"
                />
              </div>
              {enqErr && <p className="text-xs font-bold text-[#DC2626]">{enqErr}</p>}
              {enqSent && <p className="rounded-xl bg-[#ECFDF5] p-3 text-xs font-bold text-[#047857]">{enqSent}</p>}
              <button
                type="submit"
                disabled={enqBusy}
                className="w-full rounded-xl bg-gradient-to-r from-[#EC0E58] to-[#C8104F] py-3 text-sm font-extrabold text-white shadow-md disabled:opacity-60"
              >
                {enqBusy ? "Submitting..." : "Get Fee Brochure & Counselling →"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
