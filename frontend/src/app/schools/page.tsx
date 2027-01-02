import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "../components/Navbar";
import SchoolsHero from "../components/SchoolsHero";
import SchoolListing from "../components/SchoolListing";
import UnifiedSchoolsShell from "../components/UnifiedSchoolsShell";
import SchoolSkeletonCard from "../components/SchoolSkeletonCard";
import ListingBelowSeo from "../components/ListingBelowSeo";
import ListingHelplineBar from "../components/ListingHelplineBar";
import RelatedLinks from "../components/RelatedLinks";
import Footer from "../components/Footer";
import Link from "next/link";
import { citiesOf, type School } from "../data/schools";
import { fetchAllSchoolsSafe } from "../lib/schoolsApi";
import { listingFaqs } from "../data/faqs";
import { abs, cityPath, jsonLd, schoolPath } from "../lib/seo";
import { pretty } from "../lib/places";
import ShowMore from "../components/ShowMore";
import { getLegacyVidyaVistaSeo } from "../data/legacyVidyaVistaSeo";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: { seoPath?: string; type?: string; state?: string; city?: string };
}): Promise<Metadata> {
  const sp = searchParams || {};
  let seoPath = sp.seoPath || "";
  if (!seoPath && sp.type && (sp.state || sp.city)) {
    const t = sp.type.toLowerCase();
    const loc = (sp.city || sp.state || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    if (t.includes("engineering") && loc) seoPath = `/engineering-college-in-${loc}`;
    else if (t.includes("management") && loc) seoPath = `/management-college-in-${loc}`;
  }
  const legacy = getLegacyVidyaVistaSeo(seoPath);
  if (legacy) {
    return {
      title: { absolute: legacy.title },
      description: legacy.description,
      ...(legacy.keywords ? { keywords: legacy.keywords } : {}),
      alternates: { canonical: legacy.canonicalPath },
      openGraph: { title: legacy.title, description: legacy.description, url: legacy.canonicalPath, type: "website" },
    };
  }
  return {
    title: "Best Schools & Colleges in India 2027-28 – Fees, Reviews & Admissions | VidyaVista",
    description:
      "Compare CBSE, ICSE, IB, Cambridge, State Board schools, plus Engineering and Management colleges across India by fees, facilities, cutoffs and reviews on VidyaVista.",
    keywords: [
      "best schools in India 2027-28",
      "boarding schools in India",
      "day schools in India",
      "engineering colleges in India",
      "management colleges in India",
      "CBSE ICSE IB schools",
      "VidyaVista",
    ],
    alternates: { canonical: "/schools" },
    openGraph: {
      title: "Best Schools in India 2027-28",
      description: "Compare fees, boards, facilities and parent reviews of day and boarding schools across India.",
      url: "/schools",
      type: "website",
    },
  };
}

export const dynamic = "force-dynamic";

const listingSchema = (schools: School[]) => [
  {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Best Schools in India 2027-28",
    numberOfItems: schools.length,
    itemListElement: schools.slice(0, 50).map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: abs(schoolPath(s)),
      name: s.name,
    })),
  },
  {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
      { "@type": "ListItem", position: 2, name: "Schools", item: abs("/schools") },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: listingFaqs.map(([q, a]) => ({
      "@type": "Question",
      name: q,
      acceptedAnswer: { "@type": "Answer", text: a },
    })),
  },
];

export default async function Schools({
  searchParams,
}: {
  searchParams?: { type?: string; state?: string; city?: string; seoPath?: string };
}) {
  const schools = await fetchAllSchoolsSafe();
  const CITIES = citiesOf(schools);

  const schoolsFooter = (
    <>
      <Suspense fallback={null}>
        <ListingBelowSeo schools={schools} />
      </Suspense>
      <RelatedLinks schools={schools} />
      <nav aria-label="Browse schools by city" className="mx-auto max-w-[1720px] px-4 sm:px-6 pb-10 lg:px-8 xl:px-12">
        <h2 className="text-xl font-extrabold text-[#0B2A47]">Browse schools by city</h2>
        <ShowMore className="mt-4 flex flex-wrap gap-3" initial={24} step={24}>
          {CITIES.map((c) => (
            <li key={c}>
              <Link
                href={cityPath(c)}
                className="rounded-full border border-[#D6DDE5] bg-white px-4 py-2 text-sm font-semibold text-[#0A5C91] hover:border-[#0795DC]"
              >
                Schools in {pretty(c)}
              </Link>
            </li>
          ))}
        </ShowMore>
      </nav>
      <Suspense fallback={null}>
        <ListingHelplineBar />
      </Suspense>
    </>
  );

  return (
    <main data-page="listing" className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(listingSchema(schools)) }} />
      <Navbar />
      <Suspense
        fallback={
          <div className="mx-auto max-w-[1720px] px-4 sm:px-6 py-10 space-y-5 lg:px-8 xl:px-12">
            {Array.from({ length: 4 }).map((_, i) => (
              <SchoolSkeletonCard key={i} />
            ))}
          </div>
        }
      >
        <UnifiedSchoolsShell
          schoolsFooter={schoolsFooter}
          initialType={searchParams?.type}
          initialState={searchParams?.state}
          initialCity={searchParams?.city}
        >
          <SchoolsHero schools={schools} />
          <SchoolListing schools={schools} />
        </UnifiedSchoolsShell>
      </Suspense>
      <Footer />
    </main>
  );
}
