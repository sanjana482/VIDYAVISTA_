"use client";

import Icon from "./Icon";
import { useSiteSettings } from "../lib/useSiteSettings";

export default function FeaturedBadge({ className = "" }: { className?: string }) {
  const { badges } = useSiteSettings();
  const customStyle =
    badges.featuredBg && badges.featuredBg !== "#EC0E58"
      ? { background: badges.featuredBg, color: badges.featuredColor || "#FFFFFF" }
      : badges.featuredColor && badges.featuredColor !== "#FFFFFF"
        ? { color: badges.featuredColor }
        : undefined;

  return (
    <span
      style={customStyle}
      className={`vv-flag inline-flex items-center gap-1.5 rounded-r-full bg-gradient-to-r from-[#F5A623] via-[#F07A3B] to-[#EC0E58] py-1.5 pl-3 pr-4 text-[11px] font-extrabold uppercase tracking-wider text-white shadow-lg shadow-[#EC0E58]/30 ${className}`}
    >
      <Icon name="sparkles" filled className="vv-twinkle h-3.5 w-3.5" />
      {badges.featuredText || "Featured"}
    </span>
  );
}
