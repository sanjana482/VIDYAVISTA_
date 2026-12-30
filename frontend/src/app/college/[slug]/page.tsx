import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import CollegeProfileClient from "../../components/CollegeProfileClient";
import { collegePath, fetchCollegeBySlug } from "../../lib/collegesApi";
import { buildCollegeFaqs } from "../../lib/collegeFaqs";
import { buildDetailSlug, getCollegeCategoryPrefix } from "../../lib/urlHelpers";
import { abs, jsonLd } from "../../lib/seo";

type Props = {
  params: { slug: string };
  searchParams?: { fromPrefix?: string };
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
    alternates: { canonical: collegePath(college) },
    openGraph: {
      title,
      description,
      url: collegePath(college),
      type: "website",
      ...(college.cover_image_url || college.logo_url
        ? { images: [{ url: college.cover_image_url || college.logo_url || "", alt: college.name }] }
        : {}),
    },
  };
}

export default async function CollegeProfilePage({ params, searchParams }: Props) {
  const college = await fetchCollegeBySlug(params.slug);
  if (!college) notFound();
  const expectedPrefix = getCollegeCategoryPrefix(college.sections);
  const expectedSlug = buildDetailSlug(college);
  if (searchParams?.fromPrefix !== expectedPrefix || params.slug !== expectedSlug) {
    permanentRedirect(collegePath(college));
  }
  const primarySec = (college.sections || [])[0] === "management" ? "Management" : "Engineering";
  const faqs = buildCollegeFaqs(college);
  const loc = [college.city, college.state].filter(Boolean).join(", ");
  const desc =
    college.short_description ||
    college.description ||
    `Explore ${college.name}${loc ? ` in ${loc}` : ""}: courses, annual fees, cutoffs, placements and admission process.`;
  const pageUrl = abs(collegePath(college));
  const ratingVal = Number(college.effective_rating || 0);
  const reviewCnt = Number(college.effective_reviews_count || 0);

  const schema: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "CollegeOrUniversity",
      "@id": pageUrl,
      name: college.name,
      url: pageUrl,
      description: String(desc).slice(0, 300),
      ...(college.cover_image_url || college.logo_url ? { image: college.cover_image_url || college.logo_url } : {}),
      ...(college.established_year ? { foundingDate: String(college.established_year) } : {}),
      telephone: "+91-88289-12891",
      address: {
        "@type": "PostalAddress",
        streetAddress: college.address || college.locality || college.city,
        addressLocality: college.city,
        addressRegion: college.state,
        addressCountry: "IN",
      },
      ...(ratingVal > 0 && reviewCnt > 0
        ? {
            aggregateRating: {
              "@type": "AggregateRating",
              ratingValue: ratingVal,
              reviewCount: reviewCnt,
              bestRating: 5,
            },
          }
        : {}),
      ...(Array.isArray(college.courses) && college.courses.length > 0
        ? {
            hasOfferCatalog: {
              "@type": "OfferCatalog",
              name: `${college.name} Courses`,
              itemListElement: college.courses.slice(0, 12).map((c) => ({
                "@type": "Course",
                name: c.display_name || c.degree,
                ...(c.duration ? { timeRequired: c.duration } : {}),
                provider: { "@type": "CollegeOrUniversity", name: college.name },
              })),
            },
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
        { "@type": "ListItem", position: 2, name: `${primarySec} Colleges`, item: abs(`/schools?type=${primarySec}`) },
        { "@type": "ListItem", position: 3, name: college.name, item: pageUrl },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faqs.map((f) => ({
        "@type": "Question",
        name: f.question,
        acceptedAnswer: { "@type": "Answer", text: f.answer },
      })),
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
