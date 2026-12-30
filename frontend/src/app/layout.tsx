import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SITE_NAME, SITE_URL, abs, jsonLd } from "./lib/seo";
import CounsellorModal from "./components/CounsellorModal";
import DynamicPalette from "./components/DynamicPalette";
import RouteLoader from "./components/RouteLoader";
import { fetchCMSPage } from "./lib/cmsApi";
import { resolveSiteSettings } from "./lib/siteSettings";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export async function generateViewport(): Promise<Viewport> {
  const cms = await fetchCMSPage("site-settings").catch(() => null);
  const { siteIdentity } = resolveSiteSettings(cms);
  return {
    width: "device-width",
    initialScale: 1,
    themeColor: siteIdentity.themeColor || "#0A5C91",
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const cms = await fetchCMSPage("site-settings").catch(() => null);
  const { siteIdentity } = resolveSiteSettings(cms);
  const siteName = siteIdentity.siteName || SITE_NAME;
  const ver = siteIdentity.faviconVersion || "1";
  const favUrl = siteIdentity.favicon ? `${siteIdentity.favicon}${siteIdentity.favicon.includes("?") ? "&" : "?"}v=${ver}` : undefined;
  const appleUrl = siteIdentity.appleIcon || favUrl;
  const ogImg = siteIdentity.ogImage || "/logo.png";

  return {
    metadataBase: new URL(SITE_URL),
    title: {
      default: `${siteName} | Find the Best Day & Boarding Schools in India`,
      template: `%s | ${siteName}`,
    },
    description:
      "Discover, compare and choose the right school for your child. Explore day, boarding and day-cum-boarding schools across India by fees, board, facilities and parent reviews.",
    applicationName: siteName,
    ...(favUrl || appleUrl
      ? {
          icons: {
            ...(favUrl ? { icon: favUrl, shortcut: favUrl } : {}),
            ...(appleUrl ? { apple: appleUrl } : {}),
          },
        }
      : {}),
    keywords: [
      "best schools in India",
      "boarding schools in India",
      "day schools",
      "CBSE schools",
      "ICSE schools",
      "IB schools",
      "school fees",
      "school admission 2027-28",
    ],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName,
      locale: "en_IN",
      url: "/",
      title: `${siteName} | Find the Best Day & Boarding Schools in India`,
      description:
        "Compare school fees, boards, facilities and reviews. Find the right day or boarding school for your child.",
      images: [{ url: ogImg, alt: siteName }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${siteName} | Find the Best Day & Boarding Schools in India`,
      description: `Compare school fees, boards, facilities and reviews on ${siteName}.`,
      images: [ogImg],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
    },
  };
}

const siteSchema = [
  {
    "@context": "https://schema.org",
    "@type": ["Organization", "EducationalOrganization"],
    "@id": abs("/#organization"),
    name: SITE_NAME,
    url: SITE_URL,
    logo: {
      "@type": "ImageObject",
      url: abs("/logo.png"),
    },
    description:
      "VidyaVista is India's verified directory to compare Day Schools, Boarding Schools, Engineering Colleges, and Management Institutes by fees, boards, cutoffs, facilities, and parent reviews.",
    areaServed: { "@type": "Country", name: "India" },
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: "+91-88289-12891",
        contactType: "admissions",
        areaServed: "IN",
        availableLanguage: ["English", "Hindi"],
      },
    ],
  },
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": abs("/#website"),
    url: SITE_URL,
    name: SITE_NAME,
    inLanguage: "en-IN",
    publisher: { "@id": abs("/#organization") },
    potentialAction: {
      "@type": "SearchAction",
      target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/schools?q={search_term_string}` },
      "query-input": "required name=search_term_string",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": abs("/#navigation"),
    name: "VidyaVista Main Navigation",
    itemListElement: [
      { "@type": "SiteNavigationElement", position: 1, name: "Boarding Schools in India", url: abs("/boarding-schools/india") },
      { "@type": "SiteNavigationElement", position: 2, name: "Day Schools in India", url: abs("/schools?type=Day+School") },
      { "@type": "SiteNavigationElement", position: 3, name: "Engineering Colleges in India", url: abs("/schools?type=Engineering") },
      { "@type": "SiteNavigationElement", position: 4, name: "Management Colleges in India", url: abs("/schools?type=Management") },
      { "@type": "SiteNavigationElement", position: 5, name: "Compare Schools", url: abs("/compare") },
      { "@type": "SiteNavigationElement", position: 6, name: "Admission Blog & Guides", url: abs("/blog") },
    ],
  },
];

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,500;0,9..144,650;0,9..144,750;1,9..144,560&family=Outfit:wght@400;500;600;700;800&family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700;12..96,800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(siteSchema) }}
        />
        <DynamicPalette />
        <RouteLoader />
        {children}
        <CounsellorModal />
      </body>
    </html>
  );
}
