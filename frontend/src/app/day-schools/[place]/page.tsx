import TypePlacePage, { typePlaceMetadata } from "../../components/TypePlacePage";
import FacetPage, { facetMetadata } from "../../components/FacetPage";

type Props = {
  params: { place: string };
  searchParams?: { board?: string; gender?: string; min?: string; max?: string; feeLabel?: string; seoPath?: string };
};

export const revalidate = 300;

export const generateMetadata = ({ params, searchParams }: Props) =>
  params.place === "india"
    ? facetMetadata({ typeKey: "Day School", placeSlug: "india" })
    : typePlaceMetadata("Day School", params.place, searchParams);

export default function Page({ params, searchParams }: Props) {
  if (params.place === "india") return <FacetPage typeKey="Day School" placeSlug="india" />;
  return <TypePlacePage typeKey="Day School" slug={params.place} searchParams={searchParams} />;
}
