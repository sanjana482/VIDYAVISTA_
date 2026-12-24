import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "../components/Navbar";
import SchoolsHero from "../components/SchoolsHero";
import SchoolListing from "../components/SchoolListing";
import UnifiedSchoolsShell from "../components/UnifiedSchoolsShell";
import SchoolSkeletonCard from "../components/SchoolSkeletonCard";
import FeaturedSpotlight from "../components/FeaturedSpotlight";

import ParentGuide from "../components/ParentGuide";
import ListingBelowSeo from "../components/ListingBelowSeo";
import ListingHelplineBar from "../components/ListingHelplineBar";
import SchoolsFAQ from "../components/SchoolsFAQ";
import RelatedLinks from "../components/RelatedLinks";
import Footer from "../components/Footer";
import Link from "next/link";
import { redirect } from "next/navigation";
import { citiesOf, type School } from "../data/schools";
import { fetchAllSchoolsSafe } from "../lib/schoolsApi";
import { listingFaqs } from "../data/faqs";
import { abs, cityPath, jsonLd, schoolPath } from "../lib/seo";
import { pretty } from "../lib/places";
import ShowMore from "../components/ShowMore";


export const metadata: Metadata = {
  title: "Best Schools in India 2027-28",
  description:
    "Compare CBSE, ICSE, IB, Cambridge and State Board schools across major Indian cities by fees, facilities and parent reviews on VidyaVista.",
  // filters (?city=, ?type=) are all the same page for Google -> one canonical URL
  alternates: { canonical: "/schools" },
  openGraph: {
    title: "Best Schools in India 2027-28",
    description: "Compare fees, boards, facilities and parent reviews of day and boarding schools across India.",
    url: "/schools",
    type: "website",
  },
};

// re-built every hour so schools added in /admin show up without a redeploy
export const revalidate = 86400; // 24 hours (prevents Vercel ISR write quota burn)


const listingSchema = (schools: School[]) => [
  {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Best Schools in India 2027-28",
    numberOfItems: schools.length,
    itemListElement: schools.map((s, i) => ({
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


export default async function Schools({ searchParams }: { searchParams?: Record<string, string | string[] | undefined> }) {
  const schools = await fetchAllSchoolsSafe();
  const CITIES = citiesOf(schools);
  return (
    <main data-page="listing" className="min-h-screen bg-white">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(listingSchema(schools)) }} />
      <Navbar />
      <Suspense fallback={
        <div className="mx-auto max-w-[1720px] px-4 sm:px-6 py-10 space-y-5 lg:px-8 xl:px-12">
          {Array.from({ length: 4 }).map((_, i) => <SchoolSkeletonCard key={i} />)}
        </div>
      }>
        <UnifiedSchoolsShell>
        <SchoolsHero schools={schools} />
        <SchoolListing schools={schools} />
            </UnifiedSchoolsShell>
</Suspense>

      {/* links that follow the selected state / city */}
      <RelatedLinks schools={schools} />

      {/* Plain crawlable links (the filtered list above is client-rendered) */}
      <nav aria-label="Browse schools by city" className="mx-auto max-w-[1720px] px-4 sm:px-6 pb-10 lg:px-8 xl:px-12">
        <h2 className="text-xl font-extrabold text-[#0B2A47]">Browse schools by city</h2>
                <ShowMore className="mt-4 flex flex-wrap gap-3" initial={24} step={24}>
          {CITIES.map((c) => (
            <li key={c}>
              <Link href={cityPath(c)} className="rounded-full border border-[#D6DDE5] bg-white px-4 py-2 text-sm font-semibold text-[#0A5C91] hover:border-[#0795DC]">
                Schools in {pretty(c)}
              </Link>
            </li>
          ))}
        </ShowMore>
      </nav>
      <ParentGuide />
      <ListingBelowSeo />
      <Suspense fallback={null}>
        <ListingHelplineBar />
      </Suspense>
      <SchoolsFAQ />
      <Footer />
    </main>
  );
}
