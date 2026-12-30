import type { Metadata } from "next";
import SchoolProfileView, { schoolMetadata } from "./SchoolProfileView";

type Props = {
  params: { id: string };
  searchParams?: { fromPrefix?: string };
};

export const revalidate = 120;

export async function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return schoolMetadata(params.id);
}

export default async function SchoolProfile({ params, searchParams }: Props) {
  return SchoolProfileView({ param: params.id, fromPrefix: searchParams?.fromPrefix });
}
