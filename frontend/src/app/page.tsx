import type { Metadata } from "next";
import Navbar from "./components/Navbar";
import Hero from "./components/Hero";
import Categories from "./components/Categories";
import { FinderProvider } from "./components/home/FinderProvider";
import BrowseSections from "./components/home/BrowseSections";
import FeaturedSchools from "./components/FeaturedSchools";
import FeaturedTicker, { type FeaturedTickerConfig } from "./components/FeaturedTicker";
import ParentDesk from "./components/ParentDesk";
import HighestRatedSchools from "./components/HighestRatedSchools";
import PopularLocations from "./components/PopularLocations";
import ParentVoices from "./components/ParentVoices";
import BoardCards from "./components/BoardCards";
import SchoolGuidance from "./components/SchoolGuidance";
import RecommendedSchools from "./components/RecommendedSchools";
import BlogSection from "./components/home/BlogSection";
import ForSchoolsBand from "./components/ForSchoolsBand";
import HomeEditorialSection from "./components/HomeEditorialSection";
import FAQ from "./components/FAQ";
import Footer from "./components/Footer";
import Reveal from "./components/Reveal";
import { abs, jsonLd, schoolPath } from "./lib/seo";
import { homeFaqs } from "./data/faqs";
import { fetchAllSchoolsSafe } from "./lib/schoolsApi";
import { fetchPosts } from "./lib/blogApi";
import { fetchCMSPage } from "./lib/cmsApi";
import { resolveHomepageConfig } from "./lib/homepageConfig";
import { getLegacyVidyaVistaSeo } from "./data/legacyVidyaVistaSeo";

// Always render fresh homepage SEO, content, card images, FAQs, and featured schools
export const dynamic = "force-dynamic";
export const revalidate = 0;

const DEFAULT_HOME_TITLE =
  "VidyaVista | Best Day Schools, Boarding Schools, Engineering & Management Colleges in India (2027-28)";
const DEFAULT_HOME_DESC =
  "Discover and compare verified Day Schools, Boarding Schools, Engineering Colleges & Management Institutes across India. Check 2027-28 fees, boards, cutoffs, placements, and parent reviews on VidyaVista.";
const DEFAULT_HOME_KEYWORDS = [
  "VidyaVista",
  "best schools in India 2027-28",
  "boarding schools in India",
  "day schools in India",
  "CBSE schools",
  "ICSE schools",
  "IB schools",
  "IGCSE schools",
  "top engineering colleges in India",
  "top management colleges in India",
  "MBA PGDM colleges India",
  "school admission 2027-28",
];

export async function generateMetadata(): Promise<Metadata> {
  const cms = await fetchCMSPage("homepage").catch(() => null);
  const cfg = resolveHomepageConfig(cms);
  const legacy = getLegacyVidyaVistaSeo("/");
  const title = legacy?.title || cfg.seo?.title?.trim() || cms?.meta_title?.trim() || DEFAULT_HOME_TITLE;
  const description = legacy?.description || cfg.seo?.description?.trim() || cms?.meta_description?.trim() || DEFAULT_HOME_DESC;
  const ogImage = cfg.seo?.ogImage?.trim();
  return {
    title: { absolute: title },
    description,
    keywords: legacy?.keywords ? legacy.keywords : DEFAULT_HOME_KEYWORDS,
    alternates: { canonical: "/" },
    openGraph: {
      title,
      description,
      url: "/",
      type: "website",
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
  };
}

export default async function Home() {
  const [rawSchools, { posts }, homepageCms] = await Promise.all([
    fetchAllSchoolsSafe(),
    fetchPosts(4),
    fetchCMSPage("homepage").catch(() => null),
  ]);

  // Strip heavy detail-only fields (about, faqs, gallery, feeSlabs, profile, reviews) so homepage HTML stays < 2.5 MB
  const schools = rawSchools.map((s) => ({
    id: s.id,
    name: s.name,
    area: s.area,
    city: s.city,
    state: s.state,
    board: s.board,
    grades: s.grades,
    type: s.type,
    gender: s.gender,
    rating: s.rating,
    reviews: s.reviews,
    fee: s.fee,
    feeMin: s.feeMin,
    feeMax: s.feeMax,
    facilities: [],
    photos: s.photos,
    topRated: s.topRated,
    phone: s.phone,
    image: s.image,
    logo: s.logo,
    slug: s.slug,
    isFeatured: s.isFeatured,
    isRecommended: s.isRecommended,
    verified: s.verified,
    admissionStatus: s.admissionStatus,
    views: s.views,
  }));

  const cfg = resolveHomepageConfig(homepageCms);

  // Per-section slim slices so Next.js doesn't serialize 6,744 full objects multiple times (> 2.5MB)
  const featuredIds = new Set(cfg.featuredSchools?.schoolIds || []);
  const recIds = new Set(cfg.recommendedSchools?.schoolIds || []);
  const featuredSchools = schools.filter((s) => s.isFeatured || featuredIds.has(s.id));
  const highestRatedSchools = [...schools]
    .filter((s) => Number(s.rating || 0) >= 4)
    .sort((a, b) => Number(b.rating || 0) - Number(a.rating || 0))
    .slice(0, 60);
  const recMatches = schools.filter((s) => s.isRecommended || recIds.has(s.id));
  const recommendedSchools = (recMatches.length > 0 ? recMatches : schools).slice(0, 60);
  const parentVoiceSchools = schools.filter((s) => s.reviews > 0).slice(0, 40);
  const boardSummaryList = schools.map((s) => ({ type: s.type, board: s.board }));

  const faqItems =
    cfg.faqs && cfg.faqs.length > 0
      ? cfg.faqs.map((f) => ({ question: f.q, answer: f.a }))
      : homeFaqs;

  return (
    <main className="min-h-screen bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd([
            {
              "@context": "https://schema.org",
              "@type": "Organization",
              name: "VidyaVista",
              url: "https://www.vidyavista.com",
              logo: "https://www.vidyavista.com/logo.png",
              contactPoint: {
                "@type": "ContactPoint",
                telephone: "+91-88289-12891",
                contactType: "admissions",
                areaServed: "IN",
                availableLanguage: ["English", "Hindi"],
              },
            },
            {
              "@context": "https://schema.org",
              "@type": "WebSite",
              name: "VidyaVista",
              url: "https://www.vidyavista.com",
              potentialAction: {
                "@type": "SearchAction",
                target: "https://www.vidyavista.com/schools?q={search_term_string}",
                "query-input": "required name=search_term_string",
              },
            },
            {
              "@context": "https://schema.org",
              "@type": "CollectionPage",
              "@id": abs("/#webpage"),
              url: abs("/"),
              name: DEFAULT_HOME_TITLE,
              description: DEFAULT_HOME_DESC,
              inLanguage: "en-IN",
              isPartOf: { "@id": abs("/#website") },
              about: [
                { "@type": "Thing", name: "Boarding Schools in India" },
                { "@type": "Thing", name: "Day Schools in India" },
                { "@type": "Thing", name: "Engineering Colleges in India" },
                { "@type": "Thing", name: "Management Colleges in India" },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: abs("/") },
              ],
            },
            {
              "@context": "https://schema.org",
              "@type": "ItemList",
              name: "Featured Schools in India on VidyaVista",
              numberOfItems: Math.min(schools.length, 12),
              itemListElement: schools.slice(0, 12).map((s, idx) => ({
                "@type": "ListItem",
                position: idx + 1,
                name: s.name,
                url: abs(schoolPath(s)),
              })),
            },
            {
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: faqItems.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: { "@type": "Answer", text: f.answer },
              })),
            },
          ]),
        }}
      />
      {/* 1. Navbar */}
      <Navbar config={cfg.navbar} />

      {/* 2. Hero: Find the School That Feels Right + Integrated Image 2 Search Bar */}
      <Hero
        schools={schools}
        heroConfig={cfg.hero}
        statsConfig={cfg.heroStats}
        searchConfig={cfg.searchCard}
        tickerConfig={{ ...cfg.ticker, visible: false } as typeof cfg.ticker}
      />

      {/* 2b. Featured Schools scrolling ticker (style/speed set in admin) */}
      <FeaturedTicker
        allSchools={featuredSchools}
        config={(cfg as { featuredTicker?: FeaturedTickerConfig }).featuredTicker}
        sectionPickerIds={cfg.featuredSchools?.schoolIds || []}
      />
      {/* 3. Explore Schools Your Way (Image 3) */}
      <Reveal>
        <Categories config={cfg.findYourFit} />
      </Reveal>


      {/* 4. Which school fits your child? (Browse by location/type + Jump to Gender/Fees/Board/Area) */}
      <FinderProvider schools={schools}>
        <BrowseSections config={cfg.cityPicker} />
      </FinderProvider>

      {/* 5. Featured Schools (Filtered by cookie type & city, or manual admin selection) */}
      <Reveal>
        <FeaturedSchools allSchools={featuredSchools} config={cfg.featuredSchools} />
      </Reveal>

      {/* 6. Three checks before you fill a form */}
      <Reveal>
        <ParentDesk config={cfg.parentDesk} />
      </Reveal>

      {/* 7. Highest Rated Schools (Filtered by cookie type & city) */}
      <Reveal>
        <HighestRatedSchools allSchools={highestRatedSchools} config={cfg.highestRated} />
      </Reveal>

      {/* 8. Top States for Boarding Schools & Popular Cities for Day Schools */}
      <Reveal>
        <PopularLocations
          topStatesConfig={cfg.topStates}
          popularCitiesConfig={cfg.popularCities}
        />
      </Reveal>

      {/* 9. The same four questions, every city */}
      <Reveal>
        <ParentVoices list={parentVoiceSchools} config={cfg.howFamiliesDecide} />
      </Reveal>

      {/* 10. Find schools by board */}
      <Reveal>
        <BoardCards list={boardSummaryList} config={cfg.boards} />
      </Reveal>

      {/* 11. A simpler path to the right school & Talk to a school counsellor, free */}
      <Reveal>
        <SchoolGuidance
          journeyConfig={cfg.admissionJourney}
          formConfig={cfg.counsellingForm}
        />
      </Reveal>

      {/* 12. Recommended Schools */}
      <Reveal>
        <RecommendedSchools allSchools={recommendedSchools} config={cfg.recommendedSchools} />
      </Reveal>

      {/* 13. Read before you shortlist (Blog) */}
      <BlogSection posts={posts} config={cfg.parentGuides} />

      {/* 14. Partner / For Schools Band */}
      <ForSchoolsBand config={cfg.forSchoolsCta} />

      {/* 14b. Homepage Editorial Guide */}
      <Reveal>
        <HomeEditorialSection config={cfg.homeEditorial} />
      </Reveal>

      {/* 15. FAQs */}
      <Reveal>
        <FAQ items={faqItems} config={cfg.faqSection} />
      </Reveal>

      {/* 16. Footer */}
      <Footer featuresConfig={cfg.featuresStrip} footerConfig={cfg.footer} />
    </main>
  );
}
