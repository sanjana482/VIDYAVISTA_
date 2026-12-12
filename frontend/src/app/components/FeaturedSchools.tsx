"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { School } from "../data/schools";
import { BOARD_LABEL, stateFor } from "../data/schools";
import { normalizeType, readPreference, PREF_EVENT } from "../lib/preferences";
import { typePath } from "../lib/links";
import { openLocationPicker } from "../lib/places";
import { schoolPath } from "../lib/seo";
import { feeRange, lakh } from "../data/profile";
import Icon from "./Icon";
import { formatViews } from "../lib/formatViews";
import { badgeStyle, buttonStyle, headingStyle, sectionBgStyle, subtextStyle, type HomepageConfig } from "../lib/homepageConfig";

const BOARD_COLOR = [
  "bg-[#DDEAF2] text-[#0A5C91]",
  "bg-[#FAE5EC] text-[#C8104F]",
  "bg-[#E5EAF0] text-[#39506B]",
  "bg-[#FCE5ED] text-[#A34262]",
];

const feeText = (s: School) => {
  const r = feeRange(s);
  return r.min > 0 ? `${lakh(r.min)} – ${lakh(r.max)}` : "Ask school";
};

function getMonogram(name: string): string {
  const words = name.replace(/[^a-zA-Z\s]/g, "").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function cleanGrades(g?: string): string {
  if (!g) return "-";
  const m = g.match(/^0?(\d+)-([A-Za-z]+)$/i);
  if (m) {
    const start = m[1];
    const month = m[2].toLowerCase();
    const end = month === 'dec' ? '12' : month === 'oct' ? '10' : month === 'nov' ? '11' : month === 'sep' ? '9' : month === 'aug' ? '8' : month === 'jul' ? '7' : month === 'jun' ? '6' : month === 'may' ? '5' : month === 'apr' ? '4' : month === 'mar' ? '3' : month === 'feb' ? '2' : month === 'jan' ? '1' : month;
    return `Class ${start} – Class ${end}`;
  }
  return g;
}

const toCard = (s: School, i: number) => ({
  id: s.id,
  href: schoolPath(s),
  name: s.name,
  board: BOARD_LABEL[s.board] ?? s.board,
  type: s.type,
  gender: s.gender,
  location: `${s.area}, ${s.city}`,
  grades: cleanGrades(s.grades),
  fees: feeText(s),
  views: Number(s.views ?? 0),
  image: s.image,
  logo: s.logo || s.logoUrl || s.logo_url,
  monogram: getMonogram(s.name),
  color: BOARD_COLOR[i % BOARD_COLOR.length],
});

export default function FeaturedSchools({
  list = [],
  allSchools = [],
  config,
}: {
  list?: School[];
  allSchools?: School[];
  config?: HomepageConfig["featuredSchools"];
}) {
  const [pref, setPref] = useState(readPreference());

  useEffect(() => {
    const sync = () => setPref(readPreference());
    sync();
    window.addEventListener(PREF_EVENT, sync);
    return () => window.removeEventListener(PREF_EVENT, sync);
  }, []);

  const pool = allSchools.length > 0 ? allSchools : list;
  const activeType = pref ? normalizeType(pref.type) : "Boarding School";
  const isBoarding = activeType === "Boarding School";
  const activeLoc = (pref?.location || "").trim().toLowerCase();

  // Only show schools marked isFeatured === true for the active school type
  const featuredOfType = pool.filter((s) => {
    if (!s.isFeatured) return false;
    if (isBoarding) return s.type === "Boarding School";
    if (activeType === "Play School") return s.type === "Play School";
    return s.type === "Day School" || (s.type !== "Boarding School" && s.type !== "Play School");
  });

  // Sort by rating descending
  featuredOfType.sort((a, b) => (b.rating || 0) - (a.rating || 0));

  const manualIds = config?.schoolIds || [];
  let selectedList: School[] = [];
  if (manualIds.length > 0) {
    const byId = new Map(pool.map((s) => [s.id, s]));
    selectedList = manualIds.map((id) => byId.get(id)).filter(Boolean) as School[];
  }
  if (selectedList.length === 0) {
    const allFeatured = pool
      .filter((s) => s.isFeatured)
      .sort((a, b) => (b.rating || 0) - (a.rating || 0));
    const candidatePool = featuredOfType.length > 0 ? featuredOfType : allFeatured;
    if (candidatePool.length > 0) {
      if (activeLoc) {
        const locMatches = candidatePool.filter((s) =>
          isBoarding
            ? stateFor(s).toLowerCase() === activeLoc || s.city.toLowerCase() === activeLoc
            : s.city.toLowerCase() === activeLoc || (s.area && s.area.toLowerCase() === activeLoc) || stateFor(s).toLowerCase() === activeLoc
        );
        selectedList = locMatches.length > 0 ? locMatches : candidatePool.slice(0, 5);
      } else {
        selectedList = candidatePool;
      }
    }
  }

  const schools = selectedList.map(toCard);
  const router = useRouter();

  const handleExploreAll = () => {
    const p = readPreference();
    const type = p ? normalizeType(p.type) : normalizeType(activeType);
    if (p?.location && type) {
      router.push(typePath(type, p.location));
    } else {
      openLocationPicker(type);
    }
  };

  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [savedIds, setSavedIds] = useState<number[]>([]);

  // ---- carousel: `cur` is the school in the middle, its neighbours peek out on both sides ----
  const n = schools.length;
  const [cur, setCur] = useState(0);
  const [jumping, setJumping] = useState<number[]>([]);
  const curRef = useRef(0);
  const paused = useRef(false);
  const touchStartX = useRef(0);

  const offset = (idx: number, c: number) => {
    let o = (((idx - c) % n) + n) % n;
    if (o > n / 2) o -= n;
    return o;
  };

  const go = (dir: 1 | -1) => {
    if (n < 2) return;
    const from = curRef.current;
    const to = (from + dir + n) % n;
    const wrap = schools.map((_, i) => i).filter((i) => Math.abs(offset(i, to) - offset(i, from)) > 1);
    curRef.current = to;
    setJumping(wrap);
    setCur(to);
    if (wrap.length) window.setTimeout(() => setJumping([]), 60);
  };

  const goTo = (i: number) => {
    if (i === curRef.current) return;
    curRef.current = i;
    setJumping([]);
    setCur(i);
  };

  useEffect(() => {
    curRef.current = 0;
    setCur(0);
  }, [n]);

  // auto-change every 5 s
  useEffect(() => {
    if (n < 2) return;
    const id = window.setInterval(() => {
      if (!paused.current && !document.hidden) go(1);
    }, 5000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  function toggleCompare(id: number) {
    setCompareIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : current.length < 3 ? [...current, id] : current
    );
  }
  function toggleSaved(id: number) {
    setSavedIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  }

  function handleTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX;
    paused.current = true;
  }

  function handleTouchEnd(e: React.TouchEvent) {
    paused.current = false;
    const diff = touchStartX.current - e.changedTouches[0].clientX;
    if (Math.abs(diff) > 40) {
      go(diff > 0 ? 1 : -1);
    }
  }

  if (config?.visible === false || schools.length === 0) return null;

  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-[#FAFCFD] via-[#F1F5F8] to-[#F0F4F7] py-12 sm:py-16" style={sectionBgStyle(config?.style)}>
      <div className="pointer-events-none absolute -right-32 top-20 h-80 w-80 rounded-full bg-[#F6D7E1]/30 blur-3xl" />
      <div className="pointer-events-none absolute -left-32 bottom-10 h-80 w-80 rounded-full bg-[#D6DEE8]/30 blur-3xl" />

      <div className="relative mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#DDEAF2] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0A5C91]">
              <span className="h-2 w-2 rounded-full bg-[#0A7BBF]" />
              {config?.eyebrow || "Handpicked for you"}
            </span>
            <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl lg:text-4xl" style={headingStyle(config?.style)}>
              {config?.heading || "Featured Schools"}
            </h2>
            <p className="mt-2 max-w-xl text-xs sm:text-sm leading-6 text-[#5C6A7B]" style={subtextStyle(config?.style)}>
              {config?.subtext || "Discover schools highlighted by our verified partners."}
            </p>
          </div>

          <div className="w-fit rounded-full border border-[#F3D9E2] bg-[#FFF0F5] px-3.5 py-1.5 text-xs font-bold text-[#C8104F] shadow-sm" style={badgeStyle(config?.style)}>
            {config?.badge || "✦ Featured partner schools"}
          </div>
        </div>

        {compareIds.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C9D3DF] bg-white p-3.5 shadow-sm">
            <p className="text-xs sm:text-sm font-semibold text-[#0A5C91]">
              {compareIds.length} school{compareIds.length > 1 ? "s" : ""} selected for comparison
              {compareIds.length === 3 ? " (maximum reached)" : ""}
            </p>
            <button
              type="button"
              onClick={() => router.push(`/compare?ids=${compareIds.join(",")}`)}
              className="rounded-xl bg-[#0A5C91] px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#0B3A5C] transition-colors"
            >
              Compare Now →
            </button>
          </div>
        )}
      </div>

      {/* carousel stage */}
      <div
        className="vv-stage mt-8 sm:mt-10"
        role="group"
        aria-roledescription="carousel"
        aria-label="Featured schools"
        onPointerEnter={() => { paused.current = true; }}
        onPointerLeave={() => { paused.current = false; }}
        onFocusCapture={() => { paused.current = true; }}
        onBlurCapture={() => { paused.current = false; }}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        {schools.map((school, idx) => {
          const o = offset(idx, cur);
          const active = o === 0;
          const side = Math.abs(o) === 1;
          return (
            <div
              key={school.id}
              className="vv-slide"
              style={{ ["--o" as string]: o, ["--a" as string]: Math.min(Math.abs(o), 1) } as React.CSSProperties}
              data-side={side ? "" : undefined}
              data-far={Math.abs(o) > 1 ? "" : undefined}
              data-jump={jumping.includes(idx) ? "" : undefined}
              aria-hidden={active ? undefined : true}
            >
              {/* click on side peek card activates it */}
              {side && (
                <button
                  type="button"
                  aria-label={o < 0 ? "Previous school" : "Next school"}
                  onClick={() => go(o < 0 ? -1 : 1)}
                  className="absolute inset-0 z-20 cursor-pointer rounded-3xl"
                />
              )}
              <article
                className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[#D9E0E8] bg-white shadow-xl shadow-[#12304A]/8 md:flex-row transition-all duration-300"
                {...(active ? {} : ({ inert: "" } as object))}
              >
                {/* Photo container */}
                <div className="relative h-40 sm:h-52 md:h-full md:w-[38%] shrink-0 overflow-hidden bg-slate-100">
                  <img
                    src={school.image}
                    alt={`${school.name} campus`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10" />

                  {/* Featured Badge Pill */}
                  <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#EC0E58] to-[#C8104F] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md backdrop-blur-sm">
                    ✦ Featured
                  </span>

                  {/* Bookmark Button */}
                  <button
                    type="button"
                    aria-label={savedIds.includes(school.id) ? "Remove saved school" : "Save school"}
                    aria-pressed={savedIds.includes(school.id)}
                    onClick={() => toggleSaved(school.id)}
                    className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full shadow-md transition hover:scale-105 ${
                      savedIds.includes(school.id) ? "bg-[#FF9DBB] text-[#3B0B1E]" : "bg-white/95 text-[#4E5A68]"
                    }`}
                  >
                    <Icon name="heart" filled={savedIds.includes(school.id)} className={`h-4 w-4 ${savedIds.includes(school.id) ? "vv-heart" : ""}`} />
                  </button>
                </div>

                {/* Details container */}
                <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-5">
                  <div>
                    {/* Tags */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${school.color}`}>
                        {school.board}
                      </span>
                      <span className="rounded-md bg-[#ECF1F5] px-2 py-0.5 text-[11px] font-semibold text-[#5C6A7B]">
                        {school.gender} · {school.type}
                      </span>
                      {school.views > 0 && (
                        <span
                          className="inline-flex items-center gap-1 rounded-md border border-[#CBE7F8] bg-[#EEF6FC] px-2 py-0.5 text-[11px] font-bold text-[#0A5C91]"
                          title={`${school.views.toLocaleString("en-IN")} views`}
                        >
                          <svg
                            viewBox="0 0 24 24"
                            className="h-3 w-3 text-[#0795DC]"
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
                          <span>{formatViews(school.views)} views</span>
                        </span>
                      )}
                    </div>

                    {/* School Name with Logo Emblem */}
                    <div className="mt-2.5 flex items-start gap-3">
                      <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white shadow-sm overflow-hidden p-0.5">
                        {school.logo ? (
                          <img src={school.logo} alt={school.name} className="h-full w-full object-contain" />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#0B2A47] to-[#0A5C91] text-xs font-black tracking-wider text-white shadow-inner">
                            {school.monogram}
                          </span>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="line-clamp-1 sm:line-clamp-2 text-base sm:text-lg md:text-xl font-extrabold text-[#0B2A47] transition group-hover:text-[#0A7BBF] leading-snug">
                          {school.name}
                        </h3>
                        <p className="mt-1 flex items-center gap-1.5 text-xs text-[#687789]">
                          <Icon name="mapPin" className="h-3.5 w-3.5 shrink-0 text-[#0A7BBF]" />
                          <span className="truncate">{school.location}</span>
                        </p>
                      </div>
                    </div>

                    {/* Grades & Fees compact box */}
                    <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl bg-[#F4F7F9] p-2 sm:p-2.5 border border-[#E8EFF4]">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#89938B]">Grades</p>
                        <p className="mt-0.5 text-xs font-bold text-[#404A56] truncate">{school.grades}</p>
                      </div>
                      <div className="border-l border-[#D9E1E8] pl-2.5">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#89938B]">Annual fees*</p>
                        <p className="mt-0.5 text-xs sm:text-sm font-extrabold text-[#C8104F] truncate">{school.fees}</p>
                      </div>
                    </div>
                  </div>

                  {/* Actions row */}
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#E8EFF4] pt-2.5">
                    <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#5C6A7B] hover:text-[#0B2A47]">
                      <input
                        type="checkbox"
                        checked={compareIds.includes(school.id)}
                        onChange={() => toggleCompare(school.id)}
                        className="h-3.5 w-3.5 accent-[#0A7BBF] rounded"
                      />
                      Add to compare
                    </label>
                    <button
                      type="button"
                      onClick={() => router.push(school.href)}
                      className="vv-btn shrink-0 rounded-xl bg-gradient-to-r from-[#EC0E58] to-[#C8104F] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:shadow-md transition-all"
                    >
                      View School ↗
                    </button>
                  </div>
                </div>
              </article>
            </div>
          );
        })}
      </div>

      {/* Navigation Controls: Arrows + Dots */}
      {n > 1 && (
        <div className="relative mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Previous school"
            onClick={() => go(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D6DDE5] bg-white text-[#0A5C91] shadow-sm transition hover:bg-[#0A5C91] hover:text-white hover:scale-105 active:scale-95"
          >
            <Icon name="chevronLeft" className="h-4 w-4" />
          </button>
          <span className="flex items-center gap-1.5">
            {schools.map((s, i) => (
              <button
                key={s.id}
                type="button"
                aria-label={`Show school ${i + 1}`}
                onClick={() => goTo(i)}
                className="flex h-4 items-center"
              >
                <i
                  className={`block h-2 rounded-full transition-all duration-300 ${
                    i === cur ? "w-5 bg-[#EC0E58] shadow-sm" : "w-2 bg-[#0B2A47]/20 hover:bg-[#0B2A47]/40"
                  }`}
                />
              </button>
            ))}
          </span>
          <button
            type="button"
            aria-label="Next school"
            onClick={() => go(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D6DDE5] bg-white text-[#0A5C91] shadow-sm transition hover:bg-[#0A5C91] hover:text-white hover:scale-105 active:scale-95"
          >
            <Icon name="chevronRight" className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="relative mt-8 text-center">
        <button
          type="button"
          onClick={handleExploreAll}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0B2A47] to-[#1E4366] px-6 py-3 text-xs sm:text-sm font-extrabold text-white shadow-md shadow-[#0B2A47]/15 transition hover:-translate-y-0.5 hover:shadow-lg vv-btn"
        style={buttonStyle(config?.style)}
        >
          {config?.buttonText || "Explore All Schools"}
          <Icon name="arrowUpRight" className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
