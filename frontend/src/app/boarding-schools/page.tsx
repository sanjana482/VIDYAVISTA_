import FacetPage, { facetMetadata } from "../components/FacetPage";

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const generateMetadata = () =>
  facetMetadata({ typeKey: "Boarding School", placeSlug: "india" });

export default function BoardingSchoolsHubPage() {
  return <FacetPage typeKey="Boarding School" placeSlug="india" />;
}
