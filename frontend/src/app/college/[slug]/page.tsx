import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import CollegeProfileClient from "../../components/CollegeProfileClient";
import { fetchCollegeBySlug } from "../../lib/collegesApi";
import { abs, jsonLd } from "../../lib/seo";

type Props = {
  params: { slug: string };
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const college = await fetchCollegeBySlug(params.slug);
  if (!college) return { title: "College Not Found | VidyaVista", robots: { index: false } };
  const loc = [college.city, college.state].filter(Boolean).join(", ");
  const title = college.seo_title || `${college.name}${loc ? `, ${loc}` : ""} – Fees, Courses, Cutoffs & Placements | VidyaVista`;
  const description =
    college.seo_description ||
    college.short_description ||
    `Explore ${college.name}${loc ? ` in ${loc}` : ""}: courses, fees, cutoffs, placements and admission process on VidyaVista.`;
  return {
    title,
    description,
    alternates: { canonical: `/college/${college.slug}` },
    openGraph: { title, description, url: `/college/${college.slug}`, type: "website" },
  };
}

export default async function CollegeProfilePage({ params }: Props) {
  const college = await fetchCollegeBySlug(params.slug);
  if (!college) notFound();
  const primarySec = (college.sections || [])[0] === "management" ? "Management" : "Engineering";
  const schema = [
    {
      "@context": "https://schema.org",
      "@type": "CollegeOrUniversity",
      name: college.name,
      url: abs(`/college/${college.slug}`),
      address: {
        "@type": "PostalAddress",
        addressLocality: college.city,
        addressRegion: college.state,
        addressCountry: "IN",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
        { "@type": "ListItem", position: 2, name: `${primarySec} Colleges`, item: abs(`/schools?type=${primarySec}`) },
        { "@type": "ListItem", position: 3, name: college.name, item: abs(`/college/${college.slug}`) },
      ],
    },
  ];
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <Navbar />
      <CollegeProfileClient college={college} />
      <Footer />
    </>
  );
}
