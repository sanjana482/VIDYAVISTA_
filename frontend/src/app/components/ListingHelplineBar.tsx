"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { getCategoryHelpline } from "../lib/editorialPlaceholders";
import { useSiteSettings } from "../lib/useSiteSettings";
import Icon from "./Icon";

function detectCategory(category?: string, pathname?: string, queryType?: string): string {
  if (category && category.trim()) return category;
  if (queryType && queryType.trim()) return queryType;
  const p = (pathname || "").toLowerCase();
  if (p.includes("management")) return "management";
  if (p.includes("engineering")) return "engineering";
  if (p.includes("day-school")) return "day";
  if (p.includes("boarding-school")) return "boarding";
  return "boarding";
}

export function CategoryCallButton({
  category,
  className = "inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-[#0A5C91]/25 transition hover:-translate-y-0.5 vv-btn",
  label = "Call Now",
  showNumber = false,
}: {
  category?: string;
  className?: string;
  label?: string;
  showNumber?: boolean;
}) {
  const { basicSettings } = useSiteSettings();
  const pathname = usePathname() || "";
  const helpline = getCategoryHelpline(basicSettings, detectCategory(category, pathname));
  return (
    <a href={`tel:${helpline.telHref}`} className={className} title={`${helpline.label}: ${helpline.phone}`}>
      <Icon name="phone" className="h-4 w-4" /> {label}
      {showNumber ? `: ${helpline.phone}` : ""}
    </a>
  );
}

export default function ListingHelplineBar({ category }: { category?: string }) {
  const { basicSettings } = useSiteSettings();
  const pathname = usePathname() || "";
  const [queryType, setQueryType] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      setQueryType(sp.get("type") || "");
    }
  }, [pathname]);

  const resolvedCat = detectCategory(category, pathname, queryType);
  const helpline = getCategoryHelpline(basicSettings, resolvedCat);
  const isCollege = helpline.category === "engineering" || helpline.category === "management";

  if (!helpline.phone && !helpline.whatsappDigits) return null;

  return (
    <section className="border-t border-[#E1E7EE] bg-white py-8">
      <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="flex flex-col gap-4 rounded-2xl border border-[#DCE8F3] bg-[#F8FBFE] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#0A5C91]">
              {helpline.label}
            </p>
            <h2 className="mt-1 text-lg sm:text-xl font-extrabold text-[#0B2A47]">
              Need help choosing {isCollege ? "the right college" : "a school"}? Call or WhatsApp us
            </h2>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {helpline.phone && (
              <a
                href={`tel:${helpline.telHref}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0A5C91] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[#084A74] transition"
              >
                <Icon name="phone" className="h-4 w-4" /> Call Helpline: {helpline.phone}
              </a>
            )}
            {helpline.whatsappDigits && (
              <a
                href={`https://wa.me/${helpline.whatsappDigits}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-[#15803D] transition"
              >
                <span>💬 WhatsApp: +{helpline.whatsappDigits}</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
