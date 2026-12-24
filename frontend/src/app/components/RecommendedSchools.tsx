"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PREF_EVENT, readPreference, type Preference } from "../lib/preferences";
import { typePath } from "../lib/links";
import { openLocationPicker } from "../lib/places";
import { BOARD_LABEL, stateFor, type School } from "../data/schools";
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

function prefToTab(t?: string): SectionTab {
  const v = (t || "").toLowerCase();
  if (v.includes("engineering")) return "engineering";
  if (v.includes("management")) return "management";
  if (v.includes("day")) return "day";
  return "boarding";
}

type RecCard = {
  key: string;
  numId: number;
  isCollege: boolean;
  href: string;
  name: string;
  rating: number;
  reviews: number;
  views: number;
  board: string;
  type: string;
  location: string;
  feeLabel: string;
  fees: string;
};

const toSchoolCard = (s: School): RecCard => ({
  key: `school-${s.id}`,
  numId: s.id,
  isCollege: false,
  href: schoolPath(s),
  name: s.name,
  rating: s.rating,
  reviews: s.reviews,
  views: Number(s.views ?? 0),
  board: BOARD_LABEL[s.board] ?? s.board,
  type: s.type,
  location: [s.area, s.city].filter(Boolean).join(", ") || s.city,
  feeLabel: "Annual fee",
  fees: feeText(s),
});

const toCollegeCard = (c: CollegeListItem, sec: HigherEdSection): RecCard => {
  const feeStr = formatCollegeFee(c.min_fee_inr, c.max_fee_inr);
  const pkgStr = c.average_package_lpa ? `Avg CTC: ₹${c.average_package_lpa} LPA` : "";
  return {
    key: `college-${sec}-${c.id}`,
    numId: c.id,
    isCollege: true,
    href: collegePath(c),
    name: c.name,
    rating: Number(c.effective_rating ?? c.rating ?? 4.4),
    reviews: Number(c.effective_reviews_count ?? 18),
    views: Number(c.effective_views ?? 0),
    board: (c.exams && c.exams[0]) || c.ownership || (sec === "engineering" ? "Engineering" : "Management"),
    type: sec === "engineering" ? "Engineering" : "Management",
    location: [c.city, c.state].filter(Boolean).join(", ") || c.state,
    feeLabel: feeStr !== "On enquiry" ? "Annual / Course fee" : pkgStr ? "Placement CTC" : "Annual fee",
    fees: feeStr !== "On enquiry" ? feeStr : pkgStr || "On enquiry",
  };
};

export default function RecommendedSchools({
  list = [],
  allSchools = [],
  config,
}: {
  list?: School[];
  allSchools?: School[];
  config?: HomepageConfig["recommendedSchools"];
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
  const [selectedSchools, setSelectedSchools] = useState<number[]>([]);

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

  useEffect(() => {
    if (activeTab !== "engineering" && activeTab !== "management") return;
    if (collegesBySec[activeTab].length > 0) return;
    let alive = true;
    const sec: HigherEdSection = activeTab;
    setLoadingSec(sec);
    fetchCollegesClient({ section: sec, recommended: 1, limit: 12, sort: "recommended" })
      .then((res) => {
        if (res.data.length > 0) return res.data;
        return fetchCollegesClient({ section: sec, limit: 12, sort: "recommended" }).then((fb) => fb.data);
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

  let cards: RecCard[] = [];
  if (isHigherEd) {
    cards = collegesBySec[activeTab].slice(0, 12).map((c) => toCollegeCard(c, activeTab));
  } else {
    const isBoarding = activeTab === "boarding";
    const targetType = isBoarding ? "Boarding School" : "Day School";
    let matches: School[] = [];
    if (isBoarding) {
      const boardingSchools = pool.filter((s) => s.type === "Boarding School");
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
      const daySchools = pool.filter((s) => s.type === "Day School");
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

    matches.sort((a, b) => (b.rating || 0) - (a.rating || 0) || (b.reviews || 0) - (a.reviews || 0));

    const seen = new Set(matches.map((s) => s.id));
    if (matches.length < 4) {
      const fallbackPool = pool.filter((s) => s.type === targetType);
      for (const s of fallbackPool) {
        if (!seen.has(s.id)) {
          seen.add(s.id);
          matches.push(s);
          if (matches.length >= 4) break;
        }
      }
    }

    const manualIds = config?.schoolIds || [];
    let selectedList: School[] = [];
    if (manualIds.length > 0 && isBoarding) {
      const byId = new Map(pool.map((s) => [s.id, s]));
      const picked = manualIds.map((id) => byId.get(id)).filter((s): s is School => Boolean(s && s.type === targetType));
      if (picked.length > 0) selectedList = picked;
    }
    if (selectedList.length === 0) {
      selectedList = matches.slice(0, Math.max(4, Math.min(12, matches.length)));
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

  function scroll(dir: "left" | "right") {
    if (!scrollRef.current) return;
    scrollRef.current.scrollBy({ left: dir === "left" ? -320 : 320, behavior: "smooth" });
  }

  function toggleCompare(id: number) {
    setSelectedSchools((current) =>
      current.includes(id)
        ? current.filter((schoolId) => schoolId !== id)
        : current.length < 3
        ? [...current, id]
        : current
    );
  }

  function openCompare() {
    if (selectedSchools.length > 0) {
      router.push(`/compare?ids=${selectedSchools.join(",")}`);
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
      className="bg-[#FAFDFE] py-12 sm:py-16 border-t border-[#E8EEF5]"
      style={sectionBgStyle(config?.style)}
    >
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Section heading & slider buttons */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span
              className="inline-flex rounded-full bg-[#DDEAF2] px-3.5 py-1.5 text-xs font-extrabold uppercase tracking-wider text-[#0E547C]"
              style={badgeStyle(config?.style)}
            >
              {config?.eyebrow || "Discover institutions"}
            </span>
            <h2
              className="mt-3 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl lg:text-4xl"
              style={headingStyle(config?.style)}
            >
              {config?.heading || "Recommended Schools & Colleges"}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-[#626F7D]" style={subtextStyle(config?.style)}>
              {config?.subtext || "Handpicked institutions recommended by our education team."}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-block pr-2 text-xs font-bold text-[#C8104F]">
              ✦ {config?.badge || "Picked by our team"}
            </span>
            <button
              type="button"
              aria-label="Scroll left"
              onClick={() => scroll("left")}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D6DDE5] bg-white text-[#0A5C91] shadow-sm transition hover:bg-[#0A5C91] hover:text-white"
            >
              <Icon name="chevronLeft" className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Scroll right"
              onClick={() => scroll("right")}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#D6DDE5] bg-white text-[#0A5C91] shadow-sm transition hover:bg-[#0A5C91] hover:text-white"
            >
              <Icon name="chevronRight" className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-[#DCE5EE] bg-white p-1.5 shadow-sm">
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

        {/* Horizontal Slider / Loading / Empty */}
        {isHigherEd && loadingSec === activeTab && cards.length === 0 ? (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="h-[240px] animate-pulse rounded-2xl border border-[#DFE7EE] bg-white" />
            ))}
          </div>
        ) : cards.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-[#C9D3DF] bg-white p-8 text-center shadow-sm">
            <p className="text-base font-extrabold text-[#0B2A47]">
              No recommended {activeTab === "engineering" ? "Engineering" : activeTab === "management" ? "Management" : activeTab} institutions found yet
            </p>
            <p className="mt-1 text-xs sm:text-sm text-[#5C6A7B]">
              Open the directory or switch categories above.
            </p>
            <button
              type="button"
              onClick={handleExploreAll}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#0B2A47] px-5 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#0795DC]"
            >
              {ctaLabel} →
            </button>
          </div>
        ) : (
          <div
            ref={scrollRef}
            className="mt-8 flex gap-4 sm:gap-5 overflow-x-auto scroll-smooth pb-4 pt-1 snap-x scrollbar-none"
          >
            {cards.map((item) => {
              const selected = !item.isCollege && selectedSchools.includes(item.numId);
              return (
                <article
                  key={item.key}
                  className="group flex w-[280px] sm:w-[320px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-[#DFE7EE] bg-white p-5 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#0A7BBF] hover:shadow-lg"
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-lg bg-[#EBF3F9] px-2.5 py-1 text-[11px] font-bold text-[#0A5C91]">
                        {item.board}
                      </span>
                      <span className="rounded-lg bg-[#F8EFF3] px-2.5 py-1 text-[11px] font-bold text-[#C8104F]">
                        {item.type}
                      </span>
                    </div>

                    {/* Title */}
                    <h3
                      onClick={() => router.push(item.href)}
                      className="mt-3.5 text-base sm:text-lg font-extrabold leading-snug text-[#0B2A47] line-clamp-2 cursor-pointer transition group-hover:text-[#0A7BBF]"
                    >
                      {item.name}
                    </h3>

                    {/* Location */}
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-[#707E8F]">
                      <Icon name="mapPin" className="h-3.5 w-3.5 shrink-0 text-[#0A7BBF]" />
                      <span className="truncate">{item.location}</span>
                    </p>

                    {/* Ratings & views */}
                    {(item.rating > 0 || item.views > 0) && (
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                        {item.rating > 0 ? (
                          <div className="flex items-center gap-1.5">
                            <Stars value={item.rating} />
                            <span className="font-extrabold text-[#0B2A47]">{item.rating.toFixed(1)}</span>
                            {item.reviews > 0 && <span className="text-[#8896A6]">({item.reviews})</span>}
                          </div>
                        ) : (
                          <span />
                        )}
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
                    )}

                    {/* Fee box */}
                    <div className="mt-3.5 rounded-xl bg-[#F6FAFD] border border-[#E3EDF5] p-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#7A8A99]">{item.feeLabel}</p>
                      <p className="text-xs sm:text-sm font-extrabold text-[#0B2A47] truncate">{item.fees}</p>
                    </div>
                  </div>

                  {/* Card Footer */}
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#EDF2F7] pt-3">
                    {!item.isCollege ? (
                      <label className="flex cursor-pointer items-center gap-1.5 text-[11px] font-semibold text-[#687789] hover:text-[#0B2A47]">
                        <input
                          type="checkbox"
                          checked={selected}
                          onChange={() => toggleCompare(item.numId)}
                          className="h-3.5 w-3.5 accent-[#0A7BBF] rounded"
                        />
                        Compare
                      </label>
                    ) : (
                      <button
                        type="button"
                        onClick={handleExploreAll}
                        className="text-[11px] font-bold text-[#687789] hover:text-[#0B2A47]"
                      >
                        Browse All →
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => router.push(item.href)}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0A7BBF] hover:text-[#084A74] transition"
                    >
                      {item.isCollege ? "View college →" : "View school →"}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Compare banner */}
        {!isHigherEd && selectedSchools.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C9D3DF] bg-white p-3.5 shadow-sm">
            <p className="text-xs sm:text-sm font-semibold text-[#0A5C91]">
              {selectedSchools.length} school{selectedSchools.length > 1 ? "s" : ""} selected for comparison
            </p>
            <button
              type="button"
              onClick={openCompare}
              className="rounded-xl bg-[#0A5C91] px-5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#084A74] transition"
            >
              Compare selected ({selectedSchools.length}) →
            </button>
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
