import FacetPage, { facetMetadata } from "../components/FacetPage";

export const revalidate = 86400;

export const generateMetadata = () =>
  facetMetadata({ typeKey: "Boarding School", placeSlug: "india" });

export default function BoardingSchoolsHubPage() {
  return <FacetPage typeKey="Boarding School" placeSlug="india" />;
}
