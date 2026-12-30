"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { stateFor } from "../../data/schools";
import { countBy, needsPlace } from "../../lib/finder";
import { scopeBase, scopeHeading, scopeSchools, type Place, type Scope, type Section, type TypeKey } from "../../lib/browse";
import { fetchCollegeFacetsClient, type CollegeFacets } from "../../lib/collegesApi";
import { TYPE_PATH, typePath } from "../../lib/links";
import { pretty } from "../../lib/places";
import { slugify } from "../../lib/seo";
import RowGrid from "../browse/RowGrid";
import ScopeSections from "../browse/ScopeSections";
import { useFinder } from "./FinderProvider";
import { badgeStyle, buttonStyle, headingStyle, sectionBgStyle, subtextStyle, type HomepageConfig } from "../../lib/homepageConfig";

const COLLEGE_FEE_BANDS = [
  { key: "u100", label: "Below ₹1 Lakh", minFee: "", maxFee: "100000" },
  { key: "100-300", label: "₹1 Lakh to ₹3 Lakh", minFee: "100000", maxFee: "300000" },
  { key: "300-500", label: "₹3 Lakh to ₹5 Lakh", minFee: "300000", maxFee: "500000" },
  { key: "500-1000", label: "₹5 Lakh to ₹10 Lakh", minFee: "500000", maxFee: "1000000" },
  { key: "1000+", label: "Above ₹10 Lakh", minFee: "1000000", maxFee: "" },
];

/**
 * Filter hub with Jump to [Gender] [Fees] [Board] [Area].
 * Follows active type & location:
 *  - Boarding: Boarding schools in India / <state> / <city> -> by gender, fees, board, state, city
 *  - Day / Play: <Day schools in City> -> by gender, fees, board, area
 */
export default function BrowseSections({ config }: { config?: HomepageConfig["cityPicker"] } = {}) {
  const { schools, f, set } = useFinder();
  const [browseTab, setBrowseTab] = useState<"schools" | "engineering" | "management">("schools");
  const [collegeFacets, setCollegeFacets] = useState<{ engineering?: CollegeFacets; management?: CollegeFacets }>({});

  useEffect(() => {
    if (browseTab === "schools") return;
    if (collegeFacets[browseTab]) return;
    fetchCollegeFacetsClient(browseTab)
      .then((res) => setCollegeFacets((prev) => ({ ...prev, [browseTab]: res })))
      .catch(() => {});
  }, [browseTab, collegeFacets]);

  const boardingCount = useMemo(() => schools.filter((s) => s.type === "Boarding School").length, [schools]);
  const dayCities = useMemo(() => countBy(schools.filter((s) => s.type === "Day School"), (s) => s.city).slice(0, 14), [schools]);

  const place: Place = f.city ? { kind: "city", name: f.city } : f.state ? { kind: "state", name: f.state } : null;
  const type = (f.type || "Day School") as TypeKey;
  const scope: Scope | null = type && (!needsPlace(type) || place) ? { type, place } : null;

  const maxCities = config?.maxCities || 18;
  const pinnedCities = config?.selectedCities || [];
  const dayPlaceChoices = useMemo(() => {
    if (!needsPlace(type)) return [];
    const all = countBy(schools.filter((s) => s.type === type), (s) => s.city);
    if (pinnedCities.length > 0) {
      const lower = pinnedCities.map((c) => c.toLowerCase());
      const filtered = all.filter((c) => lower.includes(c.value.toLowerCase()));
      return (filtered.length > 0 ? filtered : all).slice(0, maxCities);
    }
    return all.slice(0, maxCities);
  }, [schools, type, maxCities, pinnedCities]);

  const total = scope ? scopeSchools(schools, scope).length : 0;

  const activeCollegeFacets = browseTab !== "schools" ? collegeFacets[browseTab] : undefined;
  const collegeTotal =
    browseTab === "engineering"
      ? activeCollegeFacets?.counts?.engineering || 0
      : browseTab === "management"
      ? activeCollegeFacets?.counts?.management || 0
      : 0;

  const collegeSections = useMemo(() => {
    if (browseTab === "schools" || !activeCollegeFacets) return [] as Array<{ id: string; title: string; intro: string; rows: Section["rows"] }>;
    const typeParam = browseTab === "engineering" ? "Engineering" : "Management";
    const prefix = browseTab === "engineering" ? "engineering-college-in" : "management-college-in";
    const head = browseTab === "engineering" ? "Engineering Colleges in India" : "Management Colleges in India";
    const list: Array<{ id: string; title: string; intro: string; rows: Section["rows"] }> = [];

    const exams = (activeCollegeFacets.exams || [])
      .filter((e) => e.count > 0 && e.name)
      .map((e) => ({
        key: e.name,
        label: e.name,
        count: e.count,
        href: `/schools?type=${typeParam}&exam=${encodeURIComponent(e.name)}`,
      }));
    if (exams.length) {
      list.push({ id: "exam", title: `${head} by entrance exam`, intro: "Filter colleges by accepted entrance exams.", rows: exams });
    }

    const fees = COLLEGE_FEE_BANDS.map((b) => {
      const qs = new URLSearchParams({ type: typeParam });
      if (b.minFee) qs.set("minFee", b.minFee);
      if (b.maxFee) qs.set("maxFee", b.maxFee);
      return { key: b.key, label: b.label, count: collegeTotal, href: `/schools?${qs.toString()}` };
    });
    list.push({ id: "fees", title: `${head} by annual fees`, intro: "Annual tuition bands. Fees are indicative.", rows: fees });

    const states = (activeCollegeFacets.states || [])
      .filter((s) => s.count > 0 && s.name && s.name !== "Other")
      .map((s) => ({
        key: s.name,
        label: s.name,
        count: s.count,
        href: `/${prefix}-${slugify(s.name)}`,
      }));
    if (states.length) {
      list.push({ id: "region", title: `${head} by state`, intro: "Pick a state to explore colleges.", rows: states });
    }

    const cities = (activeCollegeFacets.cities || [])
      .filter((c) => c.count > 0 && c.name && c.name !== "Other")
      .map((c) => ({
        key: c.name,
        label: pretty(c.name),
        count: c.count,
        href: `/${prefix}-${slugify(c.name)}`,
      }));
    if (cities.length) {
      list.push({ id: "city", title: `${head} by city`, intro: "Colleges grouped by city.", rows: cities });
    }

    return list;
  }, [browseTab, activeCollegeFacets, collegeTotal]);

  if (config?.visible === false) return null;

  return (
    <section id="browse" className="scroll-mt-20 bg-white py-12 sm:py-16 border-b border-[#E8EEF5]" style={sectionBgStyle(config?.style)}>
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        {/* Category Switcher Tabs: Schools + Engineering + Management */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {(
            [
              { id: "schools", label: "Schools (Boarding & Day)" },
              { id: "engineering", label: "Engineering Colleges" },
              { id: "management", label: "Management Colleges" },
            ] as const
          ).map((tab) => {
            const active = browseTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setBrowseTab(tab.id)}
                className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  active
                    ? "bg-[#0A5C91] text-white shadow-sm"
                    : "border border-[#D6DDE5] bg-white text-[#41566B] hover:border-[#0795DC] hover:text-[#0A5C91]"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {browseTab !== "schools" ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF4FB] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0A5C91]" style={badgeStyle(config?.style)}>
                  {browseTab === "engineering" ? "Engineering Admissions" : "Management Admissions"}
                </span>
                <p className="mt-2 text-sm font-bold text-[#0A7BBF]">
                  {collegeTotal.toLocaleString("en-IN")} {collegeTotal === 1 ? "college" : "colleges"}
                </p>
                <h2 className="vv-display text-3xl font-extrabold leading-tight text-[#0B2A47] sm:text-4xl" style={headingStyle(config?.style)}>
                  {browseTab === "engineering" ? "Engineering Colleges in India" : "Management Colleges in India"}
                </h2>
              </div>
              <Link
                href={`/schools?type=${browseTab === "engineering" ? "Engineering" : "Management"}`}
                className="vv-btn inline-flex h-11 items-center gap-2 rounded-xl bg-[#0A5C91] px-5 text-sm font-extrabold text-white shadow-sm hover:bg-[#084A74] transition"
                style={buttonStyle(config?.style)}
              >
                {config?.buttonText || "Open the full list"} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            {collegeSections.length === 0 ? (
              <p className="mt-6 rounded-2xl bg-[#F3F8FC] p-6 text-sm text-[#41566B]">Loading college categories...</p>
            ) : (
              <div className="mt-6">
                <nav aria-label="Jump to a category" className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#5F7389]">Jump to</span>
                  {collegeSections.map((s) => (
                    <a key={s.id} href={`#col-sec-${s.id}`} className="rounded-full border border-[#D6DDE5] bg-white px-3 py-1.5 text-xs font-bold text-[#41566B] transition hover:border-[#0795DC] hover:text-[#0A5C91]">
                      {s.id === "region" ? "State" : s.id === "fees" ? "Fees" : s.id === "exam" ? "Entrance Exam" : "City"}
                    </a>
                  ))}
                </nav>
                {collegeSections.map((s, i) => (
                  <section key={s.id} id={`col-sec-${s.id}`} className={`scroll-mt-24 ${i === 0 ? "mt-8" : "mt-12 border-t border-[#E3EAF2] pt-10"}`}>
                    <div>
                      <h2 className="vv-display text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{s.title}</h2>
                      <p className="mt-1 text-sm text-[#5F7389]">{s.intro}</p>
                    </div>
                    <div className="mt-4">
                      <RowGrid rows={s.rows} limit={s.id === "city" || s.id === "region" ? 12 : 99} />
                    </div>
                  </section>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
        {/* Scope selected: show the stacked Jump to categories */}
        {scope ? (
          <>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF4FB] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0A5C91]" style={badgeStyle(config?.style)}>
                  {config?.badge || "Which school fits your child?"}
                </span>
                <p className="mt-2 text-sm font-bold text-[#0A7BBF]">
                  {total.toLocaleString("en-IN")} {total === 1 ? "school" : "schools"}
                </p>
                <h2 className="vv-display text-3xl font-extrabold leading-tight text-[#0B2A47] sm:text-4xl" style={headingStyle(config?.style)}>
                  {scopeHeading(scope)}
                </h2>
              </div>
              <Link
                href={scope.place ? typePath(scope.type, scope.place.name) : scopeBase(scope)}
                className="vv-btn inline-flex h-11 items-center gap-2 rounded-xl bg-[#0A5C91] px-5 text-sm font-extrabold text-white shadow-sm hover:bg-[#084A74] transition"
                style={buttonStyle(config?.style)}
              >
                {config?.buttonText || "Open the full list"} <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <ScopeSections schools={schools} scope={scope} showTotal={false} className="mt-6" />
          </>
        ) : (
          /* Day / play school, no city chosen yet */
          <>
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#EAF4FB] px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#0A5C91]" style={badgeStyle(config?.style)}>
                {config?.badge || "Which school fits your child?"}
              </span>
              <h2 className="vv-display mt-3 text-3xl font-extrabold leading-tight text-[#0B2A47] sm:text-4xl" style={headingStyle(config?.style)}>
                {config?.heading || "Which city are you looking in?"}
              </h2>
              <p className="mt-2 text-[#4A5C70]" style={subtextStyle(config?.style)}>
                {config?.description || `${type}s are shown city by city, so you only see schools your child can actually reach.`}
              </p>
            </div>
            <ul className="mt-6 flex flex-wrap gap-2.5">
              {dayPlaceChoices.map((c) => (
                <li key={c.value}>
                  <button
                    type="button"
                    onClick={() => set("city", c.value)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#D6DDE5] bg-white px-4 py-2.5 text-sm font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:bg-[#F3F8FC]"
                  >
                    <MapPin className="h-4 w-4 text-[#EC0E58]" aria-hidden />
                    {pretty(c.value)}
                    <span className="text-xs font-semibold text-[#8896A6]">{c.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
          </>
        )}
      </div>
    </section>
  );
}
