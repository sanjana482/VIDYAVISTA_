import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "../../../components/Navbar";
import Footer from "../../../components/Footer";
import AffiliatedDirectoryClient from "../../../components/AffiliatedDirectoryClient";
import {
  buildDirectoryItems,
  fetchBoardBoardingSchools,
  getBoardMeta,
  normalizeScope,
  schoolsListingHref,
} from "../../../lib/boardingExplorer";
import { abs, jsonLd } from "../../../lib/seo";
import { getLegacyVidyaVistaSeo } from "../../../data/legacyVidyaVistaSeo";

type Props = {
  params: { board: string; scope: string };
};

export const revalidate = 300;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const board = getBoardMeta(params.board);
  const scope = normalizeScope(params.scope);
  if (!board || !scope) {
    return { title: "Page not found", robots: { index: false } };
  }
  const scopeLabel = scope === "state" ? "State Wise" : "City Wise";
  const path = `/affilated/${board.slug}/${scope}`;
  const legacy = getLegacyVidyaVistaSeo(path);
  const title = legacy?.title || `Best ${board.label} Boarding Schools in India (${scopeLabel}) 2027-28 | VidyaVista`;
  const description =
    legacy?.description ||
    `Explore verified ${board.label} affiliated boarding schools across India organized ${scopeLabel.toLowerCase()}. Compare 2027-28 annual fees, ratings, campus facilities, and admission details on VidyaVista.`;
  const keywords = legacy?.keywords || [
    `${board.label} boarding schools in India`,
    `best ${board.label} schools ${scopeLabel.toLowerCase()}`,
    `${board.label} residential schools 2027-28`,
    `${board.label} boarding school fees`,
    `top ${board.label} schools India`,
    "VidyaVista",
  ];
  return {
    title: { absolute: title },
    description,
    keywords,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: path,
      type: "website",
    },
  };
}

export default async function AffiliatedScopePage({ params }: Props) {
  const board = getBoardMeta(params.board);
  const scope = normalizeScope(params.scope);
  if (!board || !scope) notFound();

  const schools = await fetchBoardBoardingSchools(board.slug);
  const items = buildDirectoryItems(schools, scope);
  const scopeLabel = scope === "state" ? "State Wise" : "City Wise";
  const pageUrl = abs(`/affilated/${board.slug}/${scope}`);

  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
        {
          "@type": "ListItem",
          position: 2,
          name: `${board.label} Boarding Schools`,
          item: abs(schoolsListingHref(board, scope)),
        },
        {
          "@type": "ListItem",
          position: 3,
          name: `${scopeLabel} ${board.label} Boarding Schools`,
          item: pageUrl,
        },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: `${scopeLabel} ${board.label} Boarding Schools in India`,
      numberOfItems: items.length,
      itemListElement: items.slice(0, 50).map((it, idx) => ({
        "@type": "ListItem",
        position: idx + 1,
        name: `${board.label} Boarding Schools in ${it.name}`,
        url: abs(schoolsListingHref(board, scope, it.name)),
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
      <AffiliatedDirectoryClient
        board={board}
        scope={scope}
        items={items}
        totalSchools={schools.length}
      />
      <Footer />
    </>
  );
}
