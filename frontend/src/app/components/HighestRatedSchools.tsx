"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { BOARD_LABEL, stateFor, type School } from "../data/schools";
import { buildCategoryLocationPath, getSavedLocationFor, PREF_EVENT, readPreference, savePreference, typeRank, type Preference } from "../lib/preferences";
import { typePath } from "../lib/links";
import { openLocationPicker } from "../lib/places";
import { schoolPath } from "../lib/seo";
import { feeRange, lakh } from "../data/profile";
import Icon, { Stars } from "./Icon";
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

const feeText = (s: School) => {
  const r = feeRange(s);
  return r.min > 0 ? `${lakh(r.min)} – ${lakh(r.max)}` : "Ask school";
};

function getMonogram(name: string): string {
  const words = name.replace(/[^a-zA-Z\s]/g, "").trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

function prefToTab(t?: string): SectionTab {
  const v = (t || "").toLowerCase();
  if (v.includes("engineering")) return "engineering";
  if (v.includes("management")) return "management";
  if (v.includes("day")) return "day";
  return "boarding";
}

type RatedCard = {
  key: string;
  isCollege: boolean;
  href: string;
  name: string;
  rating: number;
  reviews: number;
  views: number;
  board: string;
  subTag: string;
  type: string;
  location: string;
  feeLabel: string;
  fees: string;
  image: string;
  monogram: string;
};

const toSchoolCard = (s: School): RatedCard => ({
  key: `school-${s.id}`,
  isCollege: false,
  href: schoolPath(s),
  name: s.name,
  rating: s.rating,
  reviews: s.reviews,
  views: Number(s.views ?? 0),
  board: BOARD_LABEL[s.board] ?? s.board,
  subTag: `${s.gender} · ${s.type}`,
  type: s.type,
  location: [s.area, s.city].filter(Boolean).join(", ") || s.city,
  feeLabel: "Annual Tuition",
  fees: feeText(s),
  image: s.image || "",
  monogram: getMonogram(s.name),
});

const toCollegeCard = (c: CollegeListItem, sec: HigherEdSection): RatedCard => {
  const feeStr = formatCollegeFee(c.min_fee_inr, c.max_fee_inr);
  const pkgStr = c.average_package_lpa ? `₹${c.average_package_lpa} LPA` : "";
  return {
    key: `college-${sec}-${c.id}`,
    isCollege: true,
    href: collegePath(c),
    name: c.name,
    rating: Number(c.effective_rating ?? c.rating ?? 4.4),
    reviews: Number(c.effective_reviews_count ?? 24),
    views: Number(c.effective_views ?? 0),
    board: (c.exams && c.exams[0]) || c.ownership || (sec === "engineering" ? "Engineering" : "Management"),
    subTag: sec === "engineering" ? "B.Tech / M.Tech" : "MBA / PGDM",
    type: sec === "engineering" ? "Engineering" : "Management",
    location: [c.city, c.state].filter(Boolean).join(", ") || c.state,
    feeLabel: feeStr !== "On enquiry" ? "Annual / Course Fee" : pkgStr ? "Avg Placement CTC" : "Annual Fee",
    fees: feeStr !== "On enquiry" ? feeStr : pkgStr || "On enquiry",
    image: c.cover_image_url || "",
    monogram: getMonogram(c.name),
  };
};

export default function HighestRatedSchools({
  list = [],
  allSchools = [],
  config,
}: {
  list?: School[];
  allSchools?: School[];
  config?: HomepageConfig["highestRated"];
}) {
  const router = useRouter();
  const [pref, setPref] = useState<Preference | null>(null);
  const [activeTab, setActiveTab] = useState<SectionTab>("boarding");
  const [collegesBySec, setCollegesBySec] = useState<Record<HigherEdSection, CollegeListItem[]>>({
    engineering: [],
    management: [],
  });
  const [loadingSec, setLoadingSec] = useState<HigherEdSection | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [savedKeys, setSavedKeys] = useState<string[]>([]);
  const fetchedSecs = useRef<Record<HigherEdSection, boolean>>({ engineering: false, management: false });

  useEffect(() => {
    const sync = () => {
      const saved = readPreference();
      setPref(saved);
      if (saved?.type) setActiveTab(prefToTab(saved.type));
    };
    sync();
    window.addEventListener(PREF_EVENT, sync);
    return () => window.removeEventListener(PREF_EVENT, sync);
  }, []);

  const limit = config?.limit && config.limit > 0 ? config.limit : 12;

  useEffect(() => {
    if (activeTab !== "engineering" && activeTab !== "management") return;
    if (fetchedSecs.current[activeTab]) return;
    fetchedSecs.current[activeTab] = true;
    let alive = true;
    const sec: HigherEdSection = activeTab;
    setLoadingSec(sec);
    fetchCollegesClient({ section: sec, limit, sort: "rating" })
      .then((res) => {
        if (!alive) return;
        setCollegesBySec((prev) => ({ ...prev, [sec]: res.data }));
      })
      .finally(() => {
        if (alive) setLoadingSec((curr) => (curr === sec ? null : curr));
      });
    return () => {
      alive = false;
    };
  }, [activeTab, limit]);

  const isHigherEd = activeTab === "engineering" || activeTab === "management";
  const pool = (allSchools.length > 0 ? allSchools : list).filter((s) => s.type !== "Play School");
  const activeLoc = (pref?.location || "").trim().toLowerCase();

  let cards: RatedCard[] = [];
  if (isHigherEd) {
    cards = collegesBySec[activeTab].slice(0, limit).map((c) => toCollegeCard(c, activeTab));
  } else {
    const isBoarding = activeTab === "boarding";
    let matches: School[] = [];
    if (isBoarding) {
      const boardingSchools = pool.filter((s) => s.type === "Boarding School" && s.rating > 0);
      if (activeLoc) {
        const stateMatches = boardingSchools.filter(
          (s) => stateFor(s).toLowerCase() === activeLoc || s.city.toLowerCase() === activeLoc
        );
        if (stateMatches.length >= 4) {
          matches = stateMatches;
        } else {
          const otherBoarding = boardingSchools.filter(
            (s) => stateFor(s).toLowerCase() !== activeLoc && s.city.toLowerCase() !== activeLoc
          );
          matches = [...stateMatches, ...otherBoarding];
        }
      } else {
        matches = boardingSchools;
      }
    } else {
      const daySchools = pool.filter((s) => s.type === "Day School" && s.rating > 0);
      if (activeLoc) {
        const cityMatches = daySchools.filter(
          (s) => s.city.toLowerCase() === activeLoc || (s.area && s.area.toLowerCase() === activeLoc)
        );
        if (cityMatches.length >= 4) {
          matches = cityMatches;
        } else {
          const stateMatches = daySchools.filter(
            (s) =>
              s.city.toLowerCase() !== activeLoc &&
              (!s.area || s.area.toLowerCase() !== activeLoc) &&
              stateFor(s).toLowerCase() === activeLoc
          );
          const otherDay = daySchools.filter(
            (s) =>
              s.city.toLowerCase() !== activeLoc &&
              (!s.area || s.area.toLowerCase() !== activeLoc) &&
              stateFor(s).toLowerCase() !== activeLoc
          );
          matches = [...cityMatches, ...stateMatches, ...otherDay];
        }
      } else {
        matches = daySchools;
      }
    }

    matches.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);

    const seen = new Set(matches.map((s) => s.id));
    if (matches.length < 4) {
      const fallbackPool = isBoarding
        ? pool.filter((s) => s.type === "Boarding School")
        : pool.filter((s) => s.type === "Day School");
      const otherRated = fallbackPool
        .filter((s) => !seen.has(s.id))
        .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0));
      for (const s of otherRated) {
        seen.add(s.id);
        matches.push(s);
        if (matches.length >= 4) break;
      }
    }
    cards = [...matches.slice(0, Math.min(limit, matches.length))]
      .sort((a, b) => typeRank(a.type) - typeRank(b.type))
      .map(toSchoolCard);
  }

  const handleExploreAll = () => {
    const tabMap = {
      boarding: "Boarding Schools",
      day: "Day Schools",
      engineering: "Engineering Colleges",
      management: "Management Colleges",
    } as const;
    const prefType = tabMap[activeTab];
    const savedLoc = getSavedLocationFor(prefType);
    if (!savedLoc) {
      openLocationPicker(prefType);
      return;
    }
    savePreference({ type: prefType, location: savedLoc });
    router.push(buildCategoryLocationPath(activeTab, savedLoc));
  };

  function scrollSchools(direction: "left" | "right") {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollBy({ left: direction === "left" ? -310 : 310, behavior: "smooth" });
  }

  function toggleSaved(key: string) {
    setSavedKeys((current) =>
      current.includes(key) ? current.filter((savedKey) => savedKey !== key) : [...current, key]
    );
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
      className="overflow-hidden bg-gradient-to-b from-[#FCF6F8] via-[#F8F0F3] to-[#F3F8FB] py-12 sm:py-16"
      style={sectionBgStyle(config?.style)}
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Heading and navigation arrows */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              className="inline-flex rounded-full bg-[#FCDDE7] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#C8104F]"
              style={badgeStyle(config?.style)}
            >
              {config?.badge || "Parent favourites"}
            </span>
            <h2
              className="mt-3 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl lg:text-4xl"
              style={headingStyle(config?.style)}
            >
              {config?.heading || "Highest Rated Schools & Colleges"}
            </h2>
            <p className="mt-2 max-w-2xl text-xs sm:text-sm leading-6 text-[#626F7D]" style={subtextStyle(config?.style)}>
              {config?.subtext || "Explore top-rated institutions, parent & student reviews, and verified fee details."}
            </p>
          </div>

          <div className="flex shrink-0 gap-2 pb-1">
            <button
              type="button"
              onClick={() => scrollSchools("left")}
              aria-label="Previous items"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EAD3DB] bg-white text-[#C8104F] shadow-sm transition hover:border-[#C8104F] hover:bg-[#FAE5EC] hover:scale-105 active:scale-95"
            >
              <Icon name="chevronLeft" className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollSchools("right")}
              aria-label="Next items"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#EAD3DB] bg-white text-[#C8104F] shadow-sm transition hover:border-[#C8104F] hover:bg-[#FAE5EC] hover:scale-105 active:scale-95"
            >
              <Icon name="chevronRight" className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#ECD6DF] bg-white/95 p-1.5 shadow-sm">
            {SECTION_TABS.map((t) => {
              const active = activeTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-all ${
                    active
                      ? "bg-[#C8104F] text-white shadow-sm"
                      : "text-[#4E5A68] hover:bg-[#FCE8F0] hover:text-[#C8104F]"
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Loading / Empty states */}
        {isHigherEd && loadingSec === activeTab && cards.length === 0 ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-[340px] animate-pulse rounded-3xl border border-[#DDE2E8] bg-white/80" />
            ))}
          </div>
        ) : cards.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-[#E2C9D3] bg-white p-8 text-center shadow-sm">
            <p className="text-base font-extrabold text-[#0B2A47]">
              No highest-rated {activeTab === "engineering" ? "Engineering" : activeTab === "management" ? "Management" : activeTab} institutions found yet
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#5C6A7B]">
              Open the directory or switch between categories above.
            </p>
            <button
              type="button"
              onClick={handleExploreAll}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#C8104F] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0B2A47]"
            >
              {ctaLabel} →
            </button>
          </div>
        ) : (
          /* Scrollable track */
          <div
            ref={scrollRef}
            className="vv-rate-track mt-8 flex snap-x snap-mandatory gap-4 sm:gap-5 overflow-x-auto scroll-smooth pb-6 pt-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {cards.map((item) => {
              const saved = savedKeys.includes(item.key);
              return (
                <article
                  key={item.key}
                  className="vv-rate-card group w-[275px] sm:w-[295px] shrink-0 snap-start rounded-3xl border border-[#DDE2E8] bg-white shadow-sm transition-all duration-300 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    {/* Photo with overlays */}
                    <div className="relative h-44 overflow-hidden bg-gradient-to-br from-[#0B2A47] via-[#0A5C91] to-[#C8104F]">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={`${item.name} campus`}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center p-4 text-white">
                          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-white/25 bg-white/15 text-xl font-black tracking-wider">
                            {item.monogram}
                          </div>
                          <span className="mt-2 text-[10px] font-bold uppercase tracking-widest text-white/85">
                            {item.subTag}
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/10" />

                      {/* Rating Pill */}
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-black text-[#0B2A47] shadow-md backdrop-blur-md border border-white/70">
                        <Icon name="star" filled className="h-3.5 w-3.5 text-[#E99A24]" />
                        <span>{item.rating.toFixed(1)}</span>
                        <span className="text-[10px] font-semibold text-[#707E8F]">({item.reviews})</span>
                      </span>

                      {/* Bookmark Button */}
                      <button
                        type="button"
                        aria-label={saved ? "Remove saved" : "Save"}
                        aria-pressed={saved}
                        onClick={() => toggleSaved(item.key)}
                        className={`absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full shadow-md transition hover:scale-105 ${
                          saved ? "bg-[#FF9DBB] text-[#3B0B1E]" : "bg-white text-[#C8104F]"
                        }`}
                      >
                        <Icon name="heart" filled={saved} className="h-4 w-4" />
                      </button>
                    </div>

                    {/* Body Content */}
                    <div className="p-4 sm:p-5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-md bg-[#DDEAF2] px-2 py-0.5 text-[11px] font-extrabold text-[#0A5C91]">
                          {item.board}
                        </span>
                        <span className="rounded-md bg-[#FCE5ED] px-2 py-0.5 text-[11px] font-bold text-[#C8104F]">
                          {item.subTag}
                        </span>
                      </div>

                      <h3 className="mt-2.5 line-clamp-1 text-base sm:text-lg font-extrabold text-[#0B2A47] transition group-hover:text-[#C8104F]">
                        {item.name}
                      </h3>

                      <p className="mt-1 flex items-center gap-1.5 text-xs text-[#707E8F] truncate">
                        <Icon name="mapPin" className="h-3.5 w-3.5 shrink-0 text-[#EC0E58]" />
                        <span className="truncate">{item.location}</span>
                      </p>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <Stars value={item.rating} className="h-3.5 w-3.5" />
                          <span className="font-bold text-[#0B2A47]">{item.rating.toFixed(1)}/5</span>
                        </div>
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

                      <div className="mt-3 rounded-xl bg-[#FFF5F8] border border-[#FCD4E2] px-3 py-2 flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#8A7A82]">{item.feeLabel}</span>
                        <span className="text-xs sm:text-sm font-extrabold text-[#C8104F]">{item.fees}</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="px-4 pb-4 sm:px-5 sm:pb-5 pt-0">
                    <button
                      type="button"
                      onClick={() => router.push(item.href)}
                      className="w-full flex items-center justify-center gap-2 rounded-xl border border-[#DDE2E8] bg-white py-2 text-xs font-extrabold text-[#0B2A47] group-hover:bg-[#C8104F] group-hover:text-white group-hover:border-transparent transition-all shadow-sm"
                    >
                      {item.isCollege ? "View College" : "View School"}
                      <Icon name="chevronRight" className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Explore All CTA */}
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
      </div>
    </section>
  );
}
