"use client";

import Link from "next/link";

type SchoolItem = {
  schoolId?: number;
  slug: string;
  name: string;
  area?: string;
  city?: string;
  state?: string;
  board?: string;
  type?: string;
  rating?: number | string;
  reviews?: number | string;
  fee?: number;
  feeMin?: number;
  image?: string;
};

type Props = {
  schools: SchoolItem[];
  schoolType: "Day" | "Boarding School" | "Play School";
  placeName: string; // e.g. "Rajasthan", "Jaipur", "India"
  showOnlyRated?: boolean; // true = sirf rated/boosted schools; false = saare rated + kam hon toh baaki fill
  minCards?: number;
};

function normalizeType(val?: string) {
  const t = (val || "").toLowerCase().trim();
  if (t.includes("boarding")) return "boarding";
  if (t.includes("play")) return "play";
  return "day";
}

function getTypeLabel(schoolType: Props["schoolType"]) {
  if (schoolType === "Day") return "Day Schools";
  if (schoolType === "Play School") return "Play Schools";
  return "Boarding Schools";
}

export default function TopSchoolsSection({
  schools,
  schoolType,
  placeName,
  showOnlyRated = false,
  minCards = 6,
}: Props) {
  const targetType = normalizeType(schoolType);
  const placeLower = (placeName || "").toLowerCase().trim();
  const isAllIndia = !placeLower || placeLower === "india";

  // 1. Sirf usi type (Day / Boarding / Play) aur usi location ke schools filter karo
  const matchingSchools = schools.filter((s) => {
    const typeMatch = normalizeType(s.type) === targetType;
    if (!typeMatch) return false;
    if (isAllIndia) return true;

    const city = (s.city || "").toLowerCase().trim();
    const state = (s.state || "").toLowerCase().trim();
    return city === placeLower || state === placeLower;
  });

  // 2. Highest rating -> Highest reviews ke hisaab se sort karo
  const sorted = [...matchingSchools].sort((a, b) => {
    const ratingDiff = Number(b.rating || 0) - Number(a.rating || 0);
    if (ratingDiff !== 0) return ratingDiff;

    const reviewDiff = Number(b.reviews || 0) - Number(a.reviews || 0);
    if (reviewDiff !== 0) return reviewDiff;

    return Number(a.schoolId || 0) - Number(b.schoolId || 0);
  });

  // 3. Saare rated/boosted schools pura dikhao (cut nahi honge)
  const ratedSchools = sorted.filter(
    (s) => Number(s.rating || 0) > 0 || Number(s.reviews || 0) > 0
  );

  let finalSchools: SchoolItem[];
  if (showOnlyRated) {
    finalSchools = ratedSchools;
  } else if (ratedSchools.length >= minCards) {
    // Jitne bhi rated schools hain, saare dikhao
    finalSchools = ratedSchools;
  } else {
    // Agar rated schools kam hain (jaise 2), toh unhe top par rakh kar baaki normal schools se fill karo
    finalSchools = sorted.slice(0, minCards);
  }
  finalSchools = finalSchools.slice(0, 10);

  if (!finalSchools.length) return null;

  const headingLabel = getTypeLabel(schoolType);

  return (
    <section className="mt-10 rounded-2xl border border-slate-200 bg-white p-6">
      <div className="mb-5">
        <h2 className="text-xl font-bold text-slate-900">
          Top {headingLabel} in {placeName || "India"}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Explore leading {headingLabel.toLowerCase()} in {placeName || "India"} with fees, boards, and admission details.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {finalSchools.map((school) => {
          const feeVal = school.feeMin || school.fee || 0;
          return (
            <Link
              key={school.slug || school.schoolId}
              href={`/schools/${school.slug}`}
              className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white transition hover:border-[#0284C7] hover:shadow-md"
            >
              <div className="relative h-40 w-full bg-slate-100">
                {school.image ? (
                  <img
                    src={school.image}
                    alt={school.name}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-slate-400">
                    {school.name}
                  </div>
                )}
              </div>

              <div className="flex flex-1 flex-col p-4">
                <h3 className="line-clamp-1 text-base font-bold text-slate-900 group-hover:text-[#0284C7]">
                  {school.name}
                </h3>
                <p className="mt-1 line-clamp-1 text-xs text-slate-500">
                  {[school.area, school.city].filter(Boolean).join(", ")}
                </p>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                  <span className="rounded-md bg-sky-50 px-2 py-0.5 font-semibold text-[#0284C7]">
                    {school.board || "CBSE"}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {feeVal > 0 ? `From ₹${feeVal.toLocaleString("en-IN")}` : "View fees"}
                  </span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}