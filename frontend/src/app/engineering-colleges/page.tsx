import type { Metadata } from "next";
import { Suspense } from "react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import HigherEdListingPanel from "../components/HigherEdListingPanel";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export const metadata: Metadata = {
  title: "Top Engineering Colleges in India 2027-28 | VidyaVista",
  description:
    "Compare top B.Tech and M.Tech engineering colleges across India by JEE Main / state CET cutoffs, annual fees, placements, and ratings on VidyaVista.",
  alternates: { canonical: "/engineering-colleges" },
};

export default function EngineeringCollegesPage() {
  return (
    <>
      <Navbar />
      <Suspense fallback={null}>
        <HigherEdListingPanel initialSection="engineering" />
      </Suspense>
      <Footer />
    </>
  );
}
