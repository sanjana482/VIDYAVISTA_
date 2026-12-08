import type { Metadata } from "next";
import { fetchCMSPage } from "../lib/cmsApi";
import CMSPageLayout from "../components/CMSPageLayout";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await fetchCMSPage("privacy-policy");
  const title = cms?.meta_title || cms?.title || "Privacy Policy | VidyaVista";
  const description =
    cms?.meta_description ||
    "Learn how VidyaVista collects, uses, and protects your personal data under India's DPDP Act 2023.";
  const canonical = cms?.canonical_url || "/privacy-policy";
  return {
    title: cms?.meta_title ? { absolute: title } : title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

export default async function Page() {
  const cms = await fetchCMSPage("privacy-policy");
  return <CMSPageLayout page={cms} defaultBadge="Legal & DPDP Act 2023" />;
}
