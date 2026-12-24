import { notFound, redirect } from "next/navigation";
import {
  fetchBoardBoardingSchools,
  getBoardMeta,
  normalizeScope,
  resolveLocationName,
  schoolsListingHref,
} from "../../../../lib/boardingExplorer";

type Props = {
  params: { board: string; scope: string; location: string };
};

export const revalidate = 300;

export default async function AffiliatedLocationRedirectPage({ params }: Props) {
  const board = getBoardMeta(params.board);
  const scope = normalizeScope(params.scope);
  if (!board || !scope) notFound();

  const allSchools = await fetchBoardBoardingSchools(board.slug);
  const locationName = resolveLocationName(allSchools, scope, params.location);
  redirect(schoolsListingHref(board, scope, locationName));
}
