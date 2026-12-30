"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import ListingDescription from "./ListingDescription";
import { BOARDS, BOARD_LABEL, TYPES, citiesOf, stateFor, statesOf, type School } from "../data/schools";
import { isBoardingType, normalizeType, readPreference, savePreference, toHeroType } from "../lib/preferences";
import { resolveContent, type LocationContent } from "../lib/locationsApi";
import HeroVisual from "./HeroVisual";
import SchoolSearchBar from "./SchoolSearchBar";

import { APPLIED_EVENT, headingFor, type AppliedInfo } from "./PlaceHeading";
import { useActiveLocation, useLocationContent } from "../lib/useActiveLocation";
import { useListingParams, type ListingInitial } from "../lib/useListingParams";
import { useListingSeo, useListingSeoPayload } from "../lib/useListingSeo";
import { resolveListing, type TypeKey } from "../lib/listingTemplates";
import { listingHref } from "../lib/links";
import FeaturedSpotlight from "./FeaturedSpotlight";
import ListingEditorialBlock from "./ListingEditorialBlock";

export default function SchoolsHero({
  schools,
  initial,
  heading,
  initialContent,
  initialDescription,
}: {
  schools: School[];
  initial?: ListingInitial;
  heading?: string;
  initialContent?: LocationContent | null;
  initialDescription?: string;
}) {
  const CITIES = citiesOf(schools);
  const STATES = statesOf(schools);
  const listingSeo = useListingSeo();
  const listingSeoPayload = useListingSeoPayload();
  const router = useRouter();
  const params = useListingParams(initial);
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [board, setBoard] = useState("");
  // "city:Mumbai" or "state:Maharashtra" (empty = all locations)
  const [loc, setLoc] = useState("");

  // Saved cookie preference is read AFTER mount, so server and browser render the same first HTML.
  const [prefType, setPrefType] = useState("");
  useEffect(() => {
    const p = readPreference();
    if (p?.type) setPrefType(toHeroType(p.type));
  }, []);

  // Pre-select the search bar from the URL, or from the saved cookie when the URL has no filters.
  const urlKey = params.toString();
  useEffect(() => {
    const urlType = normalizeType(params.get("type") ?? "");
    const urlCity = params.get("city");
    const urlState = params.get("state");
    const hasUrl = ["q", "type", "board", "city", "state"].some((k) => params.get(k));
    if (hasUrl) {
      setQ(params.get("q") ?? "");
      setType(urlType);
      setBoard(params.get("board") ?? "");
      setLoc(urlCity ? `city:${urlCity}` : urlState ? `state:${urlState}` : "");
      return;
    }
    const pref = readPreference();
    if (pref) {
      setType(normalizeType(pref.type));
      setLoc(pref.location ? `${isBoardingType(pref.type) ? "state" : "city"}:${pref.location}` : "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlKey]);

  // ---- what the visitor selected (state / city) decides the title, text and photos ----
  const initialLoc = initial?.city
    ? { kind: "city" as const, name: initial.city }
    : initial?.state
    ? { kind: "state" as const, name: initial.state }
    : undefined;
  const active = useActiveLocation(initialLoc);
  // what the listing below currently shows (type, place, board): keeps the title in step with the filters
  const [applied, setApplied] = useState<AppliedInfo | null>(null);
  useEffect(() => {
    const on = (e: Event) => setApplied((e as CustomEvent<AppliedInfo>).detail);
    window.addEventListener(APPLIED_EVENT, on);
    return () => window.removeEventListener(APPLIED_EVENT, on);
  }, []);

  // What type and board are currently selected or active:
  const activeType =
    applied?.type ||
    (params.get("type") ? normalizeType(params.get("type")!) : "") ||
    normalizeType(initial?.type ?? "") ||
    (heading?.includes("Boarding") ? "Boarding School" : heading?.includes("Day") ? "Day School" : heading?.includes("Play") ? "Play School" : "") ||
    prefType;

  const activeBoard = applied?.board || params.get("board") || "";
  const activeGender = params.get("gender") || "";
  const activeMinFee = params.get("min") ? Number(params.get("min")) : 0;
  const activeMaxFee = params.get("max") ? Number(params.get("max")) : Infinity;
  const hasFeeFilter = !!(params.get("min") || params.get("max"));

  // the admin text of the page we landed on is shown only while that same place is selected
  const sameAsInitial = initialContent !== undefined && (!active || active.name === initialLoc?.name);
  const fetched = useLocationContent(sameAsInitial ? null : active);
  const content = sameAsInitial ? initialContent : fetched;

  // Active location: URL/cookie OR what the visitor clicked in the sidebar filter (applied.place)
  const activePlace = applied?.place
    ? (STATES.includes(applied.place) ? { kind: "state" as const, name: applied.place } : { kind: "city" as const, name: applied.place })
    : active;

  // Filter placeSchools by location, school type, board, gender, and fees
  const placeSchools = schools.filter((s) => {
    const locMatch = !activePlace ? true : (activePlace.kind === "state" ? stateFor(s) === activePlace.name : s.city === activePlace.name);
    const typeMatch = !activeType || s.type === activeType;
    const boardMatch = !activeBoard || s.board === activeBoard;
    const genderMatch = !activeGender || s.gender === activeGender;
    const feeMatch = !hasFeeFilter || (s.fee > 0 && s.fee >= activeMinFee && s.fee <= activeMaxFee);
    return locMatch && typeMatch && boardMatch && genderMatch && feeMatch;
  });

  // Featured schools for the spotlight card: this page's featured schools first,
  // then the other featured schools, so the card shows on every listing page.
  const localFeatured = placeSchools.filter((s) => s.isFeatured);
  const localIds = new Set(localFeatured.map((s) => s.id));
  const featuredHere = [
    ...localFeatured,
    ...schools.filter((s) => s.isFeatured && (!activeType || s.type === activeType) && !localIds.has(s.id)),
  ].sort((a, b) => (b.rating || 0) - (a.rating || 0));

  const minFee = Math.min(...placeSchools.map((x) => x.fee).filter((f) => f > 0), Infinity);

  const typeNoun = activeType
    ? activeType === "Boarding School"
      ? "boarding schools"
      : activeType === "Day School"
      ? "day schools"
      : "play schools"
    : "schools";

  const rawBoards = Array.from(new Set(placeSchools.map((x) => BOARD_LABEL[x.board] ?? x.board)));
  const cleanBoards = Array.from(new Set(rawBoards.map((b) => (b === "No Board" || b === "IB" ? "IB Board" : b)).filter(Boolean)));

  const view = resolveContent(activePlace || active, content, placeSchools.length);
  const adminPhotos = [content?.cover, ...(content?.photos ?? [])].filter((x): x is string => !!x);

  // a school type and/or board was picked: title + text speak about exactly that
  const picked = !heading && applied && (applied.type || applied.board) ? applied : null;
  const pickedTitle = picked ? `Best ${headingFor(picked)} 2027-28` : "";

  const resolvedTplSeo = (() => {
    if (!listingSeoPayload?.templates) return null;
    const tk: TypeKey =
      activeType === "Boarding School" || activeType === "Day School" || activeType === "Play School"
        ? activeType
        : "Boarding School";
    return resolveListing(listingSeoPayload as any, tk, {
      location: activePlace?.name || "India",
      state: activePlace?.kind === "state" ? activePlace.name : "",
      city: activePlace?.kind === "city" ? activePlace.name : "",
      board: activeBoard || "",
      count: placeSchools.length,
    });
  })();

  const injectBoard = (text: string, b?: string) => {
    if (!b || !text) return text;
    const label = b.toUpperCase() === "CAMBRIDGE" ? "IGCSE" : b;
    const esc = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (new RegExp(`\\b${esc}\\b`, "i").test(text)) return text;
    const m = text.match(/\b(Boarding Schools?|Day Schools?|Play Schools?|Schools?)\b/i);
    if (m) {
      return text.replace(m[0], `${label} ${m[0]}`);
    }
    return `${label} ${text}`;
  };

  const heroDescription = injectBoard((() => {
    if (sameAsInitial && initialDescription) {
      return initialDescription;
    }
    if (resolvedTplSeo?.manual.subtitle) return resolvedTplSeo.manual.subtitle;
    if (listingSeo?.subtitle) return listingSeo.subtitle;
    if (resolvedTplSeo?.tpl.subtitle) return resolvedTplSeo.tpl.subtitle;
    if (content?.description) {
      return content.description;
    }
    if (activeType || picked) {
      const bName = activeBoard ? (BOARD_LABEL[activeBoard] ?? activeBoard) + " " : "";
      const where = activePlace ? `in ${activePlace.name}` : "across India";
      const lead = placeSchools.length > 0 ? `Explore ${placeSchools.length} ${bName}${typeNoun} ${where}` : `Explore ${bName}${typeNoun} ${where}`;
      const what =
        activeType === "Boarding School"
          ? "residential facilities, annual fees and parent reviews"
          : activeType === "Play School"
          ? "age groups, annual fees and parent reviews"
          : "classes offered, annual fees and parent reviews";
      return `${lead}. Compare ${what}, then enquire directly for 2027-28 admission on VidyaVista.`;
    }
    return view.description;
  })(), activeBoard);

  const liveSeoTitle = resolvedTplSeo?.manual.h1 || resolvedTplSeo?.tpl.h1 || "";
  const rawTitleText =
    sameAsInitial && heading
      ? heading
      : liveSeoTitle
      ? liveSeoTitle
      : listingSeo?.title
      ? listingSeo.title
      : heading
      ? applied && applied.place && !sameAsInitial
        ? `Best ${headingFor(applied)} 2027-28`
        : heading
      : picked
      ? pickedTitle
      : view.title;
  const titleText = injectBoard(rawTitleText, activeBoard);
  const Title = heading ? "h2" : "h1"; // on /day-schools/pune the real <h1> is rendered by the server page
  const titleParts =
    titleText.match(/^(.*?\bin\s+)(.+)$/i) ||
    titleText.match(/^(.*?)\s+(20\d\d-\d\d)$/) ||
    titleText.match(/^(.*\S)\s+(\S+)$/);
  const originalTitle = useRef("");
  useEffect(() => {
    if (!originalTitle.current) originalTitle.current = document.title;
    if (initial) return;
    document.title = picked ? `${pickedTitle} | VidyaVista` : active ? view.metaTitle : originalTitle.current;
  }, [active, view.metaTitle, picked, pickedTitle]);

  const summary = (() => {
    const rated = placeSchools.filter((x) => x.reviews > 0 && x.rating > 0);
    const total = rated.reduce((n, x) => n + x.reviews, 0);
    return { total, avg: total ? rated.reduce((n, x) => n + x.rating * x.reviews, 0) / total : 0 };
  })();

  const stats: [number, string][] = [
    [placeSchools.length, activePlace ? `${placeSchools.length === 1 ? typeNoun.slice(0, -1) : typeNoun} in ${activePlace.name}` : `${typeNoun} listed`],
    activePlace?.kind === "city"
      ? [new Set(placeSchools.map((s) => s.area)).size, "localities"]
      : [new Set(placeSchools.map((s) => s.city)).size, "cities"],
    [cleanBoards.length, "boards"],
  ];

  function onSearch(e: React.FormEvent) {
    e.preventDefault();
    const [kind, value] = loc.split(":");
    const placeKey = kind === "state" ? "state" : "city";
    if (type) savePreference({ type: toHeroType(type), location: value ?? "" });
    let href = listingHref({ type, board, ...(value ? { [placeKey]: value } : {}) });
    if (q.trim()) {
      const qs = new URLSearchParams({ q: q.trim() });
      if (type) qs.set("type", type);
      if (board) qs.set("board", board);
      if (value) qs.set(placeKey, value);
      href = `/schools?${qs}`;
    }
    router.push(href, { scroll: false });
    setTimeout(() => document.getElementById("results")?.scrollIntoView({ behavior: "smooth" }), 80);
  }

  const field =
    "h-12 w-full rounded-xl border border-[#D6DDE5] bg-white px-4 text-sm text-[#0B2A47] outline-none transition placeholder:text-[#8896A6] focus:border-[#0795DC] focus:ring-4 focus:ring-[#0795DC]/15";
  const label = "mb-2 block text-[11px] font-extrabold uppercase tracking-wider text-[#5C6A7B]";

  return (
    <section className="relative z-40 bg-gradient-to-br from-[#E6F4FC] via-white to-[#FDE8EF]">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#0795DC]/10 blur-3xl" />
        <div className="absolute -right-20 bottom-0 h-72 w-72 rounded-full bg-[#EC0E58]/10 blur-3xl" />
      </div>

      <div className="relative mx-auto max-w-[1720px] px-4 sm:px-6 pb-10 pt-6 lg:px-8 xl:px-12">
        <nav aria-label="Breadcrumb" className="text-sm text-[#5C6A7B]">
          <Link href="/" className="hover:text-[#0A7BBF]">Home</Link>
          <span className="mx-2">›</span>
          {active ? (
            <>
              <Link href="/schools" className="hover:text-[#0A7BBF]">Schools</Link>
              <span className="mx-2">›</span>
              <span className="text-[#0B2A47]">{active.name}</span>
            </>
          ) : (
            <span className="text-[#0B2A47]">Schools</span>
          )}
        </nav>

        <div className="mt-8 grid items-center gap-10 lg:grid-cols-[1.25fr_0.75fr]">
          <div>
            <span className="inline-flex rounded-full border border-[#D6DDE5] bg-white px-4 py-2 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0A5C91] shadow-sm">
              {listingSeo?.badge || "Find the right fit for your child"}
            </span>

            <Title className="mt-5 text-4xl font-extrabold tracking-tight text-[#0B2A47] sm:text-5xl">
              {titleParts ? (
                <>
                  {titleParts[1].trimEnd()}{" "}
                  <span className="bg-gradient-to-r from-[#0795DC] to-[#EC0E58] bg-clip-text text-transparent">{titleParts[2]}</span>
                </>
              ) : (
                titleText
              )}
            </Title>

            <div className="mt-5">
              <ListingDescription key={heroDescription} description={heroDescription} maxLength={180} />
            </div>

            <div className="mt-6 flex flex-wrap gap-3 text-sm text-[#4E5A68]">
              {stats.map(([n, t]) => (
                <span key={t} className="rounded-full border border-[#D6DDE5] bg-white px-4 py-2 shadow-sm">
                  <strong className="font-extrabold text-[#0A5C91]">{n}</strong> {t}
                </span>
              ))}
              <span className="rounded-full border border-[#D6DDE5] bg-white px-4 py-2 font-semibold shadow-sm">
                Fees · Reviews · Admission
              </span>
            </div>
          </div>

          {featuredHere.length > 0 ? (
            <div className="flex flex-col items-center gap-3 lg:items-end">
              <FeaturedSpotlight schools={featuredHere} />

              {/* small count strip under the card */}
              <div className="grid w-full max-w-[460px] grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-[#D6DDE5] bg-white/90 px-2 py-2 shadow-sm">
                  <div className="text-base font-extrabold text-[#0A5C91]">{placeSchools.length}</div>
                  <div className="text-[11px] leading-tight text-[#5C6A7B]">
                    {typeNoun}
                    {activePlace ? ` in ${activePlace.name}` : ""}
                  </div>
                </div>
                <div className="rounded-xl border border-[#D6DDE5] bg-white/90 px-2 py-2 shadow-sm">
                  <div className="text-base font-extrabold text-[#D97706]">
                    {summary.avg > 0 ? `${(Math.round(summary.avg * 10) / 10).toFixed(1)} ★` : "–"}
                  </div>
                  <div className="text-[11px] leading-tight text-[#5C6A7B]">
                    {summary.total > 0 ? `${summary.total} reviews` : "no reviews yet"}
                  </div>
                </div>
                <div className="rounded-xl border border-[#D6DDE5] bg-white/90 px-2 py-2 shadow-sm">
                  <div className="text-base font-extrabold text-[#0F2742]">
                    {minFee === Infinity ? "–" : `₹${minFee.toLocaleString("en-IN")}`}
                  </div>
                  <div className="text-[11px] leading-tight text-[#5C6A7B]">fees from</div>
                </div>
              </div>
            </div>
          ) : (
            <HeroVisual
              place={activePlace?.name ?? ""}
              typeLabel={typeNoun}
              count={placeSchools.length}
              boards={cleanBoards}
              rating={Math.round(summary.avg * 10) / 10}
              reviews={summary.total}
              minFee={minFee === Infinity ? 0 : minFee}
              photos={adminPhotos.slice(0, 3)}
            />
          )}
        </div>

        {/* Prominent Search bar matching Ezyschooling */}
        <div className="mt-8 mx-auto max-w-3xl relative z-50">
          <SchoolSearchBar
            schools={schools}
            schoolType={activeType || type || "Day School"}
            location={activePlace?.name || (loc ? loc.split(":")[1] : "") || ""}
            initialQuery={q}
          />
        </div>
        <div className="mx-auto mt-5 max-w-5xl relative z-10">
          <ListingEditorialBlock
            variant="top"
            category={activeType === "Day School" || activeType === "Play School" ? "day" : "boarding"}
            locationTitle={activePlace?.name || "India"}
            stateTitle={activePlace?.kind === "state" ? activePlace.name : ""}
            cityName={activePlace?.kind === "city" ? activePlace.name : ""}
            isAllIndia={!activePlace || activePlace.name.toLowerCase() === "india"}
          />
        </div>
      </div>
    </section>
  );
}