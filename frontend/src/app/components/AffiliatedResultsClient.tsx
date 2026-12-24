"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BOARD_EXPLORER_ITEMS,
  formatBoardingFee,
  schoolProfileHref,
  type BoardExplorerMeta,
  type BoardingSchoolLite,
  type ExplorerScope,
} from "../lib/boardingExplorer";

type SortKey = "rating" | "fee_asc" | "fee_desc" | "name";

type Props = {
  board: BoardExplorerMeta;
  scope: ExplorerScope;
  locationName: string;
  schools: BoardingSchoolLite[];
};

const PAGE_SIZE = 12;

function getSchoolFeeValue(s: BoardingSchoolLite): number {
  const min = Number(s.feeMin || 0);
  if (min > 0) return min;
  const single = Number(s.fee || 0);
  if (single > 0) return single;
  const max = Number(s.feeMax || 0);
  return max > 0 ? max : 0;
}

export default function AffiliatedResultsClient({
  board,
  scope,
  locationName,
  schools,
}: Props) {
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("rating");
  const [page, setPage] = useState(1);

  const scopeLabel = scope === "state" ? "State Wise" : "City Wise";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? schools.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            (s.city || "").toLowerCase().includes(q) ||
            (s.area || "").toLowerCase().includes(q)
        )
      : schools.slice();

    list.sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "fee_asc") {
        const fa = getSchoolFeeValue(a) || Number.MAX_SAFE_INTEGER;
        const fb = getSchoolFeeValue(b) || Number.MAX_SAFE_INTEGER;
        return fa - fb || a.name.localeCompare(b.name);
      }
      if (sortBy === "fee_desc") {
        return getSchoolFeeValue(b) - getSchoolFeeValue(a) || a.name.localeCompare(b.name);
      }
      return (
        Number(b.rating || 0) - Number(a.rating || 0) ||
        Number(b.reviews || 0) - Number(a.reviews || 0) ||
        a.name.localeCompare(b.name)
      );
    });
    return list;
  }, [schools, query, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const changePage = (nextPage: number) => {
    const clamped = Math.max(1, Math.min(totalPages, nextPage));
    setPage(clamped);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <main className="min-h-[70vh] bg-[#F6FAFD]">
      {/* Hero */}
      <section className="border-b border-[#E1E7EE] bg-gradient-to-br from-[#EEF8FE] via-white to-[#FFF2F6]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#4E5A68]"
          >
            <Link href="/" className="transition hover:text-[#0795DC]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={`/affilated/${board.slug}/${scope}`}
              className="transition hover:text-[#0795DC]"
            >
              {scopeLabel} {board.label} Boarding Schools
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0B2A47]">{locationName}</span>
          </nav>

          <div className="mt-4 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#EC0E58]/20 bg-white px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#EC0E58] shadow-sm">
                <span className="h-2 w-2 rounded-full bg-[#0795DC]" />
                {board.label} Boarding Schools
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B2A47] sm:text-4xl">
                {board.label} Boarding Schools in {locationName}
              </h1>
              <p className="mt-2 text-sm leading-6 text-[#4E5A68] sm:text-base">
                Showing {filtered.length.toLocaleString("en-IN")}{" "}
                {board.label} residential{" "}
                {filtered.length === 1 ? "school" : "schools"} in{" "}
                {locationName}. Compare annual fees, ratings, grades, and campus
                highlights.
              </p>
            </div>

            <Link
              href={`/affilated/${board.slug}/${scope}`}
              className="inline-flex items-center gap-2 self-start rounded-full border border-[#0B2A47]/15 bg-white px-4 py-2.5 text-xs font-extrabold text-[#0B2A47] shadow-sm transition hover:border-[#0795DC] hover:text-[#0795DC] lg:self-auto"
            >
              <svg
                aria-hidden="true"
                className="h-3.5 w-3.5"
                viewBox="0 0 20 20"
                fill="none"
              >
                <path
                  d="M15.5 10h-11m0 0L9 5.5M4.5 10L9 14.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>All {scope === "state" ? "States" : "Cities"}</span>
            </Link>
          </div>

          {/* Search + Sort + Board Pills */}
          <div className="mt-7 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {BOARD_EXPLORER_ITEMS.map((item) => {
                const active = item.slug === board.slug;
                return (
                  <Link
                    key={item.slug}
                    href={`/affilated/${item.slug}/${scope}`}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                      active
                        ? "border-[#0B2A47] bg-[#0B2A47] text-white"
                        : "border-[#E1E7EE] bg-white text-[#4E5A68] hover:border-[#0795DC] hover:text-[#0795DC]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <input
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Filter by school name or area..."
                className="w-full rounded-full border border-[#D4DDE6] bg-white px-4 py-2 text-sm text-[#0B2A47] shadow-sm outline-none transition placeholder:text-[#7B8794] focus:border-[#0795DC] sm:w-64"
              />
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as SortKey);
                  setPage(1);
                }}
                aria-label="Sort boarding schools"
                className="rounded-full border border-[#D4DDE6] bg-white px-4 py-2 text-xs font-bold text-[#0B2A47] shadow-sm outline-none focus:border-[#0795DC]"
              >
                <option value="rating">Sort: Top Rated</option>
                <option value="fee_asc">Sort: Lowest Fee</option>
                <option value="fee_desc">Sort: Highest Fee</option>
                <option value="name">Sort: Name (A–Z)</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Cards */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {pageItems.length === 0 ? (
          <div className="rounded-2xl border border-[#E1E7EE] bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-extrabold text-[#0B2A47]">
              No matching {board.label} boarding schools found in {locationName}
            </h2>
            <p className="mt-2 text-sm text-[#4E5A68]">
              Try exploring another {scope === "state" ? "state" : "city"} or
              view all boarding schools on VidyaVista.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                href={`/affilated/${board.slug}/${scope}`}
                className="rounded-full border border-[#D4DDE6] bg-white px-5 py-2.5 text-sm font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:text-[#0795DC]"
              >
                Back to {scopeLabel} Directory
              </Link>
              <Link
                href="/schools?type=Boarding+School"
                className="rounded-full bg-[#EC0E58] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#c80c4b]"
              >
                Browse All Boarding Schools
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {pageItems.map((school) => {
                const img = school.image || school.photos?.[0] || "";
                const href = schoolProfileHref(school);
                const loc = [school.area, school.city, school.state]
                  .filter(Boolean)
                  .slice(0, 3)
                  .join(", ");
                const ratingNum = Number(school.rating || 0);
                return (
                  <article
                    key={school.schoolId}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-[#E1E7EE] bg-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#0795DC]/50 hover:shadow-md"
                  >
                    <Link
                      href={href}
                      className="relative block h-44 w-full overflow-hidden bg-gradient-to-br from-[#0B2A47] via-[#0A7BBF] to-[#0795DC]"
                    >
                      {img ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={img}
                          alt={school.name}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                          loading="lazy"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center px-4 text-center text-white/90">
                          <span className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#8FD3F5]">
                            {board.label} Boarding
                          </span>
                          <span className="mt-1 line-clamp-2 text-sm font-bold">
                            {school.name}
                          </span>
                        </div>
                      )}
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        <span className="rounded-full bg-[#0B2A47]/85 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white backdrop-blur-sm">
                          {school.board || board.label}
                        </span>
                        {school.verified && (
                          <span className="rounded-full bg-[#EC0E58] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white">
                            Verified
                          </span>
                        )}
                      </div>
                      {ratingNum > 0 && (
                        <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-xs font-extrabold text-[#0B2A47] shadow-sm">
                          <span className="text-amber-500">★</span>
                          {ratingNum.toFixed(1)}
                        </span>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col p-5">
                      <Link href={href}>
                        <h2 className="line-clamp-2 text-base font-extrabold leading-snug text-[#0B2A47] transition group-hover:text-[#0795DC]">
                          {school.name}
                        </h2>
                      </Link>
                      {loc && (
                        <p className="mt-1.5 line-clamp-1 text-xs font-medium text-[#4E5A68]">
                          {loc}
                        </p>
                      )}

                      <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                        {school.gender && (
                          <span className="rounded-full bg-[#EEF8FE] px-2.5 py-1 text-[#0A7BBF]">
                            {school.gender}
                          </span>
                        )}
                        {school.grades && (
                          <span className="rounded-full bg-[#F1F5F9] px-2.5 py-1 text-[#4E5A68]">
                            {school.grades}
                          </span>
                        )}
                      </div>

                      <div className="mt-auto flex items-center justify-between gap-3 border-t border-[#EEF2F6] pt-4">
                        <div>
                          <div className="text-[10px] font-bold uppercase tracking-wider text-[#7B8794]">
                            Est. Annual Fee
                          </div>
                          <div className="text-sm font-extrabold text-[#0B2A47]">
                            {formatBoardingFee(school)}
                          </div>
                        </div>
                        <Link
                          href={href}
                          className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#0B2A47] px-4 py-2 text-xs font-bold text-white transition hover:bg-[#EC0E58]"
                        >
                          <span>View Details</span>
                          <svg
                            aria-hidden="true"
                            className="h-3.5 w-3.5"
                            viewBox="0 0 20 20"
                            fill="none"
                          >
                            <path
                              d="M4.5 10h11m0 0L11 5.5M15.5 10L11 14.5"
                              stroke="currentColor"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => changePage(safePage - 1)}
                  disabled={safePage <= 1}
                  className="rounded-full border border-[#D4DDE6] bg-white px-4 py-2 text-xs font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:text-[#0795DC] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  ← Previous
                </button>
                <span className="px-3 text-xs font-bold text-[#4E5A68]">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => changePage(safePage + 1)}
                  disabled={safePage >= totalPages}
                  className="rounded-full border border-[#D4DDE6] bg-white px-4 py-2 text-xs font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:text-[#0795DC] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next →
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </main>
  );
}
