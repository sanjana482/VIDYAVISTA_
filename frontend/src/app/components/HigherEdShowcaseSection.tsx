"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { API_URL } from "../lib/api";
import {
  collegePath,
  formatCollegeFee,
  type CollegeFacets,
  type CollegeListItem,
  type HigherEdSection,
} from "../lib/collegesApi";

const POPULAR_EXAMS: Record<HigherEdSection, string[]> = {
  engineering: ["JEE Main", "JEE Advanced", "AP EAMCET", "GATE", "BITSAT"],
  management: ["CAT", "MAT", "XAT", "CMAT", "AP ICET"],
};

const POPULAR_BRANCHES: Record<HigherEdSection, string[]> = {
  engineering: ["Computer Science", "AI & Data Science", "Electronics & Communication", "Mechanical Engineering"],
  management: ["Finance", "Marketing", "Human Resources", "Business Analytics"],
};

export default function HigherEdShowcaseSection() {
  const [activeTab, setActiveTab] = useState<HigherEdSection>("engineering");
  const [facets, setFacets] = useState<CollegeFacets | null>(null);
  const [items, setItems] = useState<CollegeListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const base = API_URL.replace(/\/$/, "");
    fetch(`${base}/colleges/facets/`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setFacets(d);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const base = API_URL.replace(/\/$/, "");
    fetch(`${base}/colleges/?section=${activeTab}&limit=6&sort=recommended`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!active) return;
        setItems(Array.isArray(d?.data) ? d.data : []);
      })
      .catch(() => {
        if (active) setItems([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [activeTab]);

  const engCount = facets?.counts?.engineering || 0;
  const mgmtCount = facets?.counts?.management || 0;

  return (
    <section className="relative overflow-hidden border-y border-[#E1E7EE] bg-gradient-to-b from-[#F7FBFE] via-white to-[#FFF7FA] py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        {/* Section Heading */}
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#0795DC]/20 bg-[#EEF8FE] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0795DC]">
              <span className="h-2 w-2 rounded-full bg-[#EC0E58]" />
              Higher Education Directory
            </span>
            <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B2A47] sm:text-4xl">
              Explore Top{" "}
              <span className="bg-gradient-to-r from-[#0795DC] to-[#EC0E58] bg-clip-text text-transparent">
                Engineering &amp; Management
              </span>{" "}
              Colleges
            </h2>
            <p className="mt-2.5 text-sm leading-6 text-[#4E5A68] sm:text-base">
              Compare verified B.Tech, M.Tech, MBA &amp; PGDM colleges across India by annual fees,
              entrance cutoffs, NIRF rankings, and placement CTC reports.
            </p>
          </div>
          <Link
            href="/schools?type=Engineering"
            className="inline-flex items-center gap-2 self-start rounded-full border border-[#0B2A47]/15 bg-white px-5 py-2.5 text-xs font-extrabold text-[#0B2A47] shadow-sm transition hover:border-[#0795DC] hover:text-[#0795DC] md:self-auto"
          >
            Browse All Colleges →
          </Link>
        </div>

        {/* ProEduServ-inspired 2-Row Directory Spotlight Cards in VidyaVista Colors */}
        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {/* Card 1: Engineering Colleges */}
          <div className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#DCE8F4] bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#0795DC]/60 hover:shadow-xl sm:p-7">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#0B2A47] via-[#0795DC] to-[#38BDF8]" />
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF8FE] text-lg font-black text-[#0795DC]">
                    01
                  </span>
                  <div>
                    <span className="rounded-full bg-[#EEF8FE] px-2.5 py-0.5 text-[11px] font-extrabold text-[#0A5C91]">
                      B.Tech / B.E. / M.Tech
                    </span>
                    <h3 className="mt-1 text-xl font-extrabold text-[#0B2A47]">
                      Engineering Colleges
                    </h3>
                  </div>
                </div>
                {engCount > 0 && (
                  <span className="rounded-full border border-[#0795DC]/20 bg-[#F7FBFE] px-3 py-1 text-xs font-extrabold text-[#0795DC]">
                    {engCount.toLocaleString("en-IN")}+ Campuses
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm leading-6 text-[#4E5A68]">
                Top IITs, NITs, IIITs &amp; autonomous engineering institutes with verified JEE Main,
                AP EAMCET &amp; GATE cutoffs, branch-wise intake, and highest CTC benchmarks.
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {POPULAR_BRANCHES.engineering.map((br) => (
                  <Link
                    key={br}
                    href={`/schools?type=Engineering&course=${encodeURIComponent(br)}`}
                    className="rounded-full border border-[#E1E7EE] bg-[#F8FAFC] px-3 py-1 text-[11px] font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:bg-[#EEF8FE] hover:text-[#0795DC]"
                  >
                    {br}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F6] pt-4">
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_EXAMS.engineering.slice(0, 3).map((ex) => (
                  <Link
                    key={ex}
                    href={`/schools?type=Engineering&exam=${encodeURIComponent(ex)}`}
                    className="rounded-md bg-[#EEF8FE] px-2 py-1 text-[11px] font-bold text-[#0A5C91] hover:bg-[#0795DC] hover:text-white"
                  >
                    {ex}
                  </Link>
                ))}
              </div>
              <Link
                href="/schools?type=Engineering"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0B2A47] to-[#0795DC] px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:shadow-lg"
              >
                Explore Engineering →
              </Link>
            </div>
          </div>

          {/* Card 2: Management Colleges */}
          <div className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#F5D6E1] bg-white p-6 shadow-sm transition duration-300 hover:-translate-y-0.5 hover:border-[#EC0E58]/60 hover:shadow-xl sm:p-7">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-[#EC0E58] via-[#FF6B9A] to-[#0795DC]" />
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FFF2F6] text-lg font-black text-[#EC0E58]">
                    02
                  </span>
                  <div>
                    <span className="rounded-full bg-[#FFF2F6] px-2.5 py-0.5 text-[11px] font-extrabold text-[#EC0E58]">
                      MBA / PGDM / Executive
                    </span>
                    <h3 className="mt-1 text-xl font-extrabold text-[#0B2A47]">
                      Management Colleges
                    </h3>
                  </div>
                </div>
                {mgmtCount > 0 && (
                  <span className="rounded-full border border-[#EC0E58]/20 bg-[#FFF7FA] px-3 py-1 text-xs font-extrabold text-[#EC0E58]">
                    {mgmtCount.toLocaleString("en-IN")}+ B-Schools
                  </span>
                )}
              </div>

              <p className="mt-4 text-sm leading-6 text-[#4E5A68]">
                Premier IIMs &amp; accredited business schools offering MBA/PGDM programs with CAT,
                MAT, XAT &amp; ICET cutoffs, median salary reports, and global corporate recruiters.
              </p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {POPULAR_BRANCHES.management.map((sp) => (
                  <Link
                    key={sp}
                    href={`/schools?type=Management&course=${encodeURIComponent(sp)}`}
                    className="rounded-full border border-[#E1E7EE] bg-[#F8FAFC] px-3 py-1 text-[11px] font-bold text-[#0B2A47] transition hover:border-[#EC0E58] hover:bg-[#FFF2F6] hover:text-[#EC0E58]"
                  >
                    {sp}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#EEF2F6] pt-4">
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_EXAMS.management.slice(0, 3).map((ex) => (
                  <Link
                    key={ex}
                    href={`/schools?type=Management&exam=${encodeURIComponent(ex)}`}
                    className="rounded-md bg-[#FFF2F6] px-2 py-1 text-[11px] font-bold text-[#EC0E58] hover:bg-[#EC0E58] hover:text-white"
                  >
                    {ex}
                  </Link>
                ))}
              </div>
              <Link
                href="/schools?type=Management"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#EC0E58] to-[#FF6B9A] px-5 py-2.5 text-xs font-extrabold text-white shadow-md transition hover:shadow-lg"
              >
                Explore Management →
              </Link>
            </div>
          </div>
        </div>

        {/* Live Featured Colleges Tabs */}
        <div className="mt-12">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <h3 className="text-xl font-extrabold text-[#0B2A47]">
              Featured {activeTab === "engineering" ? "Engineering" : "Management"} Colleges
            </h3>
            <div className="inline-flex rounded-full border border-[#E1E7EE] bg-white p-1 shadow-sm">
              <button
                type="button"
                onClick={() => setActiveTab("engineering")}
                className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  activeTab === "engineering"
                    ? "bg-[#0B2A47] text-white"
                    : "text-[#4E5A68] hover:text-[#0B2A47]"
                }`}
              >
                Engineering Colleges
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("management")}
                className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                  activeTab === "management"
                    ? "bg-[#EC0E58] text-white"
                    : "text-[#4E5A68] hover:text-[#0B2A47]"
                }`}
              >
                Management (MBA / PGDM)
              </button>
            </div>
          </div>

          {loading ? (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div key={n} className="h-72 animate-pulse rounded-2xl border border-[#E1E7EE] bg-white/80" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-[#E1E7EE] bg-white p-8 text-center">
              <p className="text-sm font-semibold text-[#4E5A68]">
                Upload your Engineering &amp; Management JSON in Django Admin to showcase live colleges here.
              </p>
              <Link
                href={`/schools?type=${activeTab === "engineering" ? "Engineering" : "Management"}`}
                className="mt-3 inline-flex rounded-full bg-[#0795DC] px-5 py-2 text-xs font-extrabold text-white"
              >
                Open Listing Page →
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {items.map((col) => (
                <Link
                  key={col.id}
                  href={collegePath(col)}
                  className="group flex flex-col overflow-hidden rounded-2xl border border-[#E1E7EE] bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#0795DC]/60 hover:shadow-lg"
                >
                  <div className="relative h-40 w-full overflow-hidden bg-gradient-to-br from-[#0B2A47] via-[#0A5C91] to-[#0795DC]">
                    {col.cover_image_url ? (
                      <img
                        src={col.cover_image_url}
                        alt={col.name}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        loading="lazy"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = "none";
                        }}
                      />
                    ) : null}
                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                      {col.ownership && (
                        <span className="rounded-full bg-[#0B2A47]/85 px-2.5 py-1 text-[10px] font-extrabold text-white backdrop-blur-sm">
                          {col.ownership}
                        </span>
                      )}
                      {col.ranking_badge && (
                        <span className="rounded-full bg-[#EC0E58] px-2.5 py-1 text-[10px] font-extrabold text-white">
                          {col.ranking_badge}
                        </span>
                      )}
                    </div>
                    {col.effective_rating ? (
                      <span className="absolute bottom-3 right-3 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#0B2A47] shadow">
                        ★ {Number(col.effective_rating).toFixed(1)}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <h4 className="line-clamp-2 text-base font-extrabold text-[#0B2A47] group-hover:text-[#0795DC]">
                      {col.name}
                    </h4>
                    <p className="mt-1 text-xs font-medium text-[#4E5A68]">
                      {[col.city, col.state].filter(Boolean).join(", ")}
                    </p>
                    <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-[#F6FAFD] p-3 text-xs">
                      <div>
                        <div className="text-[10px] font-bold uppercase text-[#7B8794]">Annual Fee</div>
                        <div className="font-extrabold text-[#0B2A47]">
                          {formatCollegeFee(col.min_fee_inr, col.max_fee_inr)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] font-bold uppercase text-[#7B8794]">Avg / High CTC</div>
                        <div className="font-extrabold text-[#EC0E58]">
                          {col.average_package_lpa
                            ? `₹${col.average_package_lpa} LPA`
                            : col.highest_package_lpa
                              ? `₹${col.highest_package_lpa} LPA`
                              : `${col.courses_count || 0} Courses`}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}

          {/* Quick State & City Discovery */}
          {facets && facets.states.length > 0 && (
            <div className="mt-8 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E1E7EE] bg-white p-4">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0B2A47]">
                Top States:
              </span>
              {facets.states.slice(0, 8).map((st) => (
                <Link
                  key={st.name}
                  href={`/schools?type=${activeTab === "engineering" ? "Engineering" : "Management"}&state=${encodeURIComponent(st.name)}`}
                  className="rounded-full border border-[#E1E7EE] bg-[#F8FAFC] px-3 py-1 text-xs font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:bg-[#EEF8FE] hover:text-[#0795DC]"
                >
                  {st.name} ({st.count})
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
