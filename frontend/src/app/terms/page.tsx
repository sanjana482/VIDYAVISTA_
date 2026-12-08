import type { Metadata } from "next";
import { fetchCMSPage } from "../lib/cmsApi";
import CMSPageLayout from "../components/CMSPageLayout";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await fetchCMSPage("terms");
  const title = cms?.meta_title || cms?.title || "Terms & Conditions | VidyaVista";
  const description =
    cms?.meta_description ||
    "Terms of use, disclaimers, and responsibilities for parents and schools on VidyaVista.";
  const canonical = cms?.canonical_url || "/terms";
  return {
    title: cms?.meta_title ? { absolute: title } : title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

export default async function Page() {
  const cms = await fetchCMSPage("terms");
  return <CMSPageLayout page={cms} defaultBadge="Terms of Use" />;
}
