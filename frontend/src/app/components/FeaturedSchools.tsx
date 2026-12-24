"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { School } from "../data/schools";
import { BOARD_LABEL, stateFor } from "../data/schools";
import { PREF_EVENT, readPreference, type Preference } from "../lib/preferences";
import { typePath } from "../lib/links";
import { openLocationPicker } from "../lib/places";
import { schoolPath } from "../lib/seo";
import { feeRange, lakh } from "../data/profile";
import Icon from "./Icon";
import { formatViews } from "../lib/formatViews";
import {
  badgeStyle,
  buttonStyle,
  headingStyle,
  sectionBgStyle,
  subtextStyle,
  type HomepageConfig,
} from "../lib/homepageConfig";
import {
  collegePath,
  fetchCollegesClient,
  formatCollegeFee,
  type CollegeListItem,
  type HigherEdSection,
} from "../lib/collegesApi";

type SectionTab = "boarding" | "day" | "engineering" | "management";

const SECTION_TABS: { id: SectionTab; label: string }[] = [
  { id: "boarding", label: "Boarding" },
  { id: "day", label: "Day Schools" },
  { id: "engineering", label: "Engineering" },
  { id: "management", label: "Management" },
];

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
    const map: Record<string, string> = {
      dec: "12",
      nov: "11",
      oct: "10",
      sep: "9",
      aug: "8",
      jul: "7",
      jun: "6",
      may: "5",
      apr: "4",
      mar: "3",
      feb: "2",
      jan: "1",
    };
    const end = map[month] || month;
    return `Class ${start} – Class ${end}`;
  }
  return g;
}

function prefToTab(t?: string): SectionTab {
  const v = (t || "").toLowerCase();
  if (v.includes("engineering")) return "engineering";
  if (v.includes("management")) return "management";
  if (v.includes("day")) return "day";
  return "boarding";
}

type CardItem = {
  key: string;
  numId: number;
  isCollege: boolean;
  href: string;
  name: string;
  board: string;
  subLabel: string;
  location: string;
  leftTitle: string;
  leftValue: string;
  rightTitle: string;
  rightValue: string;
  views: number;
  image: string;
  logo?: string;
  monogram: string;
  color: string;
};

const toSchoolCard = (s: School, i: number): CardItem => ({
  key: `school-${s.id}`,
  numId: s.id,
  isCollege: false,
  href: schoolPath(s),
  name: s.name,
  board: BOARD_LABEL[s.board] ?? s.board,
  subLabel: `${s.gender} · ${s.type}`,
  location: [s.area, s.city].filter(Boolean).join(", ") || s.city,
  leftTitle: "Grades",
  leftValue: cleanGrades(s.grades),
  rightTitle: "Annual fees*",
  rightValue: feeText(s),
  views: Number(s.views ?? 0),
  image: s.image || "",
  logo: s.logo || s.logoUrl || s.logo_url,
  monogram: getMonogram(s.name),
  color: BOARD_COLOR[i % BOARD_COLOR.length],
});

const toCollegeCard = (c: CollegeListItem, i: number, sec: HigherEdSection): CardItem => {
  const feeStr = formatCollegeFee(c.min_fee_inr, c.max_fee_inr);
  const avgPkg = c.average_package_lpa ? `₹${c.average_package_lpa} LPA` : "";
  const hiPkg = c.highest_package_lpa ? `₹${c.highest_package_lpa} LPA` : "";
  return {
    key: `college-${sec}-${c.id}`,
    numId: c.id,
    isCollege: true,
    href: collegePath(c),
    name: c.name,
    board: (c.exams && c.exams[0]) || c.ownership || (sec === "engineering" ? "B.Tech / M.Tech" : "MBA / PGDM"),
    subLabel: `${sec === "engineering" ? "Engineering" : "Management"}${c.institution_type ? ` · ${c.institution_type}` : ""}`,
    location: [c.city, c.state].filter(Boolean).join(", ") || c.state,
    leftTitle: "Courses",
    leftValue:
      (c.top_courses && c.top_courses.slice(0, 2).join(", ")) ||
      (c.courses_count ? `${c.courses_count} Courses` : sec === "engineering" ? "B.Tech / M.Tech" : "MBA / PGDM"),
    rightTitle: feeStr !== "On enquiry" ? "Total / Annual Fee*" : avgPkg ? "Avg Package" : "Annual fees*",
    rightValue: feeStr !== "On enquiry" ? feeStr : avgPkg || hiPkg || "On enquiry",
    views: Number(c.effective_views ?? 0),
    image: c.cover_image_url || "",
    logo: c.logo_url || "",
    monogram: getMonogram(c.name),
    color: BOARD_COLOR[i % BOARD_COLOR.length],
  };
};

export default function FeaturedSchools({
  list = [],
  allSchools = [],
  config,
}: {
  list?: School[];
  allSchools?: School[];
  config?: HomepageConfig["featuredSchools"];
}) {
  const router = useRouter();
  const [pref, setPref] = useState<Preference | null>(null);
  const [activeTab, setActiveTab] = useState<SectionTab>("boarding");
  const [collegesBySec, setCollegesBySec] = useState<Record<HigherEdSection, CollegeListItem[]>>({
    engineering: [],
    management: [],
  });
  const [loadingSec, setLoadingSec] = useState<HigherEdSection | null>(null);
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [savedKeys, setSavedKeys] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => {
      const saved = readPreference();
      setPref(saved);
      if (saved?.type) {
        setActiveTab(prefToTab(saved.type));
      }
    };
    sync();
    window.addEventListener(PREF_EVENT, sync);
    return () => window.removeEventListener(PREF_EVENT, sync);
  }, []);

  useEffect(() => {
    if (activeTab !== "engineering" && activeTab !== "management") return;
    if (collegesBySec[activeTab].length > 0) return;
    let alive = true;
    const sec: HigherEdSection = activeTab;
    setLoadingSec(sec);
    fetchCollegesClient({ section: sec, featured: 1, limit: 10, sort: "recommended" })
      .then((res) => {
        if (res.data.length > 0) return res.data;
        return fetchCollegesClient({ section: sec, limit: 10, sort: "recommended" }).then((fb) => fb.data);
      })
      .then((items) => {
        if (!alive) return;
        setCollegesBySec((prev) => ({ ...prev, [sec]: items }));
      })
      .finally(() => {
        if (alive) setLoadingSec((curr) => (curr === sec ? null : curr));
      });
    return () => {
      alive = false;
    };
  }, [activeTab, collegesBySec]);

  const isHigherEd = activeTab === "engineering" || activeTab === "management";
  const pool = (allSchools.length > 0 ? allSchools : list).filter((s) => s.type !== "Play School");
  const activeLoc = (pref?.location || "").trim().toLowerCase();

  let cards: CardItem[] = [];
  if (isHigherEd) {
    cards = collegesBySec[activeTab].map((c, idx) => toCollegeCard(c, idx, activeTab));
  } else {
    const targetType = activeTab === "boarding" ? "Boarding School" : "Day School";
    const featuredOfType = pool
      .filter((s) => s.isFeatured && s.type === targetType)
      .sort((a, b) => (b.rating || 0) - (a.rating || 0));

    const manualIds = config?.schoolIds || [];
    let selectedList: School[] = [];
    if (manualIds.length > 0 && activeTab === "boarding") {
      const byId = new Map(pool.map((s) => [s.id, s]));
      const picked = manualIds.map((id) => byId.get(id)).filter((s): s is School => Boolean(s && s.type === targetType));
      if (picked.length > 0) selectedList = picked;
    }

    if (selectedList.length === 0) {
      const fallbackType = pool
        .filter((s) => s.type === targetType)
        .sort((a, b) => (b.rating || 0) - (a.rating || 0));
      const candidatePool = featuredOfType.length > 0 ? featuredOfType : fallbackType.slice(0, 8);
      if (activeLoc) {
        const locMatches = candidatePool.filter((s) =>
          targetType === "Boarding School"
            ? stateFor(s).toLowerCase() === activeLoc || s.city.toLowerCase() === activeLoc
            : s.city.toLowerCase() === activeLoc ||
              (s.area && s.area.toLowerCase() === activeLoc) ||
              stateFor(s).toLowerCase() === activeLoc
        );
        selectedList = locMatches.length > 0 ? locMatches : candidatePool.slice(0, 6);
      } else {
        selectedList = candidatePool;
      }
    }
    cards = selectedList.map(toSchoolCard);
  }

  const handleExploreAll = () => {
    if (activeTab === "engineering") {
      router.push("/schools?type=Engineering");
      return;
    }
    if (activeTab === "management") {
      router.push("/schools?type=Management");
      return;
    }
    const target = activeTab === "boarding" ? "Boarding School" : "Day School";
    if (pref?.location) {
      router.push(typePath(target, pref.location));
    } else {
      openLocationPicker(target);
    }
  };

  // ---- carousel ----
  const n = cards.length;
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
    const wrap = cards.map((_, i) => i).filter((i) => Math.abs(offset(i, to) - offset(i, from)) > 1);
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
  }, [n, activeTab]);

  useEffect(() => {
    if (n < 2) return;
    const id = window.setInterval(() => {
      if (!paused.current && !document.hidden) go(1);
    }, 5000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, activeTab]);

  function toggleCompare(id: number) {
    setCompareIds((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : current.length < 3 ? [...current, id] : current
    );
  }
  function toggleSaved(key: string) {
    setSavedKeys((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));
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

  if (config?.visible === false) return null;

  const ctaLabel =
    activeTab === "engineering"
      ? "Explore All Engineering Colleges"
      : activeTab === "management"
      ? "Explore All Management Colleges"
      : activeTab === "day"
      ? "Explore All Day Schools"
      : config?.buttonText && config.buttonText !== "Explore All Schools"
      ? config.buttonText
      : "Explore All Boarding Schools";

  return (
    <section
      className="relative overflow-hidden bg-gradient-to-b from-[#FAFCFD] via-[#F1F5F8] to-[#F0F4F7] py-12 sm:py-16"
      style={sectionBgStyle(config?.style)}
    >
      <div className="pointer-events-none absolute -right-32 top-20 h-80 w-80 rounded-full bg-[#F6D7E1]/30 blur-3xl" />
      <div className="pointer-events-none absolute -left-32 bottom-10 h-80 w-80 rounded-full bg-[#D6DEE8]/30 blur-3xl" />

      <div className="relative mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#DDEAF2] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0A5C91]">
              <span className="h-2 w-2 rounded-full bg-[#0A7BBF]" />
              {config?.eyebrow || "Handpicked for you"}
            </span>
            <h2
              className="mt-3 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl lg:text-4xl"
              style={headingStyle(config?.style)}
            >
              {config?.heading || "Featured Schools & Colleges"}
            </h2>
            <p className="mt-2 max-w-xl text-xs sm:text-sm leading-6 text-[#5C6A7B]" style={subtextStyle(config?.style)}>
              {config?.subtext || "Discover featured boarding schools, day schools, engineering and management campuses."}
            </p>
          </div>

          <div
            className="w-fit rounded-full border border-[#F3D9E2] bg-[#FFF0F5] px-3.5 py-1.5 text-xs font-bold text-[#C8104F] shadow-sm"
            style={badgeStyle(config?.style)}
          >
            {config?.badge || "✦ Featured partner institutions"}
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-6 flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#DCE5EE] bg-white/95 p-1.5 shadow-sm">
            {SECTION_TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
                    active
                      ? "bg-[#0B2A47] text-white shadow-sm"
                      : "text-[#4E5A68] hover:bg-[#EEF6FC] hover:text-[#0A5C91]"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {!isHigherEd && compareIds.length > 0 && (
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

      {/* Loading / Empty states for Higher-Ed or empty categories */}
      {isHigherEd && loadingSec === activeTab && cards.length === 0 ? (
        <div className="relative mx-auto mt-8 max-w-[820px] px-4 sm:px-6">
          <div className="h-[260px] animate-pulse rounded-3xl border border-[#D9E0E8] bg-white/80 p-6 shadow-sm" />
        </div>
      ) : cards.length === 0 ? (
        <div className="relative mx-auto mt-8 max-w-[820px] px-4 sm:px-6">
          <div className="rounded-3xl border border-dashed border-[#C9D3DF] bg-white p-8 text-center shadow-sm">
            <p className="text-base font-extrabold text-[#0B2A47]">
              No featured {activeTab === "engineering" ? "Engineering" : activeTab === "management" ? "Management" : activeTab} institutions found yet
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#5C6A7B]">
              Open the complete directory or pick another category tab above.
            </p>
            <button
              type="button"
              onClick={handleExploreAll}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B2A47] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0795DC]"
            >
              {ctaLabel} →
            </button>
          </div>
        </div>
      ) : (
        /* carousel stage */
        <div
          className="vv-stage mt-8 sm:mt-10"
          role="group"
          aria-roledescription="carousel"
          aria-label="Featured institutions"
          onPointerEnter={() => {
            paused.current = true;
          }}
          onPointerLeave={() => {
            paused.current = false;
          }}
          onFocusCapture={() => {
            paused.current = true;
          }}
          onBlurCapture={() => {
            paused.current = false;
          }}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          {cards.map((item, idx) => {
            const o = offset(idx, cur);
            const active = o === 0;
            const side = Math.abs(o) === 1;
            const isSaved = savedKeys.includes(item.key);
            return (
              <div
                key={item.key}
                className="vv-slide"
                style={{ ["--o" as string]: o, ["--a" as string]: Math.min(Math.abs(o), 1) } as React.CSSProperties}
                data-side={side ? "" : undefined}
                data-far={Math.abs(o) > 1 ? "" : undefined}
                data-jump={jumping.includes(idx) ? "" : undefined}
                aria-hidden={active ? undefined : true}
              >
                {side && (
                  <button
                    type="button"
                    aria-label={o < 0 ? "Previous item" : "Next item"}
                    onClick={() => go(o < 0 ? -1 : 1)}
                    className="absolute inset-0 z-20 cursor-pointer rounded-3xl"
                  />
                )}
                <article
                  className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-[#D9E0E8] bg-white shadow-xl shadow-[#12304A]/8 md:flex-row transition-all duration-300"
                  {...(active ? {} : ({ inert: "" } as object))}
                >
                  {/* Photo container */}
                  <div className="relative h-40 sm:h-52 md:h-full md:w-[38%] shrink-0 overflow-hidden bg-gradient-to-br from-[#0B2A47] via-[#0A5C91] to-[#0795DC]">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={`${item.name} campus`}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-white">
                        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 text-2xl font-black tracking-wider backdrop-blur-sm border border-white/25">
                          {item.monogram}
                        </div>
                        <span className="mt-2.5 text-[11px] font-bold uppercase tracking-widest text-white/80">
                          {item.isCollege ? (activeTab === "engineering" ? "Engineering Campus" : "Management B-School") : "Verified School"}
                        </span>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10" />

                    {/* Featured Badge Pill */}
                    <span className="absolute left-3 top-3 z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#EC0E58] to-[#C8104F] px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md backdrop-blur-sm">
                      ✦ Featured
                    </span>

                    {/* Bookmark Button */}
                    <button
                      type="button"
                      aria-label={isSaved ? "Remove saved" : "Save"}
                      aria-pressed={isSaved}
                      onClick={() => toggleSaved(item.key)}
                      className={`absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full shadow-md transition hover:scale-105 ${
                        isSaved ? "bg-[#FF9DBB] text-[#3B0B1E]" : "bg-white/95 text-[#4E5A68]"
                      }`}
                    >
                      <Icon name="heart" filled={isSaved} className={`h-4 w-4 ${isSaved ? "vv-heart" : ""}`} />
                    </button>
                  </div>

                  {/* Details container */}
                  <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-5">
                    <div>
                      {/* Tags */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-extrabold ${item.color}`}>
                          {item.board}
                        </span>
                        <span className="rounded-md bg-[#ECF1F5] px-2 py-0.5 text-[11px] font-semibold text-[#5C6A7B]">
                          {item.subLabel}
                        </span>
                        {item.views > 0 && (
                          <span
                            className="inline-flex items-center gap-1 rounded-md border border-[#CBE7F8] bg-[#EEF6FC] px-2 py-0.5 text-[11px] font-bold text-[#0A5C91]"
                            title={`${item.views.toLocaleString("en-IN")} views`}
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
                            <span>{formatViews(item.views)} views</span>
                          </span>
                        )}
                      </div>

                      {/* Name with Logo Emblem */}
                      <div className="mt-2.5 flex items-start gap-3">
                        <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200/90 bg-white shadow-sm overflow-hidden p-0.5">
                          {item.logo ? (
                            <img src={item.logo} alt={item.name} className="h-full w-full object-contain" />
                          ) : (
                            <span className="flex h-full w-full items-center justify-center rounded-xl bg-gradient-to-br from-[#0B2A47] to-[#0A5C91] text-xs font-black tracking-wider text-white shadow-inner">
                              {item.monogram}
                            </span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="line-clamp-1 sm:line-clamp-2 text-base sm:text-lg md:text-xl font-extrabold text-[#0B2A47] transition group-hover:text-[#0A7BBF] leading-snug">
                            {item.name}
                          </h3>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-[#687789]">
                            <Icon name="mapPin" className="h-3.5 w-3.5 shrink-0 text-[#0A7BBF]" />
                            <span className="truncate">{item.location}</span>
                          </p>
                        </div>
                      </div>

                      {/* Info compact box */}
                      <div className="mt-2.5 grid grid-cols-2 gap-2 rounded-xl bg-[#F4F7F9] p-2 sm:p-2.5 border border-[#E8EFF4]">
                        <div>
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#89938B]">{item.leftTitle}</p>
                          <p className="mt-0.5 text-xs font-bold text-[#404A56] truncate">{item.leftValue}</p>
                        </div>
                        <div className="border-l border-[#D9E1E8] pl-2.5">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[#89938B]">{item.rightTitle}</p>
                          <p className="mt-0.5 text-xs sm:text-sm font-extrabold text-[#C8104F] truncate">{item.rightValue}</p>
                        </div>
                      </div>
                    </div>

                    {/* Actions row */}
                    <div className="mt-3 flex items-center justify-between gap-3 border-t border-[#E8EFF4] pt-2.5">
                      {!item.isCollege ? (
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#5C6A7B] hover:text-[#0B2A47]">
                          <input
                            type="checkbox"
                            checked={compareIds.includes(item.numId)}
                            onChange={() => toggleCompare(item.numId)}
                            className="h-3.5 w-3.5 accent-[#0A7BBF] rounded"
                          />
                          Add to compare
                        </label>
                      ) : (
                        <button
                          type="button"
                          onClick={handleExploreAll}
                          className="text-xs font-bold text-[#0A5C91] hover:underline"
                        >
                          All {activeTab === "engineering" ? "Engineering" : "Management"} →
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => router.push(item.href)}
                        className="vv-btn shrink-0 rounded-xl bg-gradient-to-r from-[#EC0E58] to-[#C8104F] px-4 py-2 text-xs font-extrabold text-white shadow-sm hover:shadow-md transition-all"
                      >
                        {item.isCollege ? "View College ↗" : "View School ↗"}
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      )}

      {/* Navigation Controls */}
      {n > 1 && (
        <div className="relative mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            aria-label="Previous featured"
            onClick={() => go(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D6DDE5] bg-white text-[#0A5C91] shadow-sm transition hover:bg-[#0A5C91] hover:text-white hover:scale-105 active:scale-95"
          >
            <Icon name="chevronLeft" className="h-4 w-4" />
          </button>

          <span className="flex items-center gap-1.5">
            {cards.map((s, i) => (
              <button
                key={s.key}
                type="button"
                aria-label={`Show item ${i + 1}`}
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
            aria-label="Next featured"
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
          {ctaLabel}
          <Icon name="arrowUpRight" className="h-4 w-4" />
        </button>
      </div>
    </section>
  );
}
