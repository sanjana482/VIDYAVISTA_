import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "../../../../components/Navbar";
import Footer from "../../../../components/Footer";
import AffiliatedResultsClient from "../../../../components/AffiliatedResultsClient";
import {
  fetchBoardBoardingSchools,
  getBoardMeta,
  matchSchoolsByLocation,
  normalizeScope,
  schoolProfileHref,
} from "../../../../lib/boardingExplorer";
import { abs, jsonLd } from "../../../../lib/seo";

type Props = {
  params: { board: string; scope: string; location: string };
};

export const revalidate = 300;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const board = getBoardMeta(params.board);
  const scope = normalizeScope(params.scope);
  if (!board || !scope) {
    return { title: "Page not found", robots: { index: false } };
  }
  const allSchools = await fetchBoardBoardingSchools(board.slug);
  const { locationName, schools } = matchSchoolsByLocation(
    allSchools,
    scope,
    params.location
  );
  const path = `/affilated/${board.slug}/${scope}/${params.location}`;
  const title = `Top ${board.label} Boarding Schools in ${locationName} | VidyaVista`;
  const description =
    schools.length > 0
      ? `Compare ${schools.length} ${board.label} boarding schools in ${locationName}. Check annual fees, ratings, grades, and campus details on VidyaVista.`
      : `Explore top ${board.label} boarding schools in ${locationName}. Compare annual fees, ratings, and campus details on VidyaVista.`;
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      type: "website",
    },
  };
}

export default async function AffiliatedLocationPage({ params }: Props) {
  const board = getBoardMeta(params.board);
  const scope = normalizeScope(params.scope);
  if (!board || !scope) notFound();

  const allSchools = await fetchBoardBoardingSchools(board.slug);
  const { locationName, schools } = matchSchoolsByLocation(
    allSchools,
    scope,
    params.location
  );
  const scopeLabel = scope === "state" ? "State Wise" : "City Wise";
  const pageUrl = abs(`/affilated/${board.slug}/${scope}/${params.location}`);

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
        {
          "@type": "ListItem",
          position: 2,
          name: `${scopeLabel} ${board.label} Boarding Schools`,
          item: abs(`/affilated/${board.slug}/${scope}`),
        },
        {
          "@type": "ListItem",
          position: 3,
          name: locationName,
          item: pageUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `${board.label} Boarding Schools in ${locationName}`,
      numberOfItems: schools.length,
      itemListElement: schools.slice(0, 50).map((s, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: s.name,
        url: abs(schoolProfileHref(s)),
      })),
    },
  ];

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(schema) }}
      />
      <Navbar />
      <AffiliatedResultsClient
        board={board}
        scope={scope}
        locationName={locationName}
        schools={schools}
      />
      <Footer />
    </>
  );
}
