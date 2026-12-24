import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import HigherEdListingPanel from "../components/HigherEdListingPanel";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Top Management Colleges in India (MBA / PGDM) 2027-28 | VidyaVista",
  description:
    "Explore premier MBA and PGDM management colleges across India by CAT/MAT/XAT cutoffs, annual fees, median CTC, and corporate recruiters on VidyaVista.",
  alternates: { canonical: "/management-colleges" },
};

export default function ManagementCollegesPage() {
  return (
    <>
      <Navbar />
      <Suspense fallback={null}>
        <HigherEdListingPanel initialSection="management" />
      </Suspense>
      <Footer />
    </>
  );
}
