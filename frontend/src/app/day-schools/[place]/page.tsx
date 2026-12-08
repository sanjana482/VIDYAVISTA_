import TypePlacePage, { typePlaceMetadata } from "../../components/TypePlacePage";
import FacetPage, { facetMetadata } from "../../components/FacetPage";

type Props = { params: { place: string } };

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export const generateMetadata = ({ params }: Props) =>
  params.place === "india"
    ? facetMetadata({ typeKey: "Day School", placeSlug: "india" })
    : typePlaceMetadata("Day School", params.place);

export default function Page({ params }: Props) {
  if (params.place === "india") return <FacetPage typeKey="Day School" placeSlug="india" />;
  return <TypePlacePage typeKey="Day School" slug={params.place} />;
}
