"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { BOARD_LABEL, formatFee, stateFor, type School } from "../data/schools";
import { pretty } from "../lib/places";
import { schoolPath } from "../lib/seo";
import { normalizeType } from "../lib/preferences";
import { resolveListing, type TypeKey } from "../lib/listingTemplates";
import { useListingParams } from "../lib/useListingParams";
import { useListingSeoPayload } from "../lib/useListingSeo";
import { APPLIED_EVENT, type AppliedInfo } from "./PlaceHeading";
import AboutReadMore from "./AboutReadMore";
import FaqList from "./profile/FaqList";
import Icon from "./Icon";
import ListingEditorialBlock from "./ListingEditorialBlock";

export default function ListingBelowSeo({ schools = [] }: { schools?: School[] }) {
  const payload = useListingSeoPayload();
  const params = useListingParams();
  const [applied, setApplied] = useState<AppliedInfo | null>(null);

  useEffect(() => {
    const on = (e: Event) => setApplied((e as CustomEvent<AppliedInfo>).detail);
    window.addEventListener(APPLIED_EVENT, on);
    return () => window.removeEventListener(APPLIED_EVENT, on);
  }, []);

  const urlType = normalizeType(params.get("type") ?? "");
  const activeType = applied?.type || urlType || "";
  const urlCity = params.get("city") || "";
  const urlState = params.get("state") || "";
  const activeBoard = applied?.board || params.get("board") || "";

  // Derive clean active state / city from URL or APPLIED_EVENT
  const { activeState, activeCity } = useMemo(() => {
    if (urlCity) return { activeState: urlState, activeCity: urlCity };
    if (urlState) return { activeState: urlState, activeCity: "" };
    if (applied?.place) {
      const isStateMatch = schools.some((s) => stateFor(s).toLowerCase() === applied.place.toLowerCase());
      return isStateMatch
        ? { activeState: applied.place, activeCity: "" }
        : { activeState: "", activeCity: applied.place };
    }
    return { activeState: "", activeCity: "" };
  }, [urlCity, urlState, applied?.place, schools]);

  const placeName = pretty(activeCity || activeState || "India");
  const isAllIndia = !activeCity && !activeState;
  const isBoarding = activeType === "Boarding School";
  const isDay = activeType === "Day School" || activeType === "Play School";
  const typeKey: TypeKey = isBoarding ? "Boarding School" : "Day School";

  const filteredList = useMemo(() => {
    return schools.filter((s) => {
      if (activeType && s.type !== activeType) return false;
      if (activeCity && s.city.toLowerCase() !== activeCity.toLowerCase()) return false;
      if (!activeCity && activeState && stateFor(s).toLowerCase() !== activeState.toLowerCase()) return false;
      if (activeBoard && s.board !== activeBoard) return false;
      return true;
    });
  }, [schools, activeType, activeCity, activeState, activeBoard]);

  const seo = useMemo(
    () =>
      resolveListing(payload, typeKey, {
        location: placeName,
        state: activeState ? pretty(activeState) : "",
        city: activeCity ? pretty(activeCity) : "",
        board: activeBoard ? BOARD_LABEL[activeBoard] ?? activeBoard : "",
        count: filteredList.length,
      }),
    [payload, typeKey, placeName, activeState, activeCity, activeBoard, filteredList.length]
  );

  const catPlural = isBoarding ? "Boarding Schools" : isDay ? "Day Schools" : "Schools";
  const catLower = catPlural.toLowerCase();
  const heading = `${catPlural} in ${placeName}`;

  const facts = useMemo(() => {
    const boards = Array.from(new Set(filteredList.map((s) => BOARD_LABEL[s.board] ?? s.board))).filter(Boolean);
    const fees = filteredList.map((s) => s.fee).filter((f) => f > 0);
    const rated = filteredList.filter((s) => s.reviews > 0 && s.rating > 0);
    const totalReviews = rated.reduce((n, s) => n + s.reviews, 0);
    const avg = totalReviews ? rated.reduce((n, s) => n + s.rating * s.reviews, 0) / totalReviews : 0;
    const cities = Array.from(new Set(filteredList.map((s) => pretty(s.city)).filter(Boolean))).slice(0, 6);
    return {
      boards: boards.slice(0, 5),
      min: fees.length ? Math.min(...fees) : 0,
      max: fees.length ? Math.max(...fees) : 0,
      totalReviews,
      avg,
      cities,
    };
  }, [filteredList]);

  const top = useMemo(() => {
    const cap = Math.min(10, seo.topCount || 10);
    const highRated = filteredList.filter((s) => Number(s.rating || 0) >= 4 && Number(s.rating || 0) <= 5);
    const pool = highRated.length >= 3 ? highRated : filteredList;
    return [...pool]
      .sort(
        (a, b) =>
          Number(b.rating || 0) - Number(a.rating || 0) ||
          Number(b.reviews || 0) - Number(a.reviews || 0) ||
          Number(b.views || 0) - Number(a.views || 0)
      )
      .slice(0, cap);
  }, [filteredList, seo.topCount]);

  const useCategoryTemplates = Boolean(activeType);
  const aboutHeading =
    seo.manual.aboutHeading ||
    (useCategoryTemplates ? seo.tpl.aboutHeading : "") ||
    `About ${heading}`;

  const aboutBody =
    seo.manual.aboutBody ||
    (useCategoryTemplates ? seo.tpl.aboutBody : "") ||
    `Looking for the best ${catLower} in ${placeName}? VidyaVista currently lists ${filteredList.length} verified ${catLower} in ${placeName}${
      facts.boards.length ? ` offering ${facts.boards.join(", ")} curricula` : ""
    }${
      facts.min
        ? `, with annual fees starting from ${formatFee(facts.min)}${
            facts.max > facts.min ? ` up to ${formatFee(facts.max)}` : ""
          }`
        : ""
    }. Compare campus infrastructure, fee structure, faculty support, and verified parent reviews side-by-side, and submit direct admission enquiries for the 2027-28 academic session.`;

  const highlightsHeading =
    seo.manual.highlightsHeading ||
    (useCategoryTemplates ? seo.tpl.highlightsHeading : "") ||
    `Key highlights of ${heading}`;

  const highlights: string[] =
    (seo.manual.highlights.length ? seo.manual.highlights : null) ||
    (useCategoryTemplates && seo.tpl.highlights.length ? seo.tpl.highlights : null) ||
    [
      `${filteredList.length} verified ${catLower} listed in ${placeName}`,
      ...(facts.boards.length ? [`Boards available: ${facts.boards.join(", ")}`] : []),
      ...(facts.min
        ? [`Annual fees from ${formatFee(facts.min)}${facts.max > facts.min ? ` to ${formatFee(facts.max)}` : ""}`]
        : []),
      ...(facts.totalReviews
        ? [`Parent rating ${facts.avg.toFixed(1)} / 5 from ${facts.totalReviews} verified reviews`]
        : []),
      ...(facts.cities.length ? [`Major school hubs: ${facts.cities.join(", ")}`] : []),
    ];

  const topHeading =
    seo.manual.topHeading ||
    (useCategoryTemplates ? seo.tpl.topHeading : "") ||
    `Top ${top.length} ${heading}`;

  const faqHeading =
    seo.manual.faqHeading ||
    (useCategoryTemplates ? seo.tpl.faqHeading : "") ||
    `FAQs about ${heading}`;

  const faqs =
    seo.manual.faqs.length > 0
      ? seo.manual.faqs
      : useCategoryTemplates && seo.tpl.faqs.length > 0
        ? seo.tpl.faqs
        : [
            {
              q: `How many ${catLower} are listed in ${placeName}?`,
              a: `VidyaVista lists ${filteredList.length} verified ${catLower} in ${placeName} with fees, curriculum details, and parent reviews.`,
            },
            ...(facts.boards.length
              ? [
                  {
                    q: `Which boards do ${catLower} in ${placeName} follow?`,
                    a: `Institutions in ${placeName} offer ${facts.boards.join(", ")} curricula. You can filter by board in the sidebar above.`,
                  },
                ]
              : []),
            ...(facts.min
              ? [
                  {
                    q: `What are the annual fees of ${catLower} in ${placeName}?`,
                    a: `Annual tuition fees start around ${formatFee(facts.min)}${
                      facts.max > facts.min ? ` and range up to ${formatFee(facts.max)}` : ""
                    }, depending on the school, board, and class.`,
                  },
                ]
              : []),
            {
              q: `How can I apply for 2027-28 admissions in ${placeName}?`,
              a: `Click "Enquire" on any school card to submit your child's details directly to the school's admissions desk or speak with a VidyaVista counsellor.`,
            },
          ];

  return (
    <>
      {seo.block("about") && (
        <section className="mx-auto max-w-[1720px] border-t border-[#E1E7EE] px-4 sm:px-6 pt-10 lg:px-8 xl:px-12">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{aboutHeading}</h2>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Updated for 2027-28 Session
            </span>
          </div>
          <div className="mt-4 max-w-4xl">
            <AboutReadMore text={aboutBody} previewLength={160} className="leading-8 text-[#4E5A68]" />
          </div>
        </section>
      )}

      {seo.block("highlights") && highlights.length > 0 && (
        <section className="mx-auto max-w-[1720px] px-4 sm:px-6 py-10 lg:px-8 xl:px-12">
          <h2 className="text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{highlightsHeading}</h2>
          <ul className="mt-5 grid gap-3 sm:grid-cols-2">
            {highlights.map((h) => (
              <li
                key={h}
                className="flex gap-3 rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] px-4 py-4 text-sm font-semibold text-[#4E5A68]"
              >
                <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-[#0795DC]" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {seo.block("top") && top.length > 0 && (
        <section className="mx-auto max-w-[1720px] px-4 sm:px-6 pb-10 lg:px-8 xl:px-12">
          <h2 className="text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{topHeading}</h2>
          <ol className="mt-5 grid gap-3 md:grid-cols-2">
            {top.map((s, i) => (
              <li key={s.id}>
                <Link
                  href={schoolPath(s)}
                  className="flex items-center gap-4 rounded-2xl border border-[#E1E7EE] bg-white p-4 transition hover:border-[#0795DC] hover:shadow-md"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E1F1FA] text-sm font-extrabold text-[#0A5C91]">
                    {i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-extrabold text-[#0B2A47]">{s.name}</span>
                    <span className="block truncate text-sm text-[#707E8F]">
                      {s.area}, {pretty(s.city)} · {BOARD_LABEL[s.board] ?? s.board}
                      {s.fee ? ` · from ${formatFee(s.fee)}` : ""}
                    </span>
                  </span>
                  {Number(s.rating || 0) > 0 && (
                    <span className="flex shrink-0 items-center gap-1 text-sm font-extrabold text-[#C8104F]">
                      <Icon name="star" filled className="h-4 w-4" />
                      {Number(s.rating || 0).toFixed(1)}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

      {seo.block("faqs") && faqs.length > 0 && (
        <section className="bg-gradient-to-b from-[#F6FAFD] to-[#FDE8EF]/60 py-14">
          <div className="mx-auto max-w-3xl px-5">
            <h2 className="text-center text-3xl font-extrabold tracking-tight text-[#0B2A47]">{faqHeading}</h2>
            <div className="mt-8">
              <FaqList faqs={faqs} />
            </div>
          </div>
        </section>
      )}

      <ListingEditorialBlock
        variant="bottom"
        category={isDay ? "day" : "boarding"}
        locationTitle={placeName}
        stateTitle={activeState ? pretty(activeState) : ""}
        cityName={activeCity ? pretty(activeCity) : ""}
        isAllIndia={isAllIndia}
      />
    </>
  );
}
