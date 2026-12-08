import type { Metadata } from "next";
import { fetchCMSPage } from "../lib/cmsApi";
import CMSPageLayout from "../components/CMSPageLayout";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata(): Promise<Metadata> {
  const cms = await fetchCMSPage("support");
  const title = cms?.meta_title || cms?.title || "Help & Support Center | VidyaVista";
  const description = cms?.meta_description || "Guides, troubleshooting, and direct assistance for your school admission queries.";
  const canonical = cms?.canonical_url || "/support";
  return {
    title: cms?.meta_title ? { absolute: title } : title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website" },
  };
}

export default async function Page() {
  const [cms, home] = await Promise.all([
    fetchCMSPage("support"),
    fetchCMSPage("homepage").catch(() => null),
  ]);
  const sec = home?.sections && !Array.isArray(home.sections) ? (home.sections as Record<string, any>) : {};
  const support = {
    phone: sec.support_phone || "+91 91723 93083",
    whatsapp: sec.support_whatsapp || "9172393083",
    email: sec.support_email || "hello@vidyavista.in",
  };
  return <CMSPageLayout page={cms} defaultBadge="Parent Helpline" support={support} />;
}
