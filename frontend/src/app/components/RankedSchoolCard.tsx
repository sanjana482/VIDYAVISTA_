"use client";

import Link from "next/link";
import { MapPin, Star, ShieldCheck, CheckCircle2, ArrowRight, Sparkles, Building2, PhoneCall } from "lucide-react";
import { type CuratedRankedSchoolItem } from "../lib/rankingsApi";
import { schoolPath } from "../lib/seo";
import { openCounsellorModal } from "../lib/counsellor";

export default function RankedSchoolCard({ item }: { item: CuratedRankedSchoolItem }) {
  const { school, rank, custom_badge, editorial_review, custom_fee_info } = item;
  if (!school) return null;

  const getRankBadgeStyle = (r: number) => {
    if (r === 1) return "bg-gradient-to-br from-amber-400 via-amber-500 to-yellow-600 text-white shadow-amber-500/30 ring-4 ring-amber-100";
    if (r === 2) return "bg-gradient-to-br from-slate-400 via-slate-500 to-zinc-600 text-white shadow-slate-500/30 ring-4 ring-slate-100";
    if (r === 3) return "bg-gradient-to-br from-amber-600 via-orange-600 to-amber-700 text-white shadow-orange-500/30 ring-4 ring-orange-100";
    return "bg-gradient-to-br from-[#0B2A47] via-[#0A5C91] to-[#0795DC] text-white shadow-sky-900/20 ring-4 ring-sky-50";
  };

  const feesDisplay = custom_fee_info || school.fee || (school.feeMin ? `₹${(school.feeMin / 100000).toFixed(2)}L - ₹${(school.feeMax ? (school.feeMax / 100000).toFixed(2) : 0)}L` : "On Request");

  const facilitiesList = Array.isArray(school.facilities) ? school.facilities.slice(0, 5) : [];

  return (
    <article className="group relative overflow-hidden rounded-2xl sm:rounded-3xl border border-[#D6DDE5] bg-white p-4 sm:p-6 shadow-sm transition-all duration-300 hover:border-[#0795DC] hover:shadow-xl hover:shadow-[#0795DC]/10">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 items-start">
        {/* Left: School Photo & Rank Position */}
        <div className="relative lg:col-span-4 xl:col-span-4 w-full">
          <div className="relative h-52 sm:h-56 lg:h-64 w-full overflow-hidden rounded-2xl bg-[#E6F4FC]">
            {school.image ? (
              <img
                src={school.image}
                alt={`${school.name} campus`}
                loading="lazy"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#E1F1FA] to-[#CBE5F6] text-[#0A5C91]">
                <Building2 className="h-16 w-16 opacity-40" />
              </div>
            )}

            {/* Huge Official Rank Badge */}
            <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
              <span className={`inline-flex items-center justify-center rounded-xl px-3 py-1.5 text-xs sm:text-sm font-black shadow-lg ${getRankBadgeStyle(rank)}`}>
                <Sparkles className="mr-1 h-3.5 w-3.5 fill-current" />
                RANK #{rank}
              </span>
            </div>

            {/* Verified Badge if claimed */}
            {school.verified && (
              <span className="absolute bottom-3 left-3 z-10 inline-flex items-center gap-1 rounded-xl bg-emerald-600/95 backdrop-blur-sm px-2.5 py-1 text-[11px] font-extrabold text-white shadow-md">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-200" />
                <span>Verified School</span>
              </span>
            )}

            {/* Total Photos / Type */}
            <span className="absolute top-3 right-3 z-10 rounded-xl bg-black/60 backdrop-blur-sm px-2.5 py-1 text-[11px] font-bold text-white">
              {school.type || "Boarding School"}
            </span>
          </div>

          {/* Quick Annual Fee Card */}
          <div className="mt-3 flex items-center justify-between rounded-xl bg-[#F0F8FF] p-3 border border-[#D0E5F5]">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#707E8F]">Annual Tuition / Fee</p>
              <p className="text-sm font-extrabold text-[#0B2A47]">{feesDisplay}</p>
            </div>
            {school.rating && (
              <div className="flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-[#0B2A47] shadow-xs border border-[#E2E8F0]">
                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span>{school.rating}</span>
                {school.reviews ? <span className="text-[10px] text-[#707E8F]">({school.reviews})</span> : null}
              </div>
            )}
          </div>
        </div>

        {/* Right: School Details, Badges & Editorial Review */}
        <div className="lg:col-span-8 xl:col-span-8 space-y-3.5">
          {/* Custom Highlight Badge */}
          {custom_badge && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0A5C91]/10 via-[#0795DC]/10 to-transparent px-3 py-1 border border-[#0A5C91]/20">
              <span className="h-2 w-2 rounded-full bg-[#0A5C91] animate-pulse" />
              <span className="text-xs font-black uppercase tracking-wider text-[#0A5C91]">{custom_badge}</span>
            </div>
          )}

          {/* Title & Location */}
          <div>
            <Link
              href={schoolPath(school)}
              className="group-hover:text-[#0A5C91] transition"
            >
              <h3 className="font-heading text-xl sm:text-2xl font-black text-[#0B2A47]">
                {school.name}
              </h3>
            </Link>

            <p className="mt-1 flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[#4E5A68]">
              <MapPin className="h-3.5 w-3.5 text-[#EC0E58] shrink-0" />
              <span>{[school.area, school.city, school.state].filter(Boolean).join(", ")}</span>
            </p>
          </div>

          {/* Key Attributes Pills */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {school.board && (
              <span className="rounded-lg bg-[#FAFBFD] px-2.5 py-1 font-bold text-[#0B2A47] border border-[#E2E8F0]">
                Board: <strong>{school.board}</strong>
              </span>
            )}
            {school.gender && (
              <span className="rounded-lg bg-[#FAFBFD] px-2.5 py-1 font-bold text-[#0B2A47] border border-[#E2E8F0]">
                {school.gender}
              </span>
            )}
            {school.grades && (
              <span className="rounded-lg bg-[#FAFBFD] px-2.5 py-1 font-bold text-[#0B2A47] border border-[#E2E8F0]">
                Grades: <strong>{school.grades}</strong>
              </span>
            )}
          </div>

          {/* Editorial Review & Why Ranked Here */}
          {editorial_review && (
            <div className="relative rounded-2xl bg-gradient-to-r from-[#FFFDF5] to-[#FFF9E6] p-4 border border-[#FFE7A3] text-xs sm:text-sm leading-relaxed text-[#574000] shadow-xs">
              <div className="flex items-center gap-1.5 font-bold text-[#8A6300] mb-1">
                <Sparkles className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
                <span>Why VidyaVista Ranks This School #{rank}:</span>
              </div>
              <p className="font-medium text-[#423200]">{editorial_review}</p>
            </div>
          )}

          {/* Facilities */}
          {facilitiesList.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[#4E5A68]">
              <span className="font-bold text-[#707E8F]">Key Facilities:</span>
              {facilitiesList.map((fac: string, i: number) => (
                <span key={i} className="inline-flex items-center gap-1 rounded-md bg-[#F1F5F9] px-2 py-0.5 text-[#334155] font-medium">
                  <CheckCircle2 className="h-3 w-3 text-emerald-600" />
                  <span>{fac}</span>
                </span>
              ))}
            </div>
          )}

          {/* Bottom Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href={schoolPath(school)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0A5C91] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#084873] active:scale-95 transition"
            >
              <span>View Full School Profile</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <button
              type="button"
              onClick={() => openCounsellorModal({ source: `Rankings: ${school.name}` })}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#0A5C91] bg-white px-4 py-2.5 text-xs font-bold text-[#0A5C91] shadow-xs hover:bg-[#F0F8FF] active:scale-95 transition"
            >
              <PhoneCall className="h-3.5 w-3.5" />
              <span>Free Admission Enquiry</span>
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
