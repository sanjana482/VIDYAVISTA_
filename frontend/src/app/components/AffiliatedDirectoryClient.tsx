"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  BOARD_EXPLORER_ITEMS,
  schoolsListingHref,
  type BoardExplorerMeta,
  type DirectoryItem,
  type ExplorerScope,
} from "../lib/boardingExplorer";

type Props = {
  board: BoardExplorerMeta;
  scope: ExplorerScope;
  items: DirectoryItem[];
  totalSchools: number;
};

export default function AffiliatedDirectoryClient({
  board,
  scope,
  items,
  totalSchools,
}: Props) {
  const [query, setQuery] = useState("");
  const scopeLabel = scope === "state" ? "State Wise" : "City Wise";
  const unitSingular = scope === "state" ? "State" : "City";
  const unitPlural = scope === "state" ? "States" : "Cities";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.name.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
    );
  }, [items, query]);

  return (
    <main className="min-h-[70vh] bg-[#F6FAFD]">
      {/* Hero */}
      <section className="border-b border-[#E1E7EE] bg-gradient-to-br from-[#EEF8FE] via-white to-[#FFF2F6]">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-12">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-[#4E5A68]"
          >
            <Link href="/" className="transition hover:text-[#0795DC]">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link
              href={schoolsListingHref(board, scope)}
              className="transition hover:text-[#0795DC]"
            >
              {board.label} Boarding Schools
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-[#0B2A47]">
              {scopeLabel} {board.label}
            </span>
          </nav>

          <div className="mt-5 flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#0795DC]/20 bg-white px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#0795DC] shadow-sm">
                <span className="h-2 w-2 rounded-full bg-[#EC0E58]" />
                {board.shortDesc} Directory
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B2A47] sm:text-4xl">
                {scopeLabel} {board.label} Boarding Schools in India
              </h1>
              <p className="mt-2.5 text-sm leading-6 text-[#4E5A68] sm:text-base">
                Browse verified {board.label} residential &amp; boarding schools
                grouped by {scope === "state" ? "state" : "city"}. Click any{" "}
                {unitSingular.toLowerCase()} to open the filtered VidyaVista
                listing page directly.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="rounded-2xl border border-[#E1E7EE] bg-white px-4 py-3 shadow-sm">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#4E5A68]">
                  Schools
                </div>
                <div className="text-xl font-extrabold text-[#0B2A47]">
                  {totalSchools.toLocaleString("en-IN")}
                </div>
              </div>
              <div className="rounded-2xl border border-[#E1E7EE] bg-white px-4 py-3 shadow-sm">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#4E5A68]">
                  {unitPlural}
                </div>
                <div className="text-xl font-extrabold text-[#EC0E58]">
                  {items.length.toLocaleString("en-IN")}
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="mt-8 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-full border border-[#E1E7EE] bg-white p-1 shadow-sm">
                <Link
                  href={`/affilated/${board.slug}/state`}
                  className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                    scope === "state"
                      ? "bg-[#0B2A47] text-white shadow-sm"
                      : "text-[#4E5A68] hover:text-[#0B2A47]"
                  }`}
                >
                  State Wise
                </Link>
                <Link
                  href={`/affilated/${board.slug}/city`}
                  className={`rounded-full px-4 py-2 text-xs font-extrabold transition ${
                    scope === "city"
                      ? "bg-[#EC0E58] text-white shadow-sm"
                      : "text-[#4E5A68] hover:text-[#0B2A47]"
                  }`}
                >
                  City Wise
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {BOARD_EXPLORER_ITEMS.map((item) => {
                  const active = item.slug === board.slug;
                  return (
                    <Link
                      key={item.slug}
                      href={`/affilated/${item.slug}/${scope}`}
                      className={`rounded-full border px-3.5 py-2 text-xs font-bold transition ${
                        active
                          ? "border-[#0795DC] bg-[#0795DC] text-white shadow-sm"
                          : "border-[#E1E7EE] bg-white text-[#0B2A47] hover:border-[#0795DC]/50 hover:text-[#0795DC]"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="relative w-full lg:max-w-xs">
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4E5A68]"
                viewBox="0 0 20 20"
                fill="none"
              >
                <path
                  d="M14.5 14.5L18 18m-2-9a7 7 0 11-14 0 7 7 0 0114 0z"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${unitSingular.toLowerCase()}...`}
                className="w-full rounded-full border border-[#D4DDE6] bg-white py-2.5 pl-10 pr-4 text-sm text-[#0B2A47] shadow-sm outline-none transition placeholder:text-[#7B8794] focus:border-[#0795DC] focus:ring-2 focus:ring-[#0795DC]/15"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Grid */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#E1E7EE] bg-white p-10 text-center shadow-sm">
            <h2 className="text-lg font-extrabold text-[#0B2A47]">
              {items.length === 0
                ? `No ${board.label} boarding schools loaded right now`
                : `No ${unitPlural.toLowerCase()} matched "${query.trim()}"`}
            </h2>
            <p className="mt-2 text-sm text-[#4E5A68]">
              {items.length === 0
                ? "Please check back shortly or browse our full boarding schools list."
                : "Try a different spelling or clear your search filter."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {query.trim() && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="rounded-full border border-[#D4DDE6] bg-white px-5 py-2.5 text-sm font-bold text-[#0B2A47] transition hover:border-[#0795DC] hover:text-[#0795DC]"
                >
                  Clear search
                </button>
              )}
              <Link
                href={schoolsListingHref(board, scope)}
                className="rounded-full bg-[#EC0E58] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#c80c4b]"
              >
                Browse {board.label} boarding schools
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((item) => (
              <Link
                key={item.slug}
                href={schoolsListingHref(board, scope, item.name)}
                className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#E1E7EE] bg-white p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[#0795DC]/55 hover:shadow-md"
              >
                <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0795DC] via-[#38BDF8] to-[#EC0E58] opacity-85 transition group-hover:opacity-100" />
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF8FE] text-[#0795DC] transition group-hover:bg-[#0795DC] group-hover:text-white">
                    <svg
                      aria-hidden="true"
                      className="h-5 w-5"
                      viewBox="0 0 20 20"
                      fill="none"
                    >
                      <path
                        d="M10 17s5.5-4.4 5.5-8.5a5.5 5.5 0 10-11 0C4.5 12.6 10 17 10 17z"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <circle
                        cx="10"
                        cy="8.5"
                        r="1.9"
                        stroke="currentColor"
                        strokeWidth="1.6"
                      />
                    </svg>
                  </span>
                  <span className="rounded-full bg-[#FFF2F6] px-2.5 py-1 text-[11px] font-extrabold text-[#EC0E58]">
                    {item.count} {item.count === 1 ? "School" : "Schools"}
                  </span>
                </div>

                <h2 className="mt-4 text-base font-extrabold text-[#0B2A47] transition group-hover:text-[#0795DC]">
                  {item.name}
                </h2>
                <p className="mt-1 line-clamp-1 text-xs font-medium text-[#4E5A68]">
                  {item.subtitle}
                </p>

                <div className="mt-4 flex items-center justify-between border-t border-[#EEF2F6] pt-3 text-xs font-bold text-[#0A7BBF] transition group-hover:text-[#EC0E58]">
                  <span>View {board.label} schools</span>
                  <svg
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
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
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
