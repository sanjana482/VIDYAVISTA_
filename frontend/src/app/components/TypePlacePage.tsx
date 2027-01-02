// /day-schools/pune, /boarding-schools/maharashtra, /schools?type=Engineering/mumbai
// One shared server page. Google sees: title, heading, description, highlights, school names, reviews, FAQs.
// Visitors get the interactive filter list on the same URL (filters change in place, no new page).
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import Navbar from "./Navbar";
import Footer from "./Footer";
import SchoolListing from "./SchoolListing";
import RelatedLinks from "./RelatedLinks";
import ListingEditorialBlock from "./ListingEditorialBlock";
import ScopeSections from "./browse/ScopeSections";
import SchoolsHero from "./SchoolsHero";
import LocationReviews from "./LocationReviews";
import { reviewSummary } from "../lib/reviews";
import FaqList from "./profile/FaqList";
import Icon from "./Icon";
import AboutReadMore from "./AboutReadMore";
import { BOARD_LABEL, formatFee, stateFor, type School } from "../data/schools";
import { fetchAllSchools, slimSchoolForListing } from "../lib/schoolsApi";
import { fetchLocationContent } from "../lib/locationsApi";
import { fetchCuratedRankingDetail } from "../lib/rankingsApi";
import { fetchCMSPage } from "../lib/cmsApi";
import { getUiLabel, resolveSiteSettings } from "../lib/siteSettings";
import { resolvePlace, pretty } from "../lib/places";
import { typePath } from "../lib/links";
import { abs, jsonLd, schoolPath } from "../lib/seo";
import { fetchListingSeo, resolveListing } from "../lib/listingTemplates";
import { getLegacyVidyaVistaSeo } from "../data/legacyVidyaVistaSeo";

export type TypeKey = "Day School" | "Boarding School" | "Play School";

export type TypePlaceSearchParams = {
  board?: string;
  gender?: string;
  min?: string;
  max?: string;
  feeLabel?: string;
  seoPath?: string;
};

async function load(typeKey: TypeKey, slug: string, sp?: TypePlaceSearchParams) {
  const schools = await fetchAllSchools();
  const place = resolvePlace(slug, schools);
  if (!place) return null;
  const boardNorm = (sp?.board || "").trim().toLowerCase();
  const genderNorm = (sp?.gender || "").trim().toLowerCase();
  const minFee = sp?.min ? Number(sp.min) : 0;
  const maxFee = sp?.max ? Number(sp.max) : Infinity;
  const hasFeeFilter = !!(sp?.min || sp?.max);
  const list = schools.filter((s) => {
    if (s.type !== typeKey) return false;
    if (!(place.kind === "city" ? s.city === place.name : stateFor(s) === place.name)) return false;
    if (boardNorm && (s.board || "").toLowerCase() !== boardNorm && (BOARD_LABEL[s.board] || "").toLowerCase() !== boardNorm) {
      return false;
    }
    if (genderNorm && (s.gender || "").toLowerCase() !== genderNorm) {
      return false;
    }
    if (hasFeeFilter && !(s.fee > 0 && s.fee >= minFee && s.fee <= maxFee)) {
      return false;
    }
    return true;
  });
  const path = typePath(typeKey, place.name).replace(/^\//, "");
  const [content, curated, listingSeo, siteCms] = await Promise.all([
    fetchLocationContent(place.kind, place.name).catch(() => null),
    fetchCuratedRankingDetail(path).catch(() => null),
    fetchListingSeo(`/${path}`),
    fetchCMSPage("site-settings").catch(() => null),
  ]);
  return { schools, place, list, content, curated, path, listingSeo, siteCms };
}

function facts(typeKey: TypeKey, name: string, list: School[]) {
  const label = typeKey.toLowerCase();
  const boards = Array.from(new Set(list.map((s) => BOARD_LABEL[s.board] ?? s.board)));
  const fees = list.map((s) => s.fee).filter((f) => f > 0);
  const { total, avg } = reviewSummary(list);
  const areas = Array.from(new Set(list.map((s) => s.area).filter(Boolean))).slice(0, 5);
  return { label, boards, fees, total, avg, areas, min: fees.length ? Math.min(...fees) : 0, max: fees.length ? Math.max(...fees) : 0 };
}

const placeVars = (place: { kind: "state" | "city"; name: string }, P: string, count: number) => ({
  location: P, count, ...(place.kind === "city" ? { city: P } : { state: P }),
});

function boardDisplayLabel(board?: string): string {
  if (!board) return "";
  const b = board.trim();
  const upper = b.toUpperCase();
  if (upper === "CAMBRIDGE" || upper === "IGCSE") return "IGCSE";
  if (upper === "STATE BOARD" || upper === "STATE") return "State Board";
  return b;
}

function withBoardInText(text: string, boardLabel: string, plural: string): string {
  if (!boardLabel || !text) return text;
  const escapedBoard = boardLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (new RegExp(`\\b${escapedBoard}\\b`, "i").test(text)) {
    return text;
  }
  const escapedPlural = plural.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const pluralRe = new RegExp(`\\b${escapedPlural}\\b`, "i");
  if (pluralRe.test(text)) {
    return text.replace(pluralRe, `${boardLabel} ${plural}`);
  }
  return `${boardLabel} ${text}`;
}

function withFilterInText(
  text: string,
  prefixLabel: string,
  suffixLabel: string,
  plural: string
): string {
  let out = text;
  if (prefixLabel && out) {
    const escapedPrefix = prefixLabel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (!new RegExp(`\\b${escapedPrefix}\\b`, "i").test(out)) {
      const escapedPlural = plural.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const pluralRe = new RegExp(`\\b${escapedPlural}\\b`, "i");
      out = pluralRe.test(out) ? out.replace(pluralRe, `${prefixLabel} ${plural}`) : `${prefixLabel} ${out}`;
    }
  }
  if (suffixLabel && out && !out.toLowerCase().includes(suffixLabel.toLowerCase())) {
    if (/20\d\d-\d\d/.test(out)) {
      out = out.replace(/(\s+20\d\d-\d\d)/, ` ${suffixLabel}$1`);
    } else {
      out = `${out} ${suffixLabel}`;
    }
  }
  return out;
}

export async function typePlaceMetadata(
  typeKey: TypeKey,
  slug: string,
  searchParams?: TypePlaceSearchParams
): Promise<Metadata> {
  const data = await load(typeKey, slug, searchParams);
  if (!data) return { title: "Page not found", robots: { index: false } };
  const P = pretty(data.place.name);
  const seo = resolveListing(data.listingSeo, typeKey, placeVars(data.place, P, data.list.length));
  const lookupSeoPath =
    searchParams?.seoPath ||
    (typeKey === "Boarding School"
      ? searchParams?.board
        ? `/${searchParams.board.toLowerCase().replace(/\s+/g, "-")}/boarding-school-in-${slug}`
        : `/boarding-school-in-${slug}`
      : "");
  const legacy = lookupSeoPath ? getLegacyVidyaVistaSeo(lookupSeoPath) : null;
  if (!data.list.length && !legacy) return { title: `${seo.plural} in ${P}`, robots: { index: false, follow: true } };
  const boardLabel = boardDisplayLabel(searchParams?.board);
  const genderLabel = searchParams?.gender ? (searchParams.gender === "Co-ed" ? "Co-ed" : searchParams.gender) : "";
  const prefixLabel = [boardLabel, genderLabel].filter(Boolean).join(" ");
  const feeSuffix = searchParams?.feeLabel ? `with Annual Fees ${searchParams.feeLabel}` : "";
  const f = facts(typeKey, P, data.list);
  const baseHeading = `${prefixLabel ? `${prefixLabel} ` : ""}${seo.plural} in ${P}${feeSuffix ? ` ${feeSuffix}` : ""}`;
  const hasFilter = !!(prefixLabel || feeSuffix);
  const title =
    legacy?.title ||
    (hasFilter
      ? `Best ${baseHeading} 2027-28 – Fees, Reviews & Admission`
      : seo.manual.metaTitle ||
        seo.tpl.metaTitle ||
        data.curated?.meta_title ||
        data.curated?.title ||
        data.content?.metaTitle ||
        data.content?.title ||
        `Best ${baseHeading} 2027-28 – Fees, Reviews & Admission`);
  const description =
    legacy?.description ||
    (hasFilter
      ? `Compare ${data.list.length} ${prefixLabel ? `${prefixLabel} ` : ""}${f.label}${data.list.length === 1 ? "" : "s"} in ${P}${feeSuffix ? ` ${feeSuffix.toLowerCase()}` : ""}: ${f.boards.join(", ")}${
          f.min ? `, annual fees from ${formatFee(f.min)}` : ""
        }, facilities and parent reviews. Shortlist and enquire for 2027-28 admission on VidyaVista.`
      : seo.manual.metaDescription ||
        seo.tpl.metaDescription ||
        data.curated?.meta_description ||
        data.curated?.intro_summary ||
        data.curated?.detailed_description ||
        data.content?.description ||
        `Compare ${data.list.length} ${f.label}${data.list.length === 1 ? "" : "s"} in ${P}: ${f.boards.join(", ")}${
          f.min ? `, annual fees from ${formatFee(f.min)}` : ""
        }, facilities and parent reviews. Shortlist and enquire for 2027-28 admission on VidyaVista.`);
  const path = legacy?.canonicalPath || searchParams?.seoPath || typePath(typeKey, data.place.name);
  const keywords = legacy?.keywords || [
    `best ${baseHeading.toLowerCase()}`,
    `${baseHeading.toLowerCase()} 2027-28`,
    `${baseHeading.toLowerCase()} fees`,
    `${baseHeading.toLowerCase()} admission`,
    ...f.boards.map((b) => `${b} ${f.label}s in ${P}`),
    "VidyaVista",
  ];
  return {
    title: legacy?.title ? { absolute: title } : title,
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, type: "website" },
  };
}

export default async function TypePlacePage({
  typeKey,
  slug,
  searchParams,
}: {
  typeKey: TypeKey;
  slug: string;
  searchParams?: TypePlaceSearchParams;
}) {
  const data = await load(typeKey, slug, searchParams);
  if (!data) notFound();
  const { schools, place, list, content, curated, listingSeo, siteCms } = data;
  const siteSettings = resolveSiteSettings(siteCms);
  const sessionBadgeText = getUiLabel(siteSettings, "session_updated_badge", "Updated for 2027-28 Session");
  const P = pretty(place.name);
  const f = facts(typeKey, P, list);
  const kindKey = place.kind === "city" ? "city" : "state";
  const boardLabel = boardDisplayLabel(searchParams?.board);
  const genderLabel = searchParams?.gender ? (searchParams.gender === "Co-ed" ? "Co-ed" : searchParams.gender) : "";
  const prefixLabel = [boardLabel, genderLabel].filter(Boolean).join(" ");
  const feeSuffix = searchParams?.feeLabel ? `with Annual Fees ${searchParams.feeLabel}` : "";
  const hasFilter = !!(prefixLabel || feeSuffix);
  const seo = resolveListing(listingSeo, typeKey, placeVars(place, P, list.length));
  const heading = `${prefixLabel ? `${prefixLabel} ` : ""}${seo.plural} in ${P}${feeSuffix ? ` ${feeSuffix}` : ""}`;
  const rawPageTitle = hasFilter
    ? `Best ${heading} 2027-28`
    : seo.manual.h1 || seo.tpl.h1 || seo.tpl.metaTitle || `Best ${heading} 2027-28`;
  const pageTitle = withFilterInText(rawPageTitle, prefixLabel, feeSuffix, seo.plural);

  // Top Hero Banner Description (category template applies across all states/cities)
  const tplHeroDesc = (seo.tpl as { subtitle?: string }).subtitle || seo.tpl.metaDescription;
  const rawHeroDescription = hasFilter
    ? `Looking for the best ${prefixLabel ? `${prefixLabel} ` : ""}${f.label}s in ${P}${feeSuffix ? ` ${feeSuffix.toLowerCase()}` : ""}? VidyaVista lists ${list.length} ${prefixLabel ? `${prefixLabel} ` : ""}${f.label}${list.length === 1 ? "" : "s"} in ${P} with ${f.boards.join(", ")} curriculum${
        f.min ? `, annual fees starting from ${formatFee(f.min)}` : ""
      }. Compare facilities, read parent reviews and enquire directly for 2027-28 admission.`
    : seo.manual.subtitle ||
      tplHeroDesc ||
      curated?.intro_summary ||
      content?.description ||
      `Looking for the best ${f.label}s in ${P}? VidyaVista lists ${list.length} ${f.label}${list.length === 1 ? "" : "s"} in ${P} with ${f.boards.join(", ")} curriculum${
        f.min ? `, annual fees starting from ${formatFee(f.min)}` : ""
      }. Compare facilities, read parent reviews and enquire directly for 2027-28 admission.`;
  const heroDescription = withFilterInText(rawHeroDescription, prefixLabel, feeSuffix, seo.plural);

  // About Section (Detailed content shown under "About Boarding Schools in ..." at the bottom)
  const aboutDescription =
    seo.manual.aboutBody ||
    curated?.detailed_description ||
    content?.about_text ||
    curated?.intro_summary ||
    content?.description ||
    seo.tpl.aboutBody ||
    `Looking for the best ${f.label}s in ${P}? VidyaVista currently features ${list.length} verified ${f.label}${list.length === 1 ? "" : "s"} in ${P} offering ${f.boards.join(", ")} curricula${
      f.min ? `, with annual tuition fees ranging from ${formatFee(f.min)}${f.max > f.min ? ` up to ${formatFee(f.max)}` : ""}` : ""
    }. Parents exploring ${P} can compare campus infrastructure, hostel & pastoral care standards, student-teacher ratios, extracurricular sports programmes, and authentic verified parent reviews side-by-side. Shortlist your preferred schools on VidyaVista, check exact 2027-28 admission timelines, and submit direct admission enquiries with zero brokerage or hidden charges.`;

  const highlights: string[] = (seo.manual.highlights.length ? seo.manual.highlights : null) || (curated?.highlights?.length ? curated.highlights.map((h: { text: string }) => h.text) : null) || (content?.highlights?.length
    ? content.highlights
    : seo.tpl.highlights.length ? seo.tpl.highlights : [
        `${list.length} ${f.label}${list.length === 1 ? "" : "s"} listed in ${P}`,
        `Boards available: ${f.boards.join(", ")}`,
        ...(f.min ? [`Annual fees from ${formatFee(f.min)}${f.max > f.min ? ` to ${formatFee(f.max)}` : ""}`] : []),
        ...(f.total ? [`Parent rating ${f.avg.toFixed(1)} / 5 from ${f.total} review${f.total === 1 ? "" : "s"}`] : []),
        ...(f.areas.length ? [`Popular areas: ${f.areas.join(", ")}`] : []),
      ]);

  const customFaqs = (curated?.faqs ?? []).map((x: { question: string; answer: string }) => ({ q: x.question, a: x.answer }));
  const faqs = seo.manual.faqs.length > 0 ? seo.manual.faqs : customFaqs.length > 0 ? customFaqs : (content?.faqs?.length
    ? content.faqs
    : seo.tpl.faqs.length ? seo.tpl.faqs : [
        { q: `How many ${f.label}s are there in ${P}?`, a: `VidyaVista lists ${list.length} ${f.label}${list.length === 1 ? "" : "s"} in ${P}.` },
        { q: `Which boards do ${f.label}s in ${P} follow?`, a: `Boards available: ${f.boards.join(", ")}.` },
        ...(f.min
          ? [{ q: `What are the annual fees of ${f.label}s in ${P}?`, a: `Starting annual fees range from ${formatFee(f.min)}${f.max > f.min ? ` to ${formatFee(f.max)}` : ""}, depending on the school and class. Check each school's Fees section for the full breakup.` }]
          : []),
      ]);

  const curatedSchools: School[] = (curated?.items ?? [])
    .map((it: { school: School }) => it.school)
    .filter(Boolean);

  // Sirf 4.0 se 5.0 rating wale schools dikhenge (highest to lowest)
  const top: School[] = [...list]
    .filter((s) => {
      const r = Number(s.rating || 0);
      return r >= 4 && r <= 5;
    })
    .sort(
      (a, b) =>
        Number(b.rating || 0) - Number(a.rating || 0) ||
        Number(b.reviews || 0) - Number(a.reviews || 0)
    ).slice(0, Math.min(10, seo.topCount || 10));

  const orderedSchools = (curatedSchools.length > 0
    ? [...curatedSchools, ...schools.filter((s) => !curatedSchools.some((c: School) => c.id === s.id))]
    : schools
  ).map(slimSchoolForListing);
  const slimAllSchools = schools.filter((s) => s.type === typeKey || s.isFeatured).map(slimSchoolForListing);

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `Best ${heading} 2027-28`,
      numberOfItems: list.length,
      itemListElement: list.slice(0, 50).map((s, i) => ({ "@type": "ListItem", position: i + 1, url: abs(schoolPath(s)), name: s.name })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
        { "@type": "ListItem", position: 2, name: "Schools", item: abs("/schools") },
        { "@type": "ListItem", position: 3, name: heading, item: abs(typePath(typeKey, place.name)) },
      ],
    },
    ...(faqs.length
      ? [{ "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((q: { q: string; a: string }) => ({ "@type": "Question", name: q.q, acceptedAnswer: { "@type": "Answer", text: q.a } })) }]
      : []),
  ];

  return (
    <main data-page="listing" className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <Navbar />

      {/* the real <h1> for Google; the big hero below follows the filters the visitor picks */}
      <h1 className="sr-only">{pageTitle}</h1>

      <Suspense fallback={null}>
        {(() => {
          const initialFilter = {
            type: typeKey,
            [kindKey]: place.name,
            ...(searchParams?.board ? { board: searchParams.board } : {}),
            ...(searchParams?.gender ? { gender: searchParams.gender } : {}),
            ...(searchParams?.min ? { min: searchParams.min } : {}),
            ...(searchParams?.max ? { max: searchParams.max } : {}),
          };
          return (
            <>
              <SchoolsHero
                schools={slimAllSchools}
                initial={initialFilter}
                heading={pageTitle}
                initialContent={content}
                initialDescription={heroDescription}
              />
              <SchoolListing
                schools={orderedSchools}
                initial={initialFilter}
                showReviews={false}
              />
            </>
          );
        })()}
      </Suspense>

      {list.length === 0 && (
        <p className="mx-auto max-w-3xl px-5 pb-16 text-center text-[#5C6A7B]">
          We are adding {typeKey.toLowerCase()}s in {P}. Try another type or nearby city from the filters above.
        </p>
      )}

      {list.length > 0 && seo.block("about") && (
        <section className="mx-auto max-w-[1720px] px-4 sm:px-6 pt-10 lg:px-8 xl:px-12">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{seo.manual.aboutHeading || seo.tpl.aboutHeading || `About ${heading}`}</h2>
            {sessionBadgeText && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                {sessionBadgeText}
              </span>
            )}
          </div>
          <div className="mt-4 max-w-4xl">
            <AboutReadMore text={aboutDescription} previewLength={140} className="leading-8 text-[#4E5A68]" />
          </div>
        </section>
      )}

      {list.length > 0 && (<>
      {seo.block("highlights") && (
      <section className="mx-auto max-w-[1720px] px-4 sm:px-6 py-10 lg:px-8 xl:px-12">
        <h2 className="text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{seo.manual.highlightsHeading || seo.tpl.highlightsHeading || `Key highlights of ${heading}`}</h2>
        <ul className="mt-5 grid gap-3 sm:grid-cols-2">
          {highlights.map((h: string) => (
            <li key={h} className="flex gap-3 rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] px-4 py-4 text-[#4E5A68]">
              <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-[#0795DC]" />{h}
            </li>
          ))}
        </ul>
      </section>
      )}

      {top.length > 0 && seo.block("top") && (
      <section className="mx-auto max-w-[1720px] px-4 sm:px-6 pb-10 lg:px-8 xl:px-12">
        <h2 className="text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{seo.manual.topHeading || seo.tpl.topHeading || `Top ${heading}`}</h2>
        <ol className="mt-5 grid gap-3 md:grid-cols-2">
          {top.map((s: School, i: number) => (
            <li key={s.id}>
              <Link href={schoolPath(s)} className="flex items-center gap-4 rounded-2xl border border-[#E1E7EE] bg-white p-4 transition hover:border-[#0795DC] hover:shadow-md">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E1F1FA] text-sm font-extrabold text-[#0A5C91]">{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-extrabold text-[#0B2A47]">{s.name}</span>
                  <span className="block truncate text-sm text-[#707E8F]">{s.area}, {pretty(s.city)} · {BOARD_LABEL[s.board] ?? s.board}{s.fee ? ` · from ${formatFee(s.fee)}` : ""}</span>
                </span>
                {Number(s.rating || 0) > 0 && (
                  <span className="flex shrink-0 items-center gap-1 text-sm font-extrabold text-[#C8104F]"><Icon name="star" filled className="h-4 w-4" />{Number(s.rating || 0).toFixed(1)}</span>
                )}
              </Link>
            </li>
          ))}
        </ol>
      </section>
      )}

      {seo.block("reviews") && (
        <LocationReviews place={P} type={typeKey} schools={list} heading={seo.manual.reviewsHeading || seo.tpl.reviewsHeading || undefined} />
      )}

      {faqs.length > 0 && seo.block("faqs") && (
        <section className="mx-auto max-w-4xl px-5 pb-12 lg:px-8">
          <h2 className="mb-6 text-2xl font-extrabold text-[#0B2A47] sm:text-3xl">{seo.manual.faqHeading || seo.tpl.faqHeading || `FAQs about ${heading}`}</h2>
          <FaqList faqs={faqs} />
        </section>
      )}
      </>)}

      {list.length > 0 && seo.block("sections") && (
        <section className="mx-auto max-w-[1240px] px-4 pb-12 pt-2 sm:px-6">
          <ScopeSections
            schools={schools}
            scope={{ type: typeKey, place: { kind: place.kind, name: place.name } }}
            showTotal={false}
            cfg={{ visible: seo.section, heading: seo.sectionHeading, intro: seo.sectionIntro }}
          />
        </section>
      )}

      <Suspense fallback={null}>
        <ListingEditorialBlock
          variant="bottom"
          category={typeKey === "Day School" || typeKey === "Play School" ? "day" : "boarding"}
          locationTitle={P}
          stateTitle={place.kind === "state" ? P : ""}
          cityName={place.kind === "city" ? P : ""}
          isAllIndia={false}
        />
      </Suspense>
      <RelatedLinks schools={schools} initial={{ kind: place.kind, name: place.name }} />
      <Footer />
    </main>
  );
}