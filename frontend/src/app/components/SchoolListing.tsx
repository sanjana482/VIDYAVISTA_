"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useListingParams, type ListingInitial } from "../lib/useListingParams";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BOARDS, BOARD_LABEL, GENDERS, TYPES, citiesOf, formatFee, stateFor, statesOf, type School } from "../data/schools";
import {
  clearPreference,
  isBoardingType,
  normalizeType,
  readPreference,
  savePreference,
  toHeroType,
  type Preference,
} from "../lib/preferences";
import { schoolPath } from "../lib/seo";
import { typePath } from "../lib/links";
import { formatViews } from "../lib/formatViews";
import { classList, feeSlabs } from "../data/profile";
import LocationReviews from "./LocationReviews";
import { APPLIED_EVENT } from "./PlaceHeading";
import { announceLocation } from "../lib/useActiveLocation";
import { typeRank } from "../lib/preferences";
import Icon from "./Icon";
import ApplyModal from "./profile/ApplyModal";
import CornerRibbon from "./CornerRibbon";
import AdmissionBadge from "./AdmissionBadge";
import SchoolSkeletonCard from "./SchoolSkeletonCard";
import ListingEditorialBlock from "./ListingEditorialBlock";
import Watermark from "./Watermark";

const PAGE_SIZE = 5;

type Filters = {
  q: string;
  state: string[];
  city: string[];
  area: string[];
  type: string[];
  board: string[];
  gender: string[];
  cls: string[];
  min: string;
  max: string;
};

const EMPTY: Filters = { q: "", state: [], city: [], area: [], type: [], board: [], gender: [], cls: [], min: "", max: "" };
const URL_FILTER_KEYS = ["q", "city", "state", "area", "type", "board", "gender", "cls", "min", "max"];

// Saved cookie preference -> listing filters
function filtersFromPref(pref: Preference): Filters {
  const type = normalizeType(pref.type);
  const loc = pref.location ? [pref.location] : [];
  return {
    ...EMPTY,
    type: type ? [type] : [],
    state: isBoardingType(pref.type) ? loc : [],
    city: isBoardingType(pref.type) ? [] : loc,
  };
}

const FEE_PRESETS = [
  { label: "Below ₹50,000", max: "50000" },
  { label: "Below ₹1 lakh", max: "100000" },
  { label: "Below ₹2 lakh", max: "200000" },
];

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className="border-t border-[#E1E7EE] py-3 first:border-t-0 first:pt-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left text-xs font-extrabold uppercase tracking-wider text-[#0B2A47]"
      >
        {title}
        <span className={`text-[#0A7BBF] transition ${open ? "" : "-rotate-90"}`}>⌄</span>
      </button>
      {open && <div className="mt-2 space-y-0.5">{children}</div>}
    </div>
  );
}

/** one-choice option (radio style). Click the selected one again to clear it. */
function Radio({ label, checked, onPick, count }: { label: string; checked: boolean; onPick: () => void; count?: number }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2.5 text-sm text-[#4E5A68] transition hover:bg-[#F1F8FC] lg:py-2">
      <input type="radio" checked={checked} onClick={onPick} onChange={() => {}} className="h-4 w-4 accent-[#0795DC]" />
      <span className="flex-1">{label}</span>
      {typeof count === "number" && <span className="text-xs text-[#8896A6]">{count}</span>}
    </label>
  );
}

type Opt = { value: string; label?: string; count?: number };

/** list with an optional search box and a "Show more" button (for long lists: states, cities, classes) */
function FilterList({
  options,
  value,
  values = [],
  onPick,
  onToggle,
  multi = false,
  searchable = false,
  limit = 6,
  noun,
}: {
  options: Opt[];
  value?: string;
  values?: string[];
  onPick?: (v: string) => void;
  onToggle?: (v: string) => void;
  multi?: boolean;
  searchable?: boolean;
  limit?: number;
  noun: string;
}) {
  const [q, setQ] = useState("");
  const [all, setAll] = useState(false);
  const term = q.trim().toLowerCase();
  const matches = options.filter((o) => (o.label ?? o.value).toLowerCase().includes(term));
  let shown = term || all ? matches : matches.slice(0, limit);

  // Ensure selected ones are visible even if beyond the limit
  if (multi && values.length > 0) {
    const selectedOpts = options.filter((o) => values.includes(o.value) && !shown.some((s) => s.value === o.value));
    if (selectedOpts.length > 0) {
      shown = [...selectedOpts, ...shown];
    }
  } else if (!multi && value) {
    const sel = options.find((o) => o.value === value);
    if (sel && !shown.some((s) => s.value === sel.value)) shown = [sel, ...shown];
  }

  return (
    <>
      {searchable && options.length > limit && (
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={`Search ${noun}…`}
          className="mb-2 h-9 w-full rounded-lg border border-[#D6DDE5] bg-white px-3 text-xs sm:text-sm outline-none focus:border-[#0795DC]"
        />
      )}
      {shown.map((o) =>
        multi ? (
          <label
            key={o.value}
            className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2 text-sm text-[#4E5A68] transition hover:bg-[#F1F8FC]"
          >
            <input
              type="checkbox"
              checked={values.includes(o.value)}
              onChange={() => onToggle && onToggle(o.value)}
              className="h-4 w-4 rounded accent-[#0795DC]"
            />
            <span className="flex-1 text-xs sm:text-sm">{o.label ?? o.value}</span>
            {typeof o.count === "number" && (
              <span className="rounded-full bg-[#F1F5F9] px-2 py-0.5 text-xs text-[#64748B] font-semibold">
                {o.count}
              </span>
            )}
          </label>
        ) : (
          <Radio
            key={o.value}
            label={o.label ?? o.value}
            count={o.count}
            checked={value === o.value}
            onPick={() => onPick && onPick(o.value)}
          />
        )
      )}
      {matches.length === 0 && <p className="px-1 py-2 text-xs sm:text-sm text-[#8896A6]">No {noun} found</p>}
      {!term && matches.length > limit && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="px-1 pt-1 text-xs sm:text-sm font-bold text-[#0A7BBF] hover:underline"
        >
          {all ? "Show less" : `Show more (${matches.length - limit})`}
        </button>
      )}
    </>
  );
}

function Check({ label, checked, onChange }: { label: string; checked: boolean; onChange: () => void }) {
  return (
    <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2 text-sm text-[#4E5A68] transition hover:bg-[#F1F8FC]">
      <input type="checkbox" checked={checked} onChange={onChange} className="h-4 w-4 rounded accent-[#0795DC]" />
      {label}
    </label>
  );
}

export default function SchoolListing({ schools, initial, showReviews = true }: { schools: School[]; initial?: ListingInitial; showReviews?: boolean }) {
  const CITIES = useMemo(() => citiesOf(schools), [schools]);
  const STATES = useMemo(() => statesOf(schools), [schools]);
  const router = useRouter();
  const params = useListingParams(initial);

  const fromUrl = useMemo<Filters>(
    () => ({
      ...EMPTY,
      q: params.get("q") ?? "",
      state: params.get("state") ? [params.get("state")!] : [],
      city: params.get("city") ? [params.get("city")!] : [],
      area: params.get("area") ? [params.get("area")!] : [],
      type: normalizeType(params.get("type") ?? "") ? [normalizeType(params.get("type")!)] : [],
      board: params.get("board") ? [params.get("board")!] : [],
      gender: params.get("gender") ? [params.get("gender")!] : [],
      cls: params.get("cls") ? [params.get("cls")!] : [],
      min: (params.get("min") ?? "").replace(/\D/g, ""),
      max: (params.get("max") ?? "").replace(/\D/g, ""),
    }),
    [params]
  );
  const hasUrlFilter = URL_FILTER_KEYS.some((k) => params.get(k));
  const fixedRoute = !!initial && Object.values(initial).some(Boolean);

  // choosing a city also selects its state; choosing a state drops a city of another state
  const normalize = (f: Filters): Filters => {
    const city = f.city[0];
    if (city) {
      const st = stateFor(schools.find((x) => x.city === city) ?? { city });
      return { ...f, state: st ? [st] : f.state };
    }
    return f;
  };
  const fromUrlN = useMemo(() => normalize(fromUrl), [fromUrl, schools]); // eslint-disable-line react-hooks/exhaustive-deps

  const [draft, setDraft] = useState<Filters>(fromUrlN);
  const [applied, setApplied] = useState<Filters>(fromUrlN);
  const appliedRef = useRef(applied);
  appliedRef.current = applied;
  const [sort, setSort] = useState(params.get("sort") === "rating" ? "rating" : "recommended");
  const [page, setPage] = useState(1);
  const [showFilters, setShowFilters] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  const [compare, setCompare] = useState<number[]>([]);
  const [enquireSchool, setEnquireSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);

  // Initial skeleton loader on mount
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 300);
    return () => clearTimeout(t);
  }, []);

  // Subtle skeleton transition when filters / sort change
  const isFirstRender = useRef(true);
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 200);
    return () => clearTimeout(t);
  }, [applied, sort, page]);

  const cleaned = useRef(false);

  useEffect(() => {
    if (!hasUrlFilter && cleaned.current) {
      cleaned.current = false;
      return;
    }

    let next = fromUrlN;
    if (!hasUrlFilter) {
      const pref = readPreference();
      if (pref) next = normalize(filtersFromPref(pref));
    }
    setDraft(next);
    setApplied(next);
    setPage(1);

    if (hasUrlFilter) {
      if (next.type.length === 1) syncCookie(next);
      else clearPreference();

      if (!fixedRoute) {
        cleaned.current = true;
        const sp = new URLSearchParams(window.location.search);
        URL_FILTER_KEYS.forEach((k) => sp.delete(k));
        const qs = sp.toString();
        const clean = cleanPathFor(next);
        window.history.replaceState(null, "", clean !== "/schools" ? clean : qs ? `/schools?${qs}` : "/schools");
        window.setTimeout(() => { cleaned.current = false; }, 400);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fromUrlN, hasUrlFilter]);

  function cleanPathFor(f: Filters) {
    const place = f.city[0] || f.state[0];
    const only = f.type.length === 1 && place && !f.board.length && !f.gender.length && !f.cls.length && !f.min && !f.max && !f.q;
    return only ? typePath(f.type[0], place) : "/schools";
  }

  function syncUrl(f: Filters) {
    const path = cleanPathFor(f);
    if (window.location.pathname === path) return;
    cleaned.current = true;
    window.history.replaceState(null, "", path);
    window.setTimeout(() => { cleaned.current = false; }, 400);
  }

  function syncCookie(f: Filters) {
    if (f.type.length !== 1) return;
    const heroType = toHeroType(f.type[0]);
    const location = isBoardingType(heroType) ? f.state[0] ?? "" : f.city[0] ?? "";
    savePreference({ type: heroType, location });
  }

  // Multi-choice toggle for state, city, area, board, cls
  const toggleMulti = (key: "state" | "city" | "area" | "board" | "cls", value: string) =>
    setDraft((d) => {
      const cur = d[key] || [];
      const on = cur.includes(value);
      const nextArr = on ? cur.filter((x) => x !== value) : [...cur, value];
      let next: Filters = { ...d, [key]: nextArr };

      if (key === "state") {
        if (nextArr.length > 0) {
          const allowedCities = new Set(
            schools.filter((s) => nextArr.includes(stateFor(s))).map((s) => s.city)
          );
          next = { ...next, city: next.city.filter((c) => allowedCities.has(c)) };
        }
      }

      if (key === "city" && !on) {
        const st = stateFor(schools.find((x) => x.city === value) ?? { city: value });
        if (st && !next.state.includes(st)) {
          next = { ...next, state: [...next.state, st] };
        }
      }

      return next;
    });

  // Single-choice option for type and gender
  const pick = (key: "type" | "gender", value: string) =>
    setDraft((d) => {
      const on = d[key][0] === value;
      if (key === "type" && on) return d;
      let next: Filters = { ...d, [key]: on ? [] : [value] };
      if (key === "type") {
        if (value === "Boarding School") {
          next = { ...next, area: [] };
        }
      }
      return next;
    });

  useEffect(() => {
    const city = applied.city[0];
    const state = applied.state[0];
    announceLocation(city ? { kind: "city", name: city } : state ? { kind: "state", name: state } : null);
  }, [applied.city, applied.state]);

  const place = applied.city[0] || applied.state[0] || "";
  const typeName = applied.type[0] ?? "";
  useEffect(() => {
    window.dispatchEvent(new CustomEvent(APPLIED_EVENT, { detail: { type: typeName, place, board: applied.board[0] ?? "" } }));
  }, [typeName, place, applied.board]);
  const heading = !typeName && !place && !applied.board[0]
    ? "Schools for You"
    : `${applied.board[0] ? `${BOARD_LABEL[applied.board[0]] ?? applied.board[0]} ` : ""}${typeName ? `${typeName}s` : "Schools"}${place ? ` in ${place}` : ""}`;

  useEffect(() => {
    const on = (e: Event) => {
      const d = ((e as CustomEvent).detail ?? {}) as Partial<Record<"type" | "state" | "city" | "board", string>>;
      const cur = appliedRef.current;
      let next: Filters = { ...cur };
      (Object.keys(d) as ("type" | "state" | "city" | "board")[]).forEach((k) => { if (d[k]) next = { ...next, [k]: [d[k] as string] }; });
      if (d.city) next = { ...next, state: [] };
      if (d.state && !d.city) next = { ...next, city: [] };
      next = normalize(next);
      setDraft(next);
      setApplied(next);
      setPage(1);
      syncCookie(next);
      syncUrl(next);
      document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
    };
    window.addEventListener("vv-apply-filters", on);
    return () => window.removeEventListener("vv-apply-filters", on);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schools]);

  const offersClass = (sc: School, cls: string) => classList(sc).some((c) => c.cls === cls);

  const activeCount =
    draft.state.length +
    draft.city.length +
    draft.area.length +
    draft.type.length +
    draft.board.length +
    draft.gender.length +
    draft.cls.length +
    (draft.min || draft.max ? 1 : 0);

  useEffect(() => {
    if (!showFilters) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [showFilters]);

  const needsChoice =
    !applied.q &&
    (!applied.type.length || (applied.type[0] !== "Boarding School" && !applied.city.length && !applied.state.length));

  const results = useMemo(() => {
    if (needsChoice) return [];
    const q = applied.q.toLowerCase();
    const min = applied.min ? Number(applied.min) : 0;
    const max = applied.max ? Number(applied.max) : Infinity;
    const list = schools.filter(
      (s) =>
        (!q || `${s.name} ${s.area} ${s.city} ${s.board}`.toLowerCase().includes(q)) &&
        (!applied.state.length || applied.state.includes(stateFor(s))) &&
        (!applied.city.length || applied.city.includes(s.city)) &&
        (!applied.area?.length || (s.area && applied.area.map((a) => a.toLowerCase()).includes(s.area.toLowerCase()))) &&
        (!applied.type.length || applied.type.includes(s.type)) &&
        (!applied.board.length || applied.board.includes(s.board)) &&
        (!applied.gender.length || applied.gender.includes(s.gender)) &&
        (!applied.cls.length || applied.cls.some((c) => offersClass(s, c))) &&
        (!(applied.min || applied.max) || s.fee > 0) &&
        s.fee >= min &&
        s.fee <= max
    );
    if (sort === "recommended") list.sort((a, b) => typeRank(a.type) - typeRank(b.type));
    if (sort === "rating") list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
    if (sort === "fee-low") list.sort((a, b) => a.fee - b.fee);
    if (sort === "fee-high") list.sort((a, b) => b.fee - a.fee);
    return list;
  }, [applied, sort, needsChoice, schools]);

  const pages = Math.max(1, Math.ceil(results.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = results.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  function apply() {
    setApplied(draft);
    syncCookie(draft);
    setPage(1);
    setShowFilters(false);

    const newPlace = draft.city[0] || draft.state[0];
    const oldPlace = applied.city[0] || applied.state[0];
    if (newPlace && oldPlace && newPlace.toLowerCase() !== oldPlace.toLowerCase()) {
      const type = draft.type[0] || "Boarding School";
      router.push(typePath(type, newPlace));
      return;
    }

    syncUrl(draft);
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
  }

  function clearAll() {
    const type = applied.type.slice(0, 1);
    const keepPlace = type.length > 0 && type[0] !== "Boarding School";
    const base: Filters = { ...EMPTY, type, ...(keepPlace ? { city: applied.city.slice(0, 1), state: applied.state.slice(0, 1) } : {}) };
    setDraft(base);
    setApplied(base);
    setPage(1);
    syncCookie(base);
    syncUrl(base);
  }

  function goTo(p: number) {
    setPage(p);
    document.getElementById("results")?.scrollIntoView({ behavior: "smooth" });
  }

  function toggleCompare(id: number) {
    setCompare((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length < 3 ? [...c, id] : c));
  }

  const activeType = draft.type[0] || applied.type[0] || "";
  const isBoarding = activeType === "Boarding School";
  const isDay = activeType === "Day School";
  const isPlay = activeType === "Play School";

  const typeScopedSchools = useMemo(() => {
    if (isBoarding) return schools.filter((s) => s.type === "Boarding School");
    if (isDay) return schools.filter((s) => s.type === "Day School");
    if (isPlay) return schools.filter((s) => s.type === "Play School");
    return schools;
  }, [schools, isBoarding, isDay, isPlay]);

  const stateOpts: Opt[] = useMemo(() => {
    const m = new Map<string, number>();
    typeScopedSchools.forEach((x) => {
      const st = stateFor(x);
      if (st) m.set(st, (m.get(st) ?? 0) + 1);
    });
    return [...m.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([value, count]) => ({ value, count }));
  }, [typeScopedSchools]);

  const cityOpts: Opt[] = useMemo(() => {
    const m = new Map<string, number>();
    const pool = draft.state.length > 0
      ? typeScopedSchools.filter((x) => draft.state.includes(stateFor(x)))
      : typeScopedSchools;
    pool.forEach((x) => {
      if (x.city) m.set(x.city, (m.get(x.city) ?? 0) + 1);
    });
    return [...m.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([value, count]) => ({ value, count }));
  }, [typeScopedSchools, draft.state]);

  const areaOpts: Opt[] = useMemo(() => {
    const m = new Map<string, number>();
    const pool = draft.city.length > 0
      ? typeScopedSchools.filter((x) => draft.city.map((c) => c.toLowerCase()).includes(x.city.toLowerCase()))
      : typeScopedSchools;
    pool.forEach((x) => {
      if (x.area) m.set(x.area, (m.get(x.area) ?? 0) + 1);
    });
    return [...m.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([value, count]) => ({ value, count }));
  }, [typeScopedSchools, draft.city]);

  const classOpts: Opt[] = useMemo(() => {
    const seen = new Set<string>();
    schools.forEach((x) => classList(x).forEach((c) => seen.add(c.cls)));
    const order = ["Nursery", "KG", ...Array.from({ length: 12 }, (_, i) => `Class ${i + 1}`)];
    return order.filter((c) => seen.has(c)).map((value) => ({ value }));
  }, [schools]);

  const numInput =
    "h-11 w-full rounded-xl border border-[#D6DDE5] bg-white px-3 text-sm text-[#0B2A47] outline-none placeholder:text-[#8896A6] focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15";

  return (
    <section id="results" data-page="listing" className="relative z-10 scroll-mt-24 bg-white py-6 sm:py-8">
      <div className="mx-auto grid max-w-[1720px] grid-cols-[minmax(0,1fr)] gap-6 px-4 sm:px-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)] 2xl:grid-cols-[300px_minmax(0,1fr)] lg:px-8 xl:px-12">
        {/* ---------- Filters ---------- */}
        <aside>
          {/* Mobile trigger button */}
          <button
            type="button"
            onClick={() => setShowFilters(true)}
            className="sticky top-[84px] z-30 mb-4 flex w-full items-center justify-between rounded-xl border border-[#D6DDE5] bg-white px-4 py-3.5 text-sm font-extrabold text-[#0A5C91] shadow-sm lg:hidden"
          >
            <span className="flex items-center gap-2">
              <Icon name="filters" className="h-4 w-4" /> Filters
              {activeCount > 0 && (
                <span className="rounded-full bg-[#EC0E58] px-2 py-0.5 text-[11px] text-white font-bold">
                  {activeCount}
                </span>
              )}
            </span>
            <span className="text-xs font-semibold text-[#707E8F]">{results.length} schools</span>
          </button>

          {/* Desktop Sticky Sidebar */}
          <div className="hidden lg:sticky lg:top-24 lg:block">
            <div className="flex flex-col bg-white rounded-2xl border border-[#E1E7EE] shadow-lg shadow-[#0B2A47]/5">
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

              <div className="max-h-[calc(100vh-14rem)] overflow-y-auto px-4 py-3.5 space-y-1">
                {isBoarding || (!isDay && !isPlay) ? (
                  <>
                    <FilterGroup title="State">
                      <FilterList
                        noun="states"
                        searchable
                        options={stateOpts}
                        values={draft.state}
                        onToggle={(v) => toggleMulti("state", v)}
                        multi
                      />
                    </FilterGroup>
                    <FilterGroup title={draft.state.length === 1 ? `City in ${draft.state[0]}` : "City"}>
                      <FilterList
                        noun="cities"
                        searchable
                        options={cityOpts}
                        values={draft.city}
                        onToggle={(v) => toggleMulti("city", v)}
                        multi
                      />
                    </FilterGroup>
                  </>
                ) : (
                  <>
                    <FilterGroup title="City">
                      <FilterList
                        noun="cities"
                        searchable
                        options={cityOpts}
                        values={draft.city}
                        onToggle={(v) => toggleMulti("city", v)}
                        multi
                      />
                    </FilterGroup>
                    <FilterGroup title={draft.city.length === 1 ? `Area in ${draft.city[0]}` : "Area / Locality"}>
                      <FilterList
                        noun="areas"
                        searchable
                        options={areaOpts}
                        values={draft.area}
                        onToggle={(v) => toggleMulti("area", v)}
                        multi
                      />
                    </FilterGroup>
                  </>
                )}

                <FilterGroup title="Category / Type">
                  {TYPES.filter((c) => c !== "Play School").map((c) => (
                    <Radio
                      key={c}
                      label={c}
                      checked={draft.type[0] === c}
                      onPick={() => pick("type", c)}
                    />
                  ))}
                  <Radio
                    label="Engineering Colleges"
                    checked={false}
                    onPick={() => router.push("/schools?type=Engineering")}
                  />
                  <Radio
                    label="Management Colleges"
                    checked={false}
                    onPick={() => router.push("/schools?type=Management")}
                  />
                </FilterGroup>

                <FilterGroup title="Class">
                  <FilterList
                    noun="classes"
                    options={classOpts}
                    values={draft.cls}
                    onToggle={(v) => toggleMulti("cls", v)}
                    limit={6}
                    multi
                  />
                </FilterGroup>

                <FilterGroup title="Annual fees">
                  <div className="grid grid-cols-2 gap-2 pb-2">
                    <input
                      inputMode="numeric"
                      placeholder="Min ₹"
                      value={draft.min}
                      onChange={(e) => setDraft({ ...draft, min: e.target.value.replace(/\D/g, "") })}
                      className={numInput}
                    />
                    <input
                      inputMode="numeric"
                      placeholder="Max ₹"
                      value={draft.max}
                      onChange={(e) => setDraft({ ...draft, max: e.target.value.replace(/\D/g, "") })}
                      className={numInput}
                    />
                  </div>
                  {FEE_PRESETS.map((p) => (
                    <Check
                      key={p.label}
                      label={p.label}
                      checked={draft.max === p.max && !draft.min}
                      onChange={() => setDraft({ ...draft, min: "", max: draft.max === p.max ? "" : p.max })}
                    />
                  ))}
                </FilterGroup>

                <FilterGroup title="School board">
                  {BOARDS.map((c) => (
                    <label
                      key={c}
                      className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2 text-sm text-[#4E5A68] transition hover:bg-[#F1F8FC]"
                    >
                      <input
                        type="checkbox"
                        checked={draft.board.includes(c)}
                        onChange={() => toggleMulti("board", c)}
                        className="h-4 w-4 rounded accent-[#0795DC]"
                      />
                      <span className="flex-1 text-xs sm:text-sm">{BOARD_LABEL[c] || c}</span>
                    </label>
                  ))}
                </FilterGroup>

                <FilterGroup title="Gender">
                  {GENDERS.map((c) => (
                    <Radio
                      key={c}
                      label={c}
                      checked={draft.gender[0] === c}
                      onPick={() => pick("gender", c)}
                    />
                  ))}
                </FilterGroup>
              </div>

              <div className="border-t border-[#E1E7EE] p-3">
                <button
                  type="button"
                  onClick={apply}
                  className="w-full rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] py-2.5 text-sm font-extrabold text-white shadow-md shadow-[#0A5C91]/20 transition hover:-translate-y-0.5 vv-btn"
                >
                  Apply filters
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Full-Screen Sticky Drawer Portal */}
          {mounted && showFilters && createPortal(
            <div className="fixed inset-0 z-[250] flex flex-col justify-end bg-black/60 backdrop-blur-sm lg:hidden">
              <div
                className="absolute inset-0"
                onClick={() => setShowFilters(false)}
              />
              <div className="relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl bg-white shadow-2xl overflow-hidden animate-fadeIn">
                <div className="shrink-0 border-b border-[#E1E7EE] bg-white px-5 pt-3 pb-3.5">
                  <div className="mx-auto mb-2.5 h-1.5 w-12 rounded-full bg-[#CBD5E1]" />
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="flex items-center gap-2 text-base sm:text-lg font-extrabold text-[#0B2A47]">
                      <Icon name="filters" className="h-5 w-5 text-[#0A7BBF]" /> Filters
                      {activeCount > 0 && (
                        <span className="rounded-full bg-[#EC0E58] px-2 py-0.5 text-xs text-white font-bold">
                          {activeCount}
                        </span>
                      )}
                    </h2>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={clearAll}
                        className="text-xs font-semibold text-[#EC0E58] hover:text-[#C8104F]"
                      >
                        Clear all
                      </button>
                      <button
                        type="button"
                        aria-label="Close filters"
                        onClick={() => setShowFilters(false)}
                        className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3F8] text-[#0B2A47] hover:bg-[#DDE7F0]"
                      >
                        <Icon name="x" className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto px-5 py-4 space-y-1">
                  {isBoarding || (!isDay && !isPlay) ? (
                    <>
                      <FilterGroup title="State">
                        <FilterList
                          noun="states"
                          searchable
                          options={stateOpts}
                          values={draft.state}
                          onToggle={(v) => toggleMulti("state", v)}
                          multi
                        />
                      </FilterGroup>
                      <FilterGroup title={draft.state.length === 1 ? `City in ${draft.state[0]}` : "City"}>
                        <FilterList
                          noun="cities"
                          searchable
                          options={cityOpts}
                          values={draft.city}
                          onToggle={(v) => toggleMulti("city", v)}
                          multi
                        />
                      </FilterGroup>
                    </>
                  ) : (
                    <>
                      <FilterGroup title="City">
                        <FilterList
                          noun="cities"
                          searchable
                          options={cityOpts}
                          values={draft.city}
                          onToggle={(v) => toggleMulti("city", v)}
                          multi
                        />
                      </FilterGroup>
                      <FilterGroup title={draft.city.length === 1 ? `Area in ${draft.city[0]}` : "Area / Locality"}>
                        <FilterList
                          noun="areas"
                          searchable
                          options={areaOpts}
                          values={draft.area}
                          onToggle={(v) => toggleMulti("area", v)}
                          multi
                        />
                      </FilterGroup>
                    </>
                  )}

                  <FilterGroup title="Category / Type">
                    {TYPES.filter((c) => c !== "Play School").map((c) => (
                      <Radio
                        key={c}
                        label={c}
                        checked={draft.type[0] === c}
                        onPick={() => pick("type", c)}
                      />
                    ))}
                    <Radio
                      label="Engineering Colleges"
                      checked={false}
                      onPick={() => { setShowFilters(false); router.push("/schools?type=Engineering"); }}
                    />
                    <Radio
                      label="Management Colleges"
                      checked={false}
                      onPick={() => { setShowFilters(false); router.push("/schools?type=Management"); }}
                    />
                  </FilterGroup>

                  <FilterGroup title="Class">
                    <FilterList
                      noun="classes"
                      options={classOpts}
                      values={draft.cls}
                      onToggle={(v) => toggleMulti("cls", v)}
                      limit={6}
                      multi
                    />
                  </FilterGroup>

                  <FilterGroup title="Annual fees">
                    <div className="grid grid-cols-2 gap-2 pb-2">
                      <input
                        inputMode="numeric"
                        placeholder="Min ₹"
                        value={draft.min}
                        onChange={(e) => setDraft({ ...draft, min: e.target.value.replace(/\D/g, "") })}
                        className={numInput}
                      />
                      <input
                        inputMode="numeric"
                        placeholder="Max ₹"
                        value={draft.max}
                        onChange={(e) => setDraft({ ...draft, max: e.target.value.replace(/\D/g, "") })}
                        className={numInput}
                      />
                    </div>
                    {FEE_PRESETS.map((p) => (
                      <Check
                        key={p.label}
                        label={p.label}
                        checked={draft.max === p.max && !draft.min}
                        onChange={() => setDraft({ ...draft, min: "", max: draft.max === p.max ? "" : p.max })}
                      />
                    ))}
                  </FilterGroup>

                  <FilterGroup title="School board">
                    {BOARDS.map((c) => (
                      <label
                        key={c}
                        className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2 text-sm text-[#4E5A68] transition hover:bg-[#F1F8FC]"
                      >
                        <input
                          type="checkbox"
                          checked={draft.board.includes(c)}
                          onChange={() => toggleMulti("board", c)}
                          className="h-4 w-4 rounded accent-[#0795DC]"
                        />
                        <span className="flex-1 text-xs sm:text-sm">{BOARD_LABEL[c] || c}</span>
                      </label>
                    ))}
                  </FilterGroup>

                  <FilterGroup title="Gender">
                    {GENDERS.map((c) => (
                      <Radio
                        key={c}
                        label={c}
                        checked={draft.gender[0] === c}
                        onPick={() => pick("gender", c)}
                      />
                    ))}
                  </FilterGroup>
                </div>

                <div className="shrink-0 border-t border-[#E1E7EE] bg-white p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-[0_-6px_20px_rgba(11,42,71,0.12)]">
                  <button
                    type="button"
                    onClick={apply}
                    className="w-full rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] py-3.5 text-sm sm:text-base font-extrabold text-white shadow-md active:scale-[0.99] transition hover:brightness-105"
                  >
                    Apply Filters {results.length > 0 ? `(${results.length} schools)` : ""}
                  </button>
                </div>
              </div>
            </div>,
            document.body
          )}
        </aside>

        {/* ---------- Results ---------- */}
        <div className="min-w-0">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-[26px] font-extrabold tracking-tight text-[#0B2A47]">{heading}</h2>
              <p className="mt-1 text-sm text-[#707E8F]">
                Showing {results.length} of {schools.length} schools
              </p>
            </div>
            <label className="flex items-center gap-3 text-sm text-[#5C6A7B]">
              Sort by
              <select
                value={sort}
                onChange={(e) => { setSort(e.target.value); setPage(1); }}
                className="h-9 sm:h-10 rounded-lg border border-[#D6DDE5] bg-white px-3 text-xs sm:text-sm font-semibold text-[#0B2A47] outline-none focus:border-[#0795DC] focus:ring-2 focus:ring-[#0795DC]/15"
              >
                <option value="recommended">Recommended</option>
                <option value="rating">Highest rated</option>
                <option value="fee-low">Fees: low to high</option>
                <option value="fee-high">Fees: high to low</option>
              </select>
            </label>
          </div>

          <ListingEditorialBlock
            variant="top"
            category={isDay ? "day" : "boarding"}
            locationTitle={applied.city[0] || applied.state[0] || place || "India"}
            stateTitle={applied.state[0] || (place && applied.city.length === 0 ? place : "")}
            cityName={applied.city[0] || ""}
            isAllIndia={!applied.city[0] && !applied.state[0] && (!place || place.toLowerCase() === "india")}
          />

          <div className="mt-4 space-y-3.5">
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <SchoolSkeletonCard key={i} />
              ))
            ) : needsChoice ? (
              <div className="rounded-2xl border border-dashed border-[#C9D3DE] bg-[#F6FAFD] p-10 text-center">
                <p className="text-lg font-extrabold text-[#0B2A47]">
                  {applied.type.length ? "Choose a city to see these schools" : "Choose day or boarding school first"}
                </p>
                <p className="mt-2 text-sm text-[#707E8F]">
                  {applied.type.length
                    ? "Day schools are listed city by city."
                    : "Pick a school type in the filters. Boarding schools can be browsed state by state."}
                </p>
                <button onClick={() => setShowFilters(true)} className="mt-5 rounded-xl bg-[#0A5C91] px-6 py-3 text-sm font-bold text-white hover:bg-[#0795DC] vv-btn lg:hidden">
                  Open filters
                </button>
              </div>
            ) : visible.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#C9D3DE] bg-[#F6FAFD] p-10 text-center">
                <p className="text-lg font-extrabold text-[#0B2A47]">No schools match these filters</p>
                <p className="mt-2 text-sm text-[#707E8F]">Try removing a filter or widening your fee range.</p>
                <button onClick={clearAll} className="mt-5 rounded-xl bg-[#0A5C91] px-6 py-3 text-sm font-bold text-white hover:bg-[#0795DC] vv-btn">
                  Clear all filters
                </button>
              </div>
            ) : (
              visible.map((s) => {
                const viewsCount = Number((s as School & { views?: number }).views ?? 0);
                return (
                  <article
                    key={s.id}
                    className="vv-ribbon-host vv-card group relative min-w-0 overflow-hidden rounded-2xl border border-[#E1E7EE] bg-white p-3.5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-transparent hover:shadow-xl hover:shadow-[#0795DC]/15 sm:p-4"
                  >
                    <span aria-hidden className="vv-card-ring" />
                    <span aria-hidden className="pointer-events-none absolute left-0 top-1/2 h-0 w-1.5 -translate-y-1/2 rounded-r-full bg-gradient-to-b from-[#EC0E58] to-[#0795DC] opacity-0 shadow-[0_0_14px_rgba(236,14,88,0.55)] transition-all duration-500 ease-out group-hover:h-3/5 group-hover:opacity-100" />
                    <div className="grid grid-cols-[minmax(0,1fr)] gap-4 md:grid-cols-[240px_minmax(0,1fr)] xl:min-h-[190px] xl:grid-cols-[260px_minmax(0,1fr)_230px] 2xl:grid-cols-[270px_minmax(0,1fr)_240px]">
                      {/* Photo: Single Cover Image */}
                      <div className="relative h-44 w-full overflow-hidden rounded-xl bg-[#E6F4FC] md:h-full md:min-h-[190px]">
                        <img src={s.image} alt={`${s.name} campus`} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-110" />
                        <Watermark />
                        {s.isFeatured && <CornerRibbon label="Featured" radius="1rem" />}
                        {s.verified && (
                          <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1.5 rounded-lg bg-[#0F7A3D] px-3 py-1.5 text-xs font-extrabold text-white shadow-md">
                            <Icon name="check" className="h-3.5 w-3.5 text-white" />
                            Verified
                          </span>
                        )}
                        {s.topRated && (
                          <span className={`absolute left-3 ${s.isFeatured || s.verified ? "bottom-3" : "top-3"} rounded-lg bg-[#0795DC] px-3 py-1.5 text-xs font-extrabold text-white shadow`}>
                            <span className="inline-flex items-center gap-1"><Icon name="star" filled className="h-3.5 w-3.5" /> Top rated</span>
                          </span>
                        )}
                        <span className="absolute bottom-3 right-3 rounded-lg bg-[#0B2A47]/85 px-2.5 py-1.5 text-xs font-bold text-white">
                          <Icon name="camera" className="mr-1 inline h-3.5 w-3.5 align-[-2px]" /> {s.photos} photos
                        </span>
                      </div>

                      {/* Details */}
                      <div className="flex min-w-0 flex-col justify-between py-0.5">
                        <div>
                          <h3 className="text-base font-extrabold leading-snug text-[#0B2A47] sm:text-lg" title={s.name}>
                            <Link href={schoolPath(s)} className="transition-colors duration-300 group-hover:text-[#0A7BBF]">{s.name}</Link>
                          </h3>
                          <p className="mt-1.5 line-clamp-1 text-sm text-[#707E8F]">
                            <Icon name="mapPin" className="mr-1 inline h-4 w-4 text-[#EC0E58]" /> {s.area}, {s.city === "Delhi" ? "New Delhi" : s.city}
                          </p>
                        </div>
                        <div className="mt-3">
                          <div className="flex flex-wrap items-center gap-2.5 text-sm">
                            <span className="rounded-lg bg-[#E1F1FA] px-3 py-1.5 text-xs font-extrabold text-[#0A5C91]">{BOARD_LABEL[s.board] ?? (s.board === "No Board" || s.board === "IB" ? "IB Board" : s.board)}</span>
                            <AdmissionBadge school={s} />
                            <span className="text-xs font-medium text-[#5C6A7B]">{s.grades}</span>
                          </div>
                          <p className="mt-2.5 text-xs font-medium text-[#5C6A7B]">{s.type} · {s.gender}</p>
                        </div>
                      </div>

                      {/* Price + actions */}
                      <div className="flex flex-col border-t border-[#E1E7EE] pt-5 md:col-span-2 xl:col-span-1 xl:justify-between xl:border-l xl:border-t-0 xl:pl-5 xl:pt-0 xl:text-right">
                        <div className="flex items-center justify-between gap-2 xl:flex-col xl:items-end xl:gap-1">
                          {/* Views pill placed directly to the left of Rating / Reviews */}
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
                            {s.reviews > 0 ? (
                              <span className="rounded-lg bg-[#FDE8EF] px-3 py-1.5 text-sm font-extrabold text-[#C8104F]">
                                <Icon name="star" filled className="mr-1 inline h-4 w-4 align-[-2px]" />
                                {s.rating} / 5
                              </span>
                            ) : (
                              <Link href={`${schoolPath(s)}/reviews`} className="text-xs text-[#5C6A7B] underline underline-offset-2 hover:text-[#0A7BBF]">
                                No reviews yet
                              </Link>
                            )}
                          </div>
                          {s.reviews > 0 && (
                            <Link href={`${schoolPath(s)}/reviews`} className="text-xs text-[#5C6A7B] underline underline-offset-2 hover:text-[#0A7BBF]">
                              {s.reviews} parent reviews
                            </Link>
                          )}
                        </div>
                        <div className="mt-4 xl:mt-0">
                          {s.fee > 0 ? (
                            <>
                              <p className="text-xs text-[#707E8F]">Annual tuition from</p>
                              <p className="text-2xl font-extrabold text-[#0B2A47]">{formatFee(s.fee)}</p>
                              <p className="text-xs text-[#8896A6]">per year · indicative</p>
                            </>
                          ) : (
                            <>
                              <p className="text-xs text-[#707E8F]">Annual tuition</p>
                              <p className="text-2xl font-extrabold text-[#0A5C91]">Beginning Soon</p>
                              <p className="text-xs text-[#8896A6]">Fee structure updating</p>
                            </>
                          )}
                        </div>
                        <a
                          href={`tel:${s.phone}`}
                          className="mt-3 inline-flex h-9 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border-2 border-[#0795DC] px-3 text-xs sm:text-[13px] font-extrabold text-[#0A7BBF] transition hover:bg-[#0795DC] hover:text-white xl:mt-0"
                        >
                          <Icon name="phone" className="h-4 w-4" /> Call Now
                        </a>
                      </div>
                    </div>

                    {/* Footer row */}
                    <div className="mt-3.5 flex flex-col gap-3 border-t border-[#E1E7EE] pt-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
                        <label className="flex cursor-pointer items-center gap-3 whitespace-nowrap text-sm font-semibold text-[#4E5A68]">
                          <input type="checkbox" checked={compare.includes(s.id)} onChange={() => toggleCompare(s.id)} className="h-4 w-4 accent-[#EC0E58]" />
                          Add to compare
                        </label>
                        <span className="hidden items-center gap-1.5 whitespace-nowrap text-xs text-[#707E8F] sm:flex"><Icon name="school" className="h-4 w-4" /> Campus visits available</span>
                      </div>
                      <div className="grid w-full grid-cols-2 gap-2.5 sm:w-auto sm:grid-cols-[125px_125px]">
                        <Link href={schoolPath(s)} className="inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg border border-[#D6DDE5] px-3 text-xs sm:text-[13px] font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:text-[#0A7BBF]">
                          View School
                        </Link>
                        <button
                          type="button"
                          onClick={() => setEnquireSchool(s)}
                          className="vv-btn inline-flex h-9 items-center justify-center whitespace-nowrap rounded-lg bg-[#EC0E58] px-3.5 text-xs sm:text-[13px] font-extrabold text-white shadow-sm shadow-[#EC0E58]/25 transition hover:-translate-y-0.5 hover:bg-[#C8104F]"
                        >
                          Enquire &rarr;
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Pagination: Previous + Page X of Y + Load More (Next Page) */}
          {!loading && pages > 1 && (
            <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                disabled={current === 1}
                onClick={() => goTo(Math.max(1, current - 1))}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[#D6DDE5] bg-white px-5 text-sm font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:text-[#0A7BBF] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>← Previous</span>
              </button>

              <span className="rounded-xl bg-[#F1F8FC] px-4 py-2.5 text-xs font-extrabold text-[#0A5C91]">
                Page {current} of {pages}
              </span>

              <button
                type="button"
                disabled={current === pages}
                onClick={() => goTo(Math.min(pages, current + 1))}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] px-6 text-sm font-extrabold text-white shadow-md shadow-[#0A5C91]/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Load More →</span>
              </button>
            </nav>
          )}
        </div>
      </div>

      <ListingEditorialBlock
        variant="bottom"
        category={isDay ? "day" : "boarding"}
        locationTitle={applied.city[0] || applied.state[0] || place || "India"}
        stateTitle={applied.state[0] || (place && applied.city.length === 0 ? place : "")}
        cityName={applied.city[0] || ""}
        isAllIndia={!applied.city[0] && !applied.state[0] && (!place || place.toLowerCase() === "india")}
      />

      {showReviews && place && (
        <LocationReviews
          place={place}
          type={typeName}
          schools={schools.filter((x) =>
            applied.city.length
              ? applied.city.includes(x.city)
              : applied.state.length
              ? applied.state.includes(stateFor(x))
              : true
          )}
        />
      )}

      {/* Floating compare bar */}
      {compare.length > 0 && (
        <div className="fixed inset-x-0 bottom-4 z-40 mx-auto flex w-[calc(100%-2rem)] max-w-xl items-center justify-between gap-4 rounded-2xl bg-[#0B2A47] px-5 py-4 text-white shadow-2xl">
          <p className="text-sm font-semibold">{compare.length} of 3 schools selected</p>
          <div className="flex gap-2">
            <button onClick={() => setCompare([])} className="rounded-lg px-3 py-2 text-sm text-white/80 hover:text-white">Clear</button>
            <button onClick={() => router.push(`/compare?ids=${compare.join(",")}`)} className="rounded-xl bg-[#EC0E58] px-5 py-2.5 text-sm font-extrabold hover:bg-[#C8104F]">
              Compare →
            </button>
          </div>
        </div>
      )}

      {/* Quick Enquiry Modal for any school on listing */}
      {enquireSchool && (
        <ApplyModal
          key={enquireSchool.id}
          schoolName={enquireSchool.name}
          schoolId={enquireSchool.id}
          city={enquireSchool.city}
          status="Admissions Open 2027-28"
          classes={classList(enquireSchool).map((c) => c.cls)}
          slabs={{
            "2027-28": feeSlabs(enquireSchool, "2027-28"),
            "2026-27": feeSlabs(enquireSchool, "2026-27"),
          }}
          initialOpen={true}
          onClose={() => setEnquireSchool(null)}
        />
      )}
    </section>
  );
}