"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { fetchCollegeFacetsClient, type CollegeFacets } from "../lib/collegesApi";
import { slugify } from "../lib/seo";

const ENG_LINKS = [
  { label: "Top Engineering Colleges in Maharashtra", place: "Maharashtra" },
  { label: "Best B.Tech Colleges in Pune", place: "Pune" },
  { label: "Engineering Institutes in Bengaluru", place: "Bengaluru" },
  { label: "B.E. & B.Tech Colleges in Tamil Nadu", place: "Tamil Nadu" },
  { label: "Top Tech Colleges in Mumbai", place: "Mumbai" },
  { label: "Engineering Colleges in Uttar Pradesh", place: "Uttar Pradesh" },
];

const MGMT_LINKS = [
  { label: "Top MBA Colleges in Maharashtra", place: "Maharashtra" },
  { label: "Best Management Institutes in Mumbai", place: "Mumbai" },
  { label: "PGDM & MBA Colleges in Pune", place: "Pune" },
  { label: "Top B-Schools in Bengaluru", place: "Bengaluru" },
  { label: "Management Colleges in Delhi", place: "Delhi" },
  { label: "MBA & PGDM Institutes in Uttar Pradesh", place: "Uttar Pradesh" },
];

export default function CollegeFooterLinksPanel() {
  const [modalCat, setModalCat] = useState<"engineering" | "management" | null>(null);
  const [facets, setFacets] = useState<{ engineering?: CollegeFacets; management?: CollegeFacets }>({});
  const [showAllStates, setShowAllStates] = useState(false);
  const [showAllCities, setShowAllCities] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!modalCat) return;
    setShowAllStates(false);
    setShowAllCities(false);
    if (!facets[modalCat]) {
      fetchCollegeFacetsClient(modalCat)
        .then((res) => setFacets((prev) => ({ ...prev, [modalCat]: res })))
        .catch(() => {});
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setModalCat(null);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [modalCat, facets]);

  const activeFacets = modalCat ? facets[modalCat] : undefined;
  const allStates = (activeFacets?.states || []).filter((s) => s.count > 0 && s.name && s.name !== "Other");
  const allCities = (activeFacets?.cities || []).filter((c) => c.count > 0 && c.name && c.name !== "Other");
  const shownStates = showAllStates ? allStates : allStates.slice(0, 12);
  const shownCities = showAllCities ? allCities : allCities.slice(0, 12);
  const prefix = modalCat === "management" ? "/management-college-in-" : "/engineering-college-in-";

  return (
    <>
      <div className="mt-10 grid gap-8 border-t border-white/10 pt-8 sm:grid-cols-2">
        <div>
          <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]">
            Engineering Colleges
          </h3>
          <div className="mt-4 flex flex-col gap-2.5 text-sm text-[#CDD4DD]">
            {ENG_LINKS.map((item) => (
              <Link
                key={item.place}
                href={`/engineering-college-in-${slugify(item.place)}`}
                className="transition hover:text-white hover:underline"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setModalCat("engineering")}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#8FD3F5] transition hover:text-[#FF6B9A]"
          >
            <span>More states &amp; cities</span>
            <span aria-hidden>→</span>
          </button>
        </div>

        <div>
          <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]">
            Management Colleges
          </h3>
          <div className="mt-4 flex flex-col gap-2.5 text-sm text-[#CDD4DD]">
            {MGMT_LINKS.map((item) => (
              <Link
                key={item.place}
                href={`/management-college-in-${slugify(item.place)}`}
                className="transition hover:text-white hover:underline"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setModalCat("management")}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#8FD3F5] transition hover:text-[#FF6B9A]"
          >
            <span>More states &amp; cities</span>
            <span aria-hidden>→</span>
          </button>
        </div>
      </div>

      {mounted && modalCat && createPortal(
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-[#061829]/75 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setModalCat(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="vv-college-locations-title"
            className="flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/20 bg-[#0B2A47] text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FF6B9A]">
                  All Locations
                </p>
                <h4 id="vv-college-locations-title" className="mt-0.5 text-lg font-extrabold text-white sm:text-xl">
                  {modalCat === "engineering" ? "Engineering Colleges by State & City" : "Management Colleges by State & City"}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setModalCat(null)}
                aria-label="Close"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-sm font-bold text-white transition hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
              >
                ✕
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-5 py-5 sm:px-6">
              {!activeFacets ? (
                <p className="py-8 text-center text-sm text-[#A5B0BD]">Loading states and cities...</p>
              ) : (
                <>
                  <div>
                    <div className="mb-3 flex items-center justify-between">
                      <h5 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#8FD3F5]">
                        States ({allStates.length})
                      </h5>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                      {shownStates.map((st) => (
                        <Link
                          key={st.name}
                          href={`${prefix}${slugify(st.name)}`}
                          onClick={() => setModalCat(null)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-xs font-semibold text-[#E2E8F0] transition hover:border-[#FF6B9A] hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
                        >
                          <span className="truncate">
                            {modalCat === "engineering" ? `Engineering in ${st.name}` : `MBA / Management in ${st.name}`}
                          </span>
                          <span className="shrink-0 opacity-75">{st.count}</span>
                        </Link>
                      ))}
                    </div>
                    {allStates.length > 12 && (
                      <button
                        type="button"
                        onClick={() => setShowAllStates(!showAllStates)}
                        className="mt-3 text-xs font-extrabold text-[#FF6B9A] hover:underline"
                      >
                        {showAllStates ? "Show fewer states" : `More states (${allStates.length - 12} more) →`}
                      </button>
                    )}
                  </div>

                  <div className="border-t border-white/10 pt-5">
                    <div className="mb-3 flex items-center justify-between">
                      <h5 className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#8FD3F5]">
                        Cities ({allCities.length})
                      </h5>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                      {shownCities.map((ct) => (
                        <Link
                          key={ct.name}
                          href={`${prefix}${slugify(ct.name)}`}
                          onClick={() => setModalCat(null)}
                          className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.05] px-3.5 py-2.5 text-xs font-semibold text-[#E2E8F0] transition hover:border-[#FF6B9A] hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
                        >
                          <span className="truncate">
                            {modalCat === "engineering" ? `B.Tech in ${ct.name}` : `MBA in ${ct.name}`}
                          </span>
                          <span className="shrink-0 opacity-75">{ct.count}</span>
                        </Link>
                      ))}
                    </div>
                    {allCities.length > 12 && (
                      <button
                        type="button"
                        onClick={() => setShowAllCities(!showAllCities)}
                        className="mt-3 text-xs font-extrabold text-[#FF6B9A] hover:underline"
                      >
                        {showAllCities ? "Show fewer cities" : `More cities (${allCities.length - 12} more) →`}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
