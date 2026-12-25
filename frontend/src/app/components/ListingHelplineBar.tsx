"use client";

import { useSearchParams } from "next/navigation";
import { useSiteSettings } from "../lib/useSiteSettings";
import Icon from "./Icon";

export default function ListingHelplineBar() {
  const { basicSettings } = useSiteSettings();
  const searchParams = useSearchParams();
  const bs = basicSettings;
  if (!bs) return null;

  const rawType = (searchParams.get("type") || "").toLowerCase();
  const activePhone = rawType.includes("boarding")
    ? bs.boardingPhone || bs.listingCallNumber
    : rawType.includes("engineering")
      ? bs.engineeringPhone || bs.listingCallNumber
      : rawType.includes("management")
        ? bs.managementPhone || bs.listingCallNumber
        : rawType.includes("play")
          ? bs.playPhone || bs.listingCallNumber
          : rawType.includes("day")
            ? bs.dayPhone || bs.listingCallNumber
            : bs.listingCallNumber;

  const waDigits = (bs.listingWhatsappNumber || "").replace(/\D/g, "");
  if (!activePhone && !waDigits) return null;

  return (
    <section className="border-t border-[#E1E7EE] bg-white py-8">
      <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="flex flex-col gap-4 rounded-2xl border border-[#DCE8F3] bg-[#F8FBFE] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0A5C91]">Admission Helpline</p>
            <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-[#0B2A47]">
              Need help choosing {(rawType.includes("engineering") || rawType.includes("management")) ? "the right college" : "a school"}? Call or WhatsApp us
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {activePhone && (
              <a
                href={`tel:${activePhone.replace(/[^+\d]/g, "")}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0A5C91] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[#084A74] transition"
              >
                <Icon name="phone" className="h-4 w-4" /> Call Helpline: {activePhone}
              </a>
            )}
            {waDigits && (
              <a
                href={`https://wa.me/${waDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[#15803D] transition"
              >
                <span>💬 WhatsApp: {bs.listingWhatsappNumber}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
