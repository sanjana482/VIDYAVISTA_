"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { API_URL } from "../lib/api";
import {
  collegePath,
  formatCollegeFee,
  type CollegeFacets,
  type CollegeListItem,
  type HigherEdSection,
} from "../lib/collegesApi";
import { savePreference } from "../lib/preferences";

type Props = {
  initialSection: HigherEdSection;
  onSwitchCategory?: (cat: "all" | "boarding" | "day" | "engineering" | "management") => void;
};

export default function HigherEdListingPanel({ initialSection, onSwitchCategory }: Props) {
  const router = useRouter();
  const params = useSearchParams();

  const [section, setSection] = useState<HigherEdSection>(initialSection);
  const [q, setQ] = useState(params.get("q") || "");
  const [stateFilter, setStateFilter] = useState(params.get("state") || "");
  const [cityFilter, setCityFilter] = useState(params.get("city") || "");
  const [ownershipFilter, setOwnershipFilter] = useState(params.get("ownership") || "");
  const [instTypeFilter, setInstTypeFilter] = useState(params.get("institution_type") || "");
  const [courseFilter, setCourseFilter] = useState(params.get("course") || "");
  const [examFilter, setExamFilter] = useState(params.get("exam") || "");
  const [maxFee, setMaxFee] = useState(params.get("maxFee") || "");
  const [sortBy, setSortBy] = useState(params.get("sort") || "recommended");
  const [page, setPage] = useState(1);

  const [facets, setFacets] = useState<CollegeFacets | null>(null);
  const [items, setItems] = useState<CollegeListItem[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 15, pages: 1 });
  const [loading, setLoading] = useState(true);
  const [mobileFilters, setMobileFilters] = useState(false);

  // Sync URL query params if changed externally
  const urlKey = params.toString();
  useEffect(() => {
    const t = (params.get("type") || params.get("category") || "").toLowerCase();
    if (t.includes("management") || t === "mba") setSection("management");
    else if (t.includes("engineering") || t === "btech") setSection("engineering");
    else setSection(initialSection);

    setQ(params.get("q") || "");
    setStateFilter(params.get("state") || "");
    setCityFilter(params.get("city") || "");
    setOwnershipFilter(params.get("ownership") || "");
    setInstTypeFilter(params.get("institution_type") || "");
    setCourseFilter(params.get("course") || "");
    setExamFilter(params.get("exam") || "");
    setMaxFee(params.get("maxFee") || "");
    setSortBy(params.get("sort") || "recommended");
    setPage(1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey, initialSection]);

  useEffect(() => {
    const base = API_URL.replace(/\/$/, "");
    fetch(`${base}/colleges/facets/?section=${section}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) setFacets(d);
      })
      .catch(() => {});
  }, [section]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const base = API_URL.replace(/\/$/, "");
    const qs = new URLSearchParams();
    qs.set("section", section);
    qs.set("limit", "15");
    qs.set("page", String(page));
    qs.set("sort", sortBy);
    if (q.trim()) qs.set("q", q.trim());
    if (stateFilter) qs.set("state", stateFilter);
    if (cityFilter) qs.set("city", cityFilter);
    if (ownershipFilter) qs.set("ownership", ownershipFilter);
    if (instTypeFilter) qs.set("institution_type", instTypeFilter);
    if (courseFilter) qs.set("course", courseFilter);
    if (examFilter) qs.set("exam", examFilter);
    if (maxFee) qs.set("maxFee", maxFee);

    fetch(`${base}/colleges/?${qs.toString()}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive) return;
        setItems(Array.isArray(d?.data) ? d.data : []);
        if (d?.meta) setMeta(d.meta);
      })
      .catch(() => {
        if (alive) setItems([]);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });

    return () => {
      alive = false;
    };
  }, [section, page, sortBy, q, stateFilter, cityFilter, ownershipFilter, instTypeFilter, courseFilter, examFilter, maxFee]);

  const clearAll = () => {
    setQ("");
    setStateFilter("");
    setCityFilter("");
    setOwnershipFilter("");
    setInstTypeFilter("");
    setCourseFilter("");
    setExamFilter("");
    setMaxFee("");
    setSortBy("recommended");
    setPage(1);
    router.push(`/schools?type=${section === "engineering" ? "Engineering" : "Management"}`, { scroll: false });
  };

  const switchSection = (cat: "all" | "boarding" | "day" | "engineering" | "management") => {
    if (onSwitchCategory) {
      onSwitchCategory(cat);
      return;
    }
    if (cat === "engineering") {
      savePreference({ type: "Engineering Colleges" as never, location: stateFilter });
      router.push("/schools?type=Engineering");
    } else if (cat === "management") {
      savePreference({ type: "Management Colleges" as never, location: stateFilter });
      router.push("/schools?type=Management");
    } else if (cat === "boarding") {
      savePreference({ type: "Boarding Schools", location: "" });
      router.push("/schools?type=Boarding+School");
    } else if (cat === "day") {
      savePreference({ type: "Day Schools", location: "" });
      router.push("/schools?type=Day+School");
    } else {
      router.push("/schools");
    }
  };

  const headingLabel = section === "engineering" ? "Engineering Colleges" : "Management Colleges (MBA / PGDM)";
  const locationText = cityFilter || stateFilter || "India";

  const activeFiltersCount = useMemo(
    () =>
      [q, stateFilter, cityFilter, ownershipFilter, instTypeFilter, courseFilter, examFilter, maxFee].filter(Boolean)
        .length,
    [q, stateFilter, cityFilter, ownershipFilter, instTypeFilter, courseFilter, examFilter, maxFee]
  );

  return (
    <div className="min-h-screen bg-[#F6FAFD]">
      {/* VidyaVista Gradient Hero Banner */}
      <section className="relative overflow-hidden border-b border-[#E1E7EE] bg-gradient-to-br from-[#E6F4FC] via-white to-[#FDE8EF] py-10">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-xs font-semibold text-[#5C6A7B]">
            <Link href="/" className="hover:text-[#0795DC]">Home</Link>
            <span className="mx-2">›</span>
            <Link href="/schools" className="hover:text-[#0795DC]">Directory</Link>
            <span className="mx-2">›</span>
            <span className="text-[#0B2A47]">{headingLabel}</span>
          </nav>

          {/* Same-page Category Switcher */}
          <div className="mt-5 flex flex-wrap gap-2">
            {[
              { id: "all" as const, label: "All Schools" },
              { id: "boarding" as const, label: "Boarding Schools" },
              { id: "day" as const, label: "Day Schools" },
              { id: "engineering" as const, label: "Engineering Colleges" },
              { id: "management" as const, label: "Management Colleges" },
            ].map((tab) => {
              const isAct = tab.id === section;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => switchSection(tab.id)}
                  className={`rounded-full border px-4 py-2 text-xs font-extrabold transition ${
                    isAct
                      ? tab.id === "management"
                        ? "border-[#EC0E58] bg-[#EC0E58] text-white shadow-sm"
                        : "border-[#0B2A47] bg-[#0B2A47] text-white shadow-sm"
                      : "border-[#D6DDE5] bg-white text-[#4E5A68] hover:border-[#0795DC] hover:text-[#0B2A47]"
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="mt-6 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <span className="inline-flex rounded-full border border-[#D6DDE5] bg-white px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0A5C91] shadow-sm">
                {section === "engineering" ? "B.Tech / M.Tech / Integrated" : "MBA / PGDM / Executive"}
              </span>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B2A47] sm:text-4xl">
                Best {headingLabel} in{" "}
                <span className="bg-gradient-to-r from-[#0795DC] to-[#EC0E58] bg-clip-text text-transparent">
                  {locationText}
                </span>
              </h1>
              <p className="mt-2.5 text-sm leading-6 text-[#4E5A68] sm:text-base">
                Compare {meta.total.toLocaleString("en-IN")} verified {headingLabel.toLowerCase()} by annual tuition fee,
                highest &amp; average placement packages, entrance exams accepted, and student ratings.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <div className="rounded-2xl border border-[#E1E7EE] bg-white px-4 py-3 shadow-sm">
                <div className="text-[11px] font-bold uppercase text-[#5C6A7B]">Colleges Found</div>
                <div className="text-2xl font-extrabold text-[#0B2A47]">{meta.total.toLocaleString("en-IN")}</div>
              </div>
            </div>
          </div>

          {/* Search Bar */}
          <div className="mt-7 grid gap-3 rounded-2xl border border-[#E1E7EE] bg-white p-4 shadow-lg shadow-[#0B2A47]/5 md:grid-cols-[1.5fr_1fr_1fr_auto]">
            <input
              type="search"
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder={`Search ${headingLabel.toLowerCase()} by name, city, or course...`}
              className="h-11 rounded-xl border border-[#D6DDE5] px-4 text-sm text-[#0B2A47] outline-none focus:border-[#0795DC]"
            />
            <select
              value={stateFilter}
              onChange={(e) => {
                setStateFilter(e.target.value);
                setCityFilter("");
                setPage(1);
              }}
              className="h-11 rounded-xl border border-[#D6DDE5] bg-white px-3 text-sm font-semibold text-[#0B2A47] outline-none focus:border-[#0795DC]"
            >
              <option value="">All States</option>
              {(facets?.states || []).map((st) => (
                <option key={st.name} value={st.name}>
                  {st.name} ({st.count})
                </option>
              ))}
            </select>
            <select
              value={examFilter}
              onChange={(e) => {
                setExamFilter(e.target.value);
                setPage(1);
              }}
              className="h-11 rounded-xl border border-[#D6DDE5] bg-white px-3 text-sm font-semibold text-[#0B2A47] outline-none focus:border-[#0795DC]"
            >
              <option value="">All Entrance Exams</option>
              {(facets?.exams || []).map((ex) => (
                <option key={ex.name} value={ex.name}>
                  {ex.name} ({ex.count})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setMobileFilters(!mobileFilters)}
              className="h-11 rounded-xl border border-[#D6DDE5] bg-[#EEF8FE] px-4 text-xs font-extrabold text-[#0A5C91] lg:hidden"
            >
              Filters {activeFiltersCount > 0 ? `(${activeFiltersCount})` : ""}
            </button>
          </div>
        </div>
      </section>

      {/* Main Content: Sidebar + Results */}
      <section className="mx-auto grid max-w-7xl gap-7 px-5 py-10 lg:grid-cols-[280px_1fr] lg:px-8">
        {/* Sidebar Filters */}
        <aside className={`${mobileFilters ? "block" : "hidden"} lg:block`}>
          <div className="sticky top-24 space-y-5 rounded-2xl border border-[#E1E7EE] bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-[#0B2A47]">
                Filter Colleges
              </h2>
              {activeFiltersCount > 0 && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="text-xs font-bold text-[#EC0E58] hover:underline"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* City */}
            <div>
              <label className="mb-1.5 block text-xs font-extrabold uppercase text-[#5C6A7B]">City</label>
              <select
                value={cityFilter}
                onChange={(e) => {
                  setCityFilter(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-xl border border-[#D6DDE5] bg-white px-3 text-xs font-semibold text-[#0B2A47]"
              >
                <option value="">All Cities</option>
                {(facets?.cities || []).map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name} ({c.count})
                  </option>
                ))}
              </select>
            </div>

            {/* Ownership */}
            <div>
              <label className="mb-1.5 block text-xs font-extrabold uppercase text-[#5C6A7B]">Ownership</label>
              <div className="flex flex-wrap gap-1.5">
                {(facets?.ownerships || [{ name: "Government", count: 0 }, { name: "Private", count: 0 }]).slice(0, 6).map((ow) => {
                  const active = ownershipFilter === ow.name;
                  return (
                    <button
                      key={ow.name}
                      type="button"
                      onClick={() => {
                        setOwnershipFilter(active ? "" : ow.name);
                        setPage(1);
                      }}
                      className={`rounded-full border px-3 py-1.5 text-[11px] font-bold transition ${
                        active
                          ? "border-[#0795DC] bg-[#0795DC] text-white"
                          : "border-[#E1E7EE] bg-[#F8FAFC] text-[#0B2A47] hover:border-[#0795DC]"
                      }`}
                    >
                      {ow.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Institute Type */}
            {facets && facets.institutionTypes.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-extrabold uppercase text-[#5C6A7B]">Institute Type</label>
                <select
                  value={instTypeFilter}
                  onChange={(e) => {
                    setInstTypeFilter(e.target.value);
                    setPage(1);
                  }}
                  className="h-10 w-full rounded-xl border border-[#D6DDE5] bg-white px-3 text-xs font-semibold text-[#0B2A47]"
                >
                  <option value="">All Institute Types</option>
                  {facets.institutionTypes.map((it) => (
                    <option key={it.name} value={it.name}>
                      {it.name} ({it.count})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Course / Specialization */}
            <div>
              <label className="mb-1.5 block text-xs font-extrabold uppercase text-[#5C6A7B]">
                Course / Branch Keyword
              </label>
              <input
                type="text"
                value={courseFilter}
                onChange={(e) => {
                  setCourseFilter(e.target.value);
                  setPage(1);
                }}
                placeholder={section === "engineering" ? "e.g. CSE, B.Tech, Civil" : "e.g. MBA, PGDM, Finance"}
                className="h-10 w-full rounded-xl border border-[#D6DDE5] px-3 text-xs text-[#0B2A47]"
              />
            </div>

            {/* Max Fee */}
            <div>
              <label className="mb-1.5 block text-xs font-extrabold uppercase text-[#5C6A7B]">Annual Budget</label>
              <select
                value={maxFee}
                onChange={(e) => {
                  setMaxFee(e.target.value);
                  setPage(1);
                }}
                className="h-10 w-full rounded-xl border border-[#D6DDE5] bg-white px-3 text-xs font-semibold text-[#0B2A47]"
              >
                <option value="">Any Fee Range</option>
                <option value="100000">Below ₹1 Lakh</option>
                <option value="200000">Below ₹2 Lakh</option>
                <option value="500000">Below ₹5 Lakh</option>
                <option value="1000000">Below ₹10 Lakh</option>
              </select>
            </div>
          </div>
        </aside>

        {/* Results Column */}
        <div>
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E1E7EE] bg-white px-5 py-3.5 shadow-sm">
            <div className="text-sm font-bold text-[#0B2A47]">
              Showing <span className="text-[#0795DC]">{items.length}</span> of{" "}
              <span className="text-[#EC0E58]">{meta.total.toLocaleString("en-IN")}</span> {headingLabel}
            </div>
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-full border border-[#D6DDE5] bg-white px-4 text-xs font-bold text-[#0B2A47]"
            >
              <option value="recommended">Sort: Recommended</option>
              <option value="rating">Sort: Highest Rated</option>
              <option value="package">Sort: Best Placements</option>
              <option value="fee-low">Sort: Lowest Fee</option>
              <option value="fee-high">Sort: Highest Fee</option>
              <option value="name">Sort: Name (A–Z)</option>
            </select>
          </div>

          {loading ? (
            <div className="space-y-4">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-44 animate-pulse rounded-2xl border border-[#E1E7EE] bg-white" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-[#E1E7EE] bg-white p-10 text-center shadow-sm">
              <h2 className="text-lg font-extrabold text-[#0B2A47]">
                No {headingLabel.toLowerCase()} matched your filters
              </h2>
              <p className="mt-2 text-sm text-[#4E5A68]">
                Try clearing some filters or upload colleges JSON in Django Admin.
              </p>
              <button
                type="button"
                onClick={clearAll}
                className="mt-4 rounded-full bg-[#EC0E58] px-5 py-2.5 text-xs font-extrabold text-white"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((col) => {
                const href = collegePath(col);
                return (
                  <article
                    key={col.id}
                    className="group overflow-hidden rounded-2xl border border-[#E1E7EE] bg-white p-5 shadow-sm transition hover:border-[#0795DC]/60 hover:shadow-md"
                  >
                    <div className="flex flex-col gap-5 sm:flex-row">
                      <Link
                        href={href}
                        className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#0B2A47] via-[#0A5C91] to-[#0795DC] sm:h-40 sm:w-56"
                      >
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
                        {col.effective_rating ? (
                          <span className="absolute right-2.5 top-2.5 rounded-full bg-white/95 px-2.5 py-0.5 text-xs font-extrabold text-[#0B2A47] shadow">
                            ★ {Number(col.effective_rating).toFixed(1)}
                          </span>
                        ) : null}
                      </Link>

                      <div className="flex flex-1 flex-col">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {col.ownership && (
                                <span className="rounded-full bg-[#EEF8FE] px-2.5 py-0.5 text-[10px] font-extrabold text-[#0A5C91]">
                                  {col.ownership}
                                </span>
                              )}
                              {col.institution_type && (
                                <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[10px] font-bold text-[#4E5A68]">
                                  {col.institution_type}
                                </span>
                              )}
                              {col.ranking_badge && (
                                <span className="rounded-full bg-[#FFF2F6] px-2.5 py-0.5 text-[10px] font-extrabold text-[#EC0E58]">
                                  {col.ranking_badge}
                                </span>
                              )}
                            </div>
                            <Link href={href}>
                              <h2 className="mt-1.5 text-lg font-extrabold text-[#0B2A47] group-hover:text-[#0795DC]">
                                {col.name}
                              </h2>
                            </Link>
                            <p className="text-xs font-medium text-[#5C6A7B]">
                              {[col.locality, col.city, col.state].filter(Boolean).join(", ")}
                              {col.established_year ? ` · Est. ${col.established_year}` : ""}
                            </p>
                          </div>
                        </div>

                        {col.short_description && (
                          <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#4E5A68]">
                            {col.short_description}
                          </p>
                        )}

                        <div className="mt-auto grid grid-cols-2 gap-3 pt-4 sm:grid-cols-4">
                          <div className="rounded-xl bg-[#F8FAFC] px-3 py-2">
                            <div className="text-[10px] font-bold uppercase text-[#7B8794]">Annual Fee</div>
                            <div className="text-xs font-extrabold text-[#0B2A47]">
                              {formatCollegeFee(col.min_fee_inr, col.max_fee_inr)}
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#F8FAFC] px-3 py-2">
                            <div className="text-[10px] font-bold uppercase text-[#7B8794]">Avg CTC</div>
                            <div className="text-xs font-extrabold text-[#0795DC]">
                              {col.average_package_lpa ? `₹${col.average_package_lpa} LPA` : "—"}
                            </div>
                          </div>
                          <div className="rounded-xl bg-[#F8FAFC] px-3 py-2">
                            <div className="text-[10px] font-bold uppercase text-[#7B8794]">Highest CTC</div>
                            <div className="text-xs font-extrabold text-[#EC0E58]">
                              {col.highest_package_lpa ? `₹${col.highest_package_lpa} LPA` : "—"}
                            </div>
                          </div>
                          <div className="flex items-center justify-end">
                            <Link
                              href={href}
                              className="inline-flex w-full items-center justify-center rounded-xl bg-[#0B2A47] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#EC0E58]"
                            >
                              View Details →
                            </Link>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {meta.pages > 1 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => {
                  setPage((p) => Math.max(1, p - 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="rounded-full border border-[#D6DDE5] bg-white px-4 py-2 text-xs font-bold text-[#0B2A47] disabled:opacity-40"
              >
                ← Previous
              </button>
              <span className="px-3 text-xs font-bold text-[#4E5A68]">
                Page {meta.page} of {meta.pages}
              </span>
              <button
                type="button"
                disabled={page >= meta.pages}
                onClick={() => {
                  setPage((p) => Math.min(meta.pages, p + 1));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="rounded-full border border-[#D6DDE5] bg-white px-4 py-2 text-xs font-bold text-[#0B2A47] disabled:opacity-40"
              >
                Next →
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
