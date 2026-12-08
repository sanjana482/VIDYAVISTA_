"use client";

import type { School } from "../data/schools";
import { useSiteSettings } from "../lib/useSiteSettings";

const TONE: Record<string, string> = {
  open: "bg-[#E4F7EC] text-[#0F7A3D]",
  closing_soon: "bg-[#FFF3DC] text-[#B26A00]",
  closed: "bg-[#FDE8EF] text-[#C8104F]",
  coming_soon: "bg-[#E1F1FA] text-[#0A5C91]",
};

export default function AdmissionBadge({
  school,
  className = "",
}: {
  school: Partial<School>;
  className?: string;
}) {
  const { badges } = useSiteSettings();
  const hasNoFee = school.fee === 0 || (!school.fee && school.feeMin === 0);

  if (hasNoFee) {
    return (
      <span
        style={{ backgroundColor: badges.soonBg, color: badges.soonColor }}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold ${className}`}
      >
        <span className="h-2 w-2 rounded-full bg-current" />
        {badges.soonText || "Beginning Soon"}
      </span>
    );
  }

  if (!school.admissionStatus || !school.admissionLabel) {
    return (
      <span
        style={{ backgroundColor: badges.openBg, color: badges.openColor }}
        className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold ${className}`}
      >
        <span className="h-2 w-2 rounded-full bg-current" />
        {badges.openText || "Admission Now"}
      </span>
    );
  }

  const showSession = school.admissionSession && school.admissionStatus !== "closed";
  const toneStyle =
    school.admissionStatus === "open"
      ? { backgroundColor: badges.openBg, color: badges.openColor }
      : school.admissionStatus === "closing_soon"
        ? { backgroundColor: badges.closingBg, color: badges.closingColor }
        : school.admissionStatus === "closed"
          ? { backgroundColor: badges.closedBg, color: badges.closedColor }
          : { backgroundColor: badges.soonBg, color: badges.soonColor };

  const labelText =
    school.admissionStatus === "open" && badges.openText !== "Admission Now"
      ? badges.openText
      : school.admissionStatus === "closing_soon" && badges.closingText !== "Closing Soon"
        ? badges.closingText
        : school.admissionStatus === "closed" && badges.closedText !== "Admissions Closed"
          ? badges.closedText
          : school.admissionLabel;

  return (
    <span
      style={toneStyle}
      className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-extrabold ${TONE[school.admissionStatus] ?? TONE.open} ${className}`}
    >
      <span className="h-2 w-2 rounded-full bg-current" />
      {labelText}
      {showSession ? ` ${school.admissionSession}` : ""}
    </span>
  );
}
