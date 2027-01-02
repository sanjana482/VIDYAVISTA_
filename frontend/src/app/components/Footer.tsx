
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { FooterContext } from "./FooterLocationLinks";
import Icon from "./Icon";
import { openCounsellorModal } from "../lib/counsellor";
import { API_URL } from "../lib/api";
import { sectionBgStyle, type HomepageConfig } from "../lib/homepageConfig";
import { useSiteSettings } from "../lib/useSiteSettings";
import { getUiLabel } from "../lib/siteSettings";
import { getCategoryHelpline, type EditorialCategory } from "../lib/editorialPlaceholders";
import { openLocationPicker } from "../lib/places";
import { getSavedLocationFor, savePreference, type SchoolTypeLabel } from "../lib/preferences";
import { slugify } from "../lib/seo";

import BoardingExplorerFooterSection from "./BoardingExplorerFooterSection";
import CollegeFooterLinksPanel from "./CollegeFooterLinksPanel";
type BrowseTab = "region" | "board" | "popular";

const REGION_STATES: Record<string, string[]> = {
  "North India": ["Delhi", "Uttar Pradesh", "Uttarakhand", "Haryana", "Punjab", "Rajasthan", "Himachal Pradesh"],
  "South India": ["Karnataka", "Tamil Nadu", "Telangana", "Kerala", "Andhra Pradesh"],
  "West India": ["Maharashtra", "Gujarat", "Goa", "Madhya Pradesh"],
  "East India": ["West Bengal", "Odisha", "Bihar", "Jharkhand", "Assam"],
};

const REGION_CATEGORY_LINKS = [
  { label: "Boarding Schools", prefix: "/boarding-school-in-", icon: "school" },
  { label: "Day Schools", prefix: "/day-school-in-", icon: "home" },
  { label: "Engineering Colleges", prefix: "/engineering-college-in-", icon: "graduation" },
  { label: "Management Colleges", prefix: "/management-college-in-", icon: "briefcase" },
];

const regions = [
  {
    name: "North India",
    types: ["Day Schools", "Boarding Schools", "Engineering Colleges", "Management Colleges"],
    cities: ["Delhi NCR", "Gurugram", "Noida", "Dehradun", "Chandigarh", "Jaipur", "Lucknow", "Shimla"],
  },
  {
    name: "South India",
    types: ["Day Schools", "Boarding Schools", "Engineering Colleges", "Management Colleges"],
    cities: ["Bengaluru", "Chennai", "Hyderabad", "Kochi", "Coimbatore", "Mysuru", "Visakhapatnam"],
  },
  {
    name: "West India",
    types: ["Day Schools", "Boarding Schools", "Engineering Colleges", "Management Colleges"],
    cities: ["Mumbai", "Pune", "Thane", "Nashik", "Nagpur", "Ahmedabad", "Surat", "Vadodara"],
  },
  {
    name: "East India",
    types: ["Day Schools", "Boarding Schools", "Engineering Colleges", "Management Colleges"],
    cities: ["Kolkata", "Bhubaneswar", "Patna", "Ranchi", "Guwahati", "Siliguri", "Jamshedpur"],
  },
];

const boards = [
  { name: "CBSE Schools", cities: ["Delhi NCR", "Mumbai", "Bengaluru", "Pune", "Jaipur"] },
  { name: "ICSE Schools", cities: ["Mumbai", "Kolkata", "Bengaluru", "Chennai", "Pune"] },
  { name: "IB Schools", cities: ["Mumbai", "Delhi NCR", "Bengaluru", "Hyderabad"] },
  { name: "State Board Schools", cities: ["Maharashtra", "Gujarat", "Tamil Nadu", "Karnataka"] },
];

const popular = [
  { name: "Best Schools in India", cities: ["Top Rated Schools", "Affordable Schools", "Best CBSE Schools"] },
  { name: "Schools by Budget", cities: ["Below ₹50,000", "₹50,000–₹1 Lakh", "₹1–₹3 Lakh", "Above ₹3 Lakh"] },
  { name: "Schools by Type", cities: ["Day Schools", "Boarding Schools", "Engineering Colleges", "Management Colleges"] },
  { name: "Admission Searches", cities: ["Engineering Colleges", "Management Colleges", "International Schools"] },
];

const POPULAR_LINK_MAP: Record<string, { prefType?: SchoolTypeLabel; params?: Record<string, string>; boardSlug?: string; feeSlug?: string }> = {
  "Top Rated Schools": { params: { sort: "rating" } },
  "Affordable Schools": { feeSlug: "under-50000", params: { max: "50000" } },
  "Best CBSE Schools": { boardSlug: "cbse", params: { board: "CBSE" } },
  "Below ₹50,000": { feeSlug: "under-50000", params: { max: "50000" } },
  "₹50,000–₹1 Lakh": { feeSlug: "50000-to-100000", params: { min: "50000", max: "100000" } },
  "₹1–₹3 Lakh": { params: { min: "100000", max: "300000" } },
  "Above ₹3 Lakh": { params: { min: "300000" } },
  "Day Schools": { prefType: "Day Schools" },
  "Boarding Schools": { prefType: "Boarding Schools" },
  "Engineering Colleges": { prefType: "Engineering Colleges" },
  "Management Colleges": { prefType: "Management Colleges" },
  "International Schools": { boardSlug: "ib", params: { board: "IB" } },
};
const KNOWN_CITIES = ["Mumbai", "Delhi", "Bengaluru", "Pune", "Hyderabad", "Chennai"];
const BOARD_PARAM: Record<string, string> = {
  "CBSE Schools": "CBSE",
  "ICSE Schools": "ICSE",
  "IB Schools": "IB",
  "State Board Schools": "State Board",
};
const TYPE_OPTIONS = [
  { label: "Day Schools", value: "Day School", icon: "home", hint: "Home every evening" },
  { label: "Boarding Schools", value: "Boarding School", icon: "school", hint: "Fully residential" },
];
const TYPE_BY_LABEL: Record<string, string> = { ...Object.fromEntries(TYPE_OPTIONS.map((t) => [t.label, t.value])), "Engineering Colleges": "Engineering", "Management Colleges": "Management" };

function schoolsHref(params: Record<string, string | undefined>) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => v && qs.set(k, v));
  const q = qs.toString();
  return q ? `/schools?${q}` : "/schools";
}
// a known city becomes the City filter, anything else becomes a text search
function placeParams(place: string): Record<string, string> {
  const city = place === "Delhi NCR" ? "Delhi" : place;
  return KNOWN_CITIES.includes(city) ? { city } : { q: place };
}

function BoardCard({
  item, open, city, onToggle, onCity,
}: {
  item: { name: string; cities: string[] };
  open: boolean;
  city: string | null;
  onToggle: () => void;
  onCity: (c: string) => void;
}) {
  const board = BOARD_PARAM[item.name] ?? item.name;
  const panelId = `board-panel-${board.replace(/\W+/g, "-").toLowerCase()}`;
  const place = city ? placeParams(city) : {};

  return (
    <div className={`rounded-2xl border p-5 transition ${open ? "border-[#FF6B9A]/70 bg-white/[0.09]" : "border-white/10 bg-white/[0.055] hover:border-white/20 hover:bg-white/[0.08]"}`}>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={panelId} className="flex w-full items-center justify-between gap-3 text-left">
        <h4 className="font-extrabold text-white">{item.name}</h4>
        <span aria-hidden className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm transition ${open ? "rotate-180 bg-[#FF6B9A] text-[#0B2A47]" : "bg-white/10 text-white"}`}>⌄</span>
      </button>

      <p className="mb-3 mt-5 text-xs font-extrabold uppercase tracking-wider text-[#FF6B9A]">Explore</p>
      <div className="flex flex-wrap gap-2">
        {item.cities.map((c) => (
          <button
            key={c}
            type="button"
            aria-pressed={open && city === c}
            onClick={() => onCity(c)}
            className={`rounded-full px-3 py-2 text-xs transition ${open && city === c ? "bg-[#FF6B9A] font-bold text-[#0B2A47]" : "bg-white/[0.07] text-[#DEE4EA] hover:bg-[#FF6B9A] hover:text-[#0B2A47]"}`}
          >
            {c}
          </button>
        ))}
      </div>

      {open && (
        <div id={panelId} role="region" aria-label={`${board} school types`} className="vv-pop mt-5 rounded-xl border border-[#FF6B9A]/40 bg-[#071f36] p-4">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF6B9A]">{board}{city ? ` · ${city}` : ""}</p>
          <p className="mt-1 text-sm font-bold text-white">Choose school type</p>
          <div className="mt-3 space-y-2">
            {TYPE_OPTIONS.map((t) => (
              <Link
                key={t.value}
                href={schoolsHref({ board, type: t.value, ...place })}
                className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.07] px-3 py-2.5 text-sm text-[#DEE4EA] transition hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
              >
                <span><Icon name={t.icon} className="mr-1 inline h-4 w-4" /> {t.label}</span>
                <span aria-hidden>→</span>
              </Link>
            ))}
          </div>
          <Link href={schoolsHref({ board, ...place })} className="mt-3 inline-block text-xs font-bold text-[#8FD3F5] underline underline-offset-2 hover:text-white">
            View all {board} schools{city ? ` in ${city}` : ""} →
          </Link>
        </div>
      )}
    </div>
  );
}

const features = [
  {
    icon: "scale",
    title: "Compare schools",
    description: "Shortlist and compare boards, fees and facilities side by side.",
    href: "/compare",
  },
  {
    icon: "message",
    title: "Parent reviews",
    description: "Read family feedback before making your decision.",
    href: "/schools",
  },
  {
    icon: "compass",
    title: "Admission guidance",
    description: "Get help understanding documents, dates and campus visits.",
    href: "/admission-guide",
  },
  {
    icon: "phone",
    title: "Free counselling",
    description: "Get guidance to create your personalised school shortlist.",
    href: "/counselling",
  },
];

export default function Footer({
  context,
  featuresConfig,
  footerConfig,
}: {
  context?: FooterContext;
  featuresConfig?: HomepageConfig["featuresStrip"];
  footerConfig?: HomepageConfig["footer"];
} = {}) {
  const router = useRouter();
  const siteSettings = useSiteSettings();
  const [activeTab, setActiveTab] = useState<BrowseTab>("region");
  const [openBoard, setOpenBoard] = useState<string | null>(null);
  const [boardCity, setBoardCity] = useState<string | null>(null);
  const [regionPick, setRegionPick] = useState<{ region: string; place: string; kind: "State" | "City" } | null>(null);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [supportEmail, setSupportEmail] = useState(footerConfig?.email || "hello@vidyavista.in");
  const [supportPhone, setSupportPhone] = useState(footerConfig?.phone || "+91 91723 93083");

  useEffect(() => {
    if (footerConfig?.email) setSupportEmail(footerConfig.email);
    if (footerConfig?.phone) setSupportPhone(footerConfig.phone);
    let active = true;
    fetch(`${API_URL}/cms-pages/homepage/`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (!active || !j?.data?.sections) return;
        const sec = j.data.sections;
        if (sec.footer?.email || sec.support_email) setSupportEmail(sec.footer?.email || sec.support_email);
        if (sec.footer?.phone || sec.support_phone) setSupportPhone(sec.footer?.phone || sec.support_phone);
      })
      .catch(() => {});
    return () => { active = false; };
  }, [footerConfig?.email, footerConfig?.phone]);

  const activeFeatures = featuresConfig?.cards && featuresConfig.cards.length > 0 ? featuresConfig.cards : features;
  const activeRegions = (footerConfig?.regions && footerConfig.regions.length > 0 ? footerConfig.regions : regions).map((reg) => ({
    ...reg,
    types: Array.from(
      new Set([
        ...(reg.types || []).filter((t) => !t.toLowerCase().includes("play")),
        "Engineering Colleges",
        "Management Colleges",
      ])
    ),
  }));
  const browseItems =
    activeTab === "region" ? activeRegions : activeTab === "board" ? boards : popular;

  function subscribe(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!email.trim()) {
      setMessage("Please enter your email address.");
      return;
    }

    // Connect to a newsletter API before collecting real subscriptions.
    setMessage("Newsletter signup UI is ready to connect to your backend.");
  }

  if (footerConfig?.visible === false && featuresConfig?.visible === false) return null;

  return (
    <footer className="relative overflow-hidden bg-[#0B2A47] text-white" style={sectionBgStyle(footerConfig?.style)}>
      <div className="pointer-events-none absolute bottom-0 right-0 select-none text-[180px] font-black leading-none text-white/[0.025] sm:text-[260px]">
        VV
      </div>

      <div className="relative mx-auto w-full max-w-[1720px] px-4 sm:px-6 lg:px-8 xl:px-12">
        {/* Value Proposition Highlights */}
        {featuresConfig?.visible !== false && (
        <div className="grid gap-4 border-b border-white/10 py-10 sm:grid-cols-2 xl:grid-cols-4" style={sectionBgStyle(featuresConfig?.style)}>
          {activeFeatures.map((feature) => (
            <div
              key={feature.title}
              className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.055] p-5 select-none transition duration-300 hover:border-white/20 hover:bg-white/[0.08]"
            >
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#FF6B9A] to-[#EC0E58] text-xl shadow-lg">
                <Icon name={feature.icon} className="h-6 w-6 text-white" />
              </span>

              <div className="flex-1">
                <span className="block font-extrabold text-white">
                  {feature.title}
                </span>
                <span className="mt-1.5 block text-sm leading-6 text-[#C5CED8]">
                  {feature.description}
                </span>
                {feature.title.toLowerCase().includes("counselling") && (
                  <button
                    type="button"
                    onClick={() => openCounsellorModal({ source: "Footer: Free Counselling" })}
                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-bold text-[#FF6B9A] hover:text-[#FFE3EC] transition cursor-pointer"
                  >
                    <span>{featuresConfig?.ctaText || "Talk to a counsellor →"}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
        )}

        {/* Main footer */}
        <div className="grid gap-12 border-b border-white/10 py-12 lg:grid-cols-[1.2fr_2.2fr]">
          {/* Brand */}
          <div>
            <Link href="/" className="inline-flex items-center rounded-2xl bg-white px-5 py-3 shadow-lg" aria-label="VidyaVista home">
              <img
                src={siteSettings.siteIdentity?.footerLogo || "/logo.png"}
                alt={siteSettings.siteIdentity?.siteName || "VidyaVista - Discover | Learn | Grow"}
                className="h-10 w-auto object-contain"
              />
            </Link>

            <p className="mt-5 max-w-sm text-sm leading-7 text-[#CDD4DD]">
              {footerConfig?.tagline || "Helping families discover, compare and choose the right school for their child."}
            </p>

            <p className="mt-3 max-w-sm text-sm leading-7 text-[#A5B0BD]">
              {footerConfig?.subTagline || "Explore schools by region, board, city and admission needs, all in one place."}
            </p>

            <div className="mt-6 flex gap-3">
              {(siteSettings.socialMedia && (siteSettings.socialMedia.facebook || siteSettings.socialMedia.instagram || siteSettings.socialMedia.youtube || siteSettings.socialMedia.linkedin || siteSettings.socialMedia.x)
                ? [
                    { label: "Facebook", text: "fb", url: siteSettings.socialMedia.facebook },
                    { label: "Instagram", text: "ig", url: siteSettings.socialMedia.instagram },
                    { label: "LinkedIn", text: "in", url: siteSettings.socialMedia.linkedin },
                    { label: "YouTube", text: "▶", url: siteSettings.socialMedia.youtube },
                    { label: "X", text: "X", url: siteSettings.socialMedia.x },
                  ].filter((s) => Boolean(s.url))
                : footerConfig?.social && footerConfig.social.length > 0
                ? footerConfig.social
                : [
                    { label: "Instagram", text: "ig", url: "#" },
                    { label: "LinkedIn", text: "in", url: "#" },
                    { label: "YouTube", text: "▶", url: "#" },
                    { label: "X", text: "X", url: "#" },
                  ]
              ).map((social) => (
                <a
                  key={social.label}
                  href={social.url || "#"}
                  target={social.url && social.url !== "#" ? "_blank" : undefined}
                  rel={social.url && social.url !== "#" ? "noopener noreferrer" : undefined}
                  aria-label={social.label}
                  className="flex h-11 w-11 items-center justify-center rounded-full border border-white/20 text-sm font-bold text-white transition hover:border-[#FF6B9A] hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
                >
                  {social.text}
                </a>
              ))}
            </div>

            {/* Newsletter */}
            <form onSubmit={subscribe} className="mt-7 max-w-md">
              <label
                htmlFor="footer-email"
                className="mb-3 block text-sm font-bold text-white"
              >
                {footerConfig?.newsletterLabel || "Get admission alerts and school guides"}
              </label>

              <div className="flex gap-2 rounded-2xl border border-white/15 bg-white/[0.07] p-2">
                <input
                  id="footer-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    setMessage("");
                  }}
                  placeholder={footerConfig?.newsletterPlaceholder || "Your email address"}
                  className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-white outline-none placeholder:text-[#A5B0BD]"
                  required
                />

                <button
                  type="submit"
                  className="rounded-xl bg-[#FF6B9A] px-4 py-3 text-sm font-extrabold text-[#0B2A47] transition hover:bg-[#FFE3EC]"
                >
                  {footerConfig?.newsletterButton || "Subscribe"}
                </button>
              </div>

              <p aria-live="polite" className="mt-2 text-xs text-[#CDD4DD]">
                {message}
              </p>
            </form>

            <div className="mt-4 space-y-2 text-sm text-[#CDD4DD]">
              <p className="flex items-center gap-2">
                <Icon name="mail" className="h-4 w-4" />
                <a href={`mailto:${supportEmail}`} className="hover:text-white transition">{supportEmail}</a>
              </p>
              <p className="flex items-center gap-2">
                <Icon name="phone" className="h-4 w-4" />
                <a href={`tel:${supportPhone.replace(/[^+\d]/g, "")}`} className="hover:text-white transition">{supportPhone}</a>
              </p>
              <div className="mt-3 rounded-xl border border-white/10 bg-white/5 p-3">
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#7DD3FC]">
                  Admission Helplines
                </p>
                <div className="mt-1.5 space-y-1 text-xs">
                  {(["boarding", "day", "engineering", "management"] as EditorialCategory[]).map((cat) => {
                    const hl = getCategoryHelpline(siteSettings.basicSettings, cat);
                    return (
                      <div key={cat} className="flex items-center justify-between gap-2">
                        <span className="text-[#C5CED8]">{hl.label.replace(" Admission Helpline", "").replace(" Helpline", "")}:</span>
                        <a href={`tel:${hl.telHref}`} className="font-bold text-white hover:text-[#7DD3FC] transition">
                          {hl.phone}
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Right side: 3 link columns + Boarding/Engineering/Management directory in the space below */}
          <div>
            <div className="grid gap-10 sm:grid-cols-3">
          {footerConfig?.columns && footerConfig.columns.length > 0 ? (
            footerConfig.columns.map((col, idx) => (
              <div key={col.heading || idx}>
                <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]">
                  {col.heading}
                </h3>
                <div className="mt-6 flex flex-col gap-4 text-sm text-[#CDD4DD]">
                  {(col.links || []).map((lnk, lIdx) =>
                    lnk.href === "#counselling" ? (
                      <button
                        key={lIdx}
                        type="button"
                        onClick={() => openCounsellorModal({ source: `Footer: ${lnk.label}` })}
                        className="text-left text-sm text-[#CDD4DD] hover:text-white cursor-pointer transition"
                      >
                        {lnk.label}
                      </button>
                    ) : (
                      <Link key={lIdx} className="hover:text-white" href={lnk.href || "/"}>
                        {lnk.label}
                      </Link>
                    )
                  )}
                </div>
              </div>
            ))
          ) : (
            <>
              {/* Explore */}
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]">
                  Explore
                </h3>
                <div className="mt-6 flex flex-col gap-4 text-sm text-[#CDD4DD]">
                  <Link className="hover:text-white" href="/schools">Explore All Schools</Link>
                  <Link className="hover:text-white" href="/schools?type=Boarding+School">Top Boarding Schools</Link>
                  <Link className="hover:text-white" href="/compare">Compare Schools</Link>
                  <button
                    type="button"
                    onClick={() => openCounsellorModal({ source: "Footer: Get Counselling" })}
                    className="text-left text-sm text-[#CDD4DD] hover:text-white cursor-pointer transition"
                  >
                    Get Counselling
                  </button>
                  <Link className="hover:text-white" href="/parents-guide">Parent&apos;s Guide</Link>
                  <Link className="hover:text-white" href="/blog">Blog &amp; Guides</Link>
                </div>
              </div>

              {/* Resources */}
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]">
                  Admission Resources
                </h3>
                <div className="mt-6 flex flex-col gap-4 text-sm text-[#CDD4DD]">
                  <Link className="hover:text-white" href="/admission-guide">School Admission Guide</Link>
                  <Link className="hover:text-white" href="/admission-process">Admission Process</Link>
                  <Link className="hover:text-white" href="/documents-required">Documents Required</Link>
                  <Link className="hover:text-white" href="/school-fees-guide">School Fees Guide</Link>
                  <Link className="hover:text-white" href="/faqs">FAQs</Link>
                </div>
              </div>

              {/* About */}
              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]">
                  About VidyaVista
                </h3>
                <div className="mt-6 flex flex-col gap-4 text-sm text-[#CDD4DD]">
                  <Link className="hover:text-white" href="/about">About Us</Link>
                  <Link className="hover:text-white" href="/contact">Contact Us</Link>
                  <Link className="hover:text-white" href="/login?role=school&mode=register">List Your School</Link>
                  <Link className="hover:text-white" href="/support">Help &amp; Support</Link>
                </div>
              </div>
            </>
          )}
            </div>
            <CollegeFooterLinksPanel />
          </div>
        </div>

        <BoardingExplorerFooterSection />

        {/* Browse schools */}
        <div className="border-b border-white/10 py-10">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
            <h3 className="text-sm font-extrabold uppercase tracking-[0.14em] text-[#FF6B9A]">
              Browse Schools
            </h3>

            <div className="flex flex-wrap gap-2">
              {[
                { id: "region", label: "By Region" },
                { id: "board", label: "By Board" },
                { id: "popular", label: "Popular Searches" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => { setActiveTab(tab.id as BrowseTab); setOpenBoard(null); setBoardCity(null); setRegionPick(null); }}
                  className={`rounded-full border px-5 py-3 text-sm font-bold transition ${
                    activeTab === tab.id
                      ? "border-[#FF6B9A] bg-[#FF6B9A] text-[#0B2A47]"
                      : "border-white/15 bg-white/[0.04] text-[#CDD4DD] hover:border-[#FF6B9A]/60 hover:text-white"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 grid items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {activeTab === "board" && boards.map((item) => (
              <BoardCard
                key={item.name}
                item={item}
                open={openBoard === item.name}
                city={openBoard === item.name ? boardCity : null}
                onToggle={() => { setOpenBoard(openBoard === item.name ? null : item.name); setBoardCity(null); }}
                onCity={(c) => {
                  if (openBoard === item.name && boardCity === c) setBoardCity(null);
                  else { setOpenBoard(item.name); setBoardCity(c); }
                }}
              />
            ))}
            {activeTab !== "board" && browseItems.map((item) => {
              const regionStates = REGION_STATES[item.name] || [];
              const isPickedHere = regionPick?.region === item.name;
              const pickedSlug = isPickedHere ? slugify(regionPick.place === "Delhi NCR" ? "Delhi" : regionPick.place) : "";
              return (
                <div
                  key={item.name}
                  className="rounded-2xl border border-white/10 bg-white/[0.055] p-5 transition hover:border-white/20 hover:bg-white/[0.08]"
                >
                  <h4 className="font-extrabold text-white">{item.name}</h4>

                  {activeTab === "region" && (
                    <>
                      <p className="mb-3 mt-5 text-xs font-extrabold uppercase tracking-wider text-[#FF6B9A]">
                        States
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {regionStates.map((st) => {
                          const active = isPickedHere && regionPick?.place === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              onClick={() => setRegionPick(active ? null : { region: item.name, place: st, kind: "State" })}
                              className={`rounded-full px-3 py-2 text-xs transition ${
                                active
                                  ? "bg-[#FF6B9A] font-bold text-[#0B2A47]"
                                  : "bg-white/[0.07] text-[#DEE4EA] hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}

                  <p className="mb-3 mt-5 text-xs font-extrabold uppercase tracking-wider text-[#FF6B9A]">
                    {activeTab === "region" ? "Popular cities" : "Explore"}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {item.cities.map((city) =>
                      activeTab === "region" ? (
                        <button
                          key={city}
                          type="button"
                          onClick={() => {
                            const active = isPickedHere && regionPick?.place === city;
                            setRegionPick(active ? null : { region: item.name, place: city, kind: "City" });
                          }}
                          className={`rounded-full px-3 py-2 text-xs transition ${
                            isPickedHere && regionPick?.place === city
                              ? "bg-[#FF6B9A] font-bold text-[#0B2A47]"
                              : "bg-white/[0.07] text-[#DEE4EA] hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
                          }`}
                        >
                          {city}
                        </button>
                      ) : (
                        <button
                          key={city}
                          type="button"
                          onClick={() => {
                            const cfg = POPULAR_LINK_MAP[city];
                            if (cfg?.prefType) {
                              const savedLoc = getSavedLocationFor(cfg.prefType);
                              if (!savedLoc) {
                                openLocationPicker(cfg.prefType);
                                return;
                              }
                              savePreference({ type: cfg.prefType, location: savedLoc });
                              const s = slugify(savedLoc);
                              if (cfg.prefType === "Boarding Schools") router.push(`/boarding-school-in-${s}`);
                              else if (cfg.prefType === "Day Schools") router.push(`/day-school-in-${s}`);
                              else if (cfg.prefType === "Engineering Colleges") router.push(`/engineering-college-in-${s}`);
                              else router.push(`/management-college-in-${s}`);
                              return;
                            }
                            const savedState = getSavedLocationFor("Boarding Schools");
                            if (cfg?.boardSlug && savedState) {
                              router.push(`/${cfg.boardSlug}/boarding-school-in-${slugify(savedState)}`);
                              return;
                            }
                            if (cfg?.feeSlug && savedState) {
                              router.push(`/${cfg.feeSlug}/boarding-school-in-${slugify(savedState)}`);
                              return;
                            }
                            const qs: Record<string, string | undefined> = { ...(cfg?.params || {}) };
                            if (savedState && !qs.state) qs.state = savedState;
                            if (!qs.type) qs.type = "Boarding School";
                            router.push(schoolsHref(qs));
                          }}
                          className="rounded-full bg-white/[0.07] px-3 py-2 text-xs text-[#DEE4EA] transition hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
                        >
                          {city}
                        </button>
                      )
                    )}
                  </div>

                  {activeTab === "region" && isPickedHere && regionPick && (
                    <div className="vv-pop mt-5 rounded-xl border border-[#FF6B9A]/40 bg-[#071f36] p-4">
                      <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#FF6B9A]">
                        {regionPick.kind} · {regionPick.place}
                      </p>
                      <p className="mt-1 text-sm font-bold text-white">Choose category</p>
                      <div className="mt-3 space-y-2">
                        {REGION_CATEGORY_LINKS.map((cat) => (
                          <Link
                            key={cat.label}
                            href={`${cat.prefix}${pickedSlug}`}
                            className="flex items-center justify-between gap-3 rounded-lg bg-white/[0.07] px-3 py-2 text-xs font-semibold text-[#DEE4EA] transition hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
                          >
                            <span>{cat.label} in {regionPick.place}</span>
                            <span aria-hidden>→</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Disclaimer */}
        <div className="border-b border-white/10 py-6 text-xs leading-6 text-[#A5B0BD]">
          {footerConfig?.disclaimer || "Fees, ratings and facilities shown on VidyaVista are indicative and may change. Please confirm all details directly with the school before applying."}
        </div>

        {/* Bottom links */}
        <div className="flex flex-col gap-5 py-7 text-sm text-[#B6BFCA] lg:flex-row lg:items-center lg:justify-between">
          <p>{footerConfig?.copyright || `© ${new Date().getFullYear()} ${siteSettings.basicSettings?.domainName || "VidyaVista"}. All rights reserved.`}</p>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/privacy-policy" className="hover:text-white">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-white">Terms &amp; Conditions</Link>
            <Link href="/contact" className="hover:text-white">Contact Us</Link>

            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
              className="rounded-full border border-white/20 px-5 py-3 font-bold text-white transition hover:border-[#FF6B9A] hover:bg-[#FF6B9A] hover:text-[#0B2A47]"
            >
              {getUiLabel(siteSettings, "back_to_top", "Back to top ↑")}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
