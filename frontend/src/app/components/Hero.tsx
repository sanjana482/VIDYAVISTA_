"use client";

import { useEffect, useRef, useState } from "react";
import {
  DEFAULT_PREF,
  PREF_EVENT,
  readPreference,
  savePreference,
  type SchoolTypeLabel,
} from "../lib/preferences";
import { openLocationPicker } from "../lib/places";
import SchoolSearchBar, { type SearchSchool } from "./SchoolSearchBar";
import { badgeStyle, headingStyle, sectionBgStyle, subtextStyle, type HomepageConfig } from "../lib/homepageConfig";

const schoolTypesConfig: { type: SchoolTypeLabel; shortLabel: string; icon: string }[] = [
  { type: "Boarding Schools", shortLabel: "Boarding", icon: "school" },
  { type: "Day Schools", shortLabel: "Day Schools", icon: "sun" },
  { type: "Engineering Colleges", shortLabel: "Engineering", icon: "atom" },
  { type: "Management Colleges", shortLabel: "Management", icon: "bulb" },
];

const tickerPills: [string, string][] = [
  ["book", "CBSE"],
  ["cap", "ICSE"],
  ["school", "IB"],
  ["globe", "Cambridge"],
  ["school", "Boarding"],
  ["sun", "Day Schools"],
  ["atom", "Engineering"],
  ["bulb", "Management (MBA)"],
  ["bulb", "Smart Classes"],
  ["pencil", "Art & Music"],
  ["atom", "Science Labs"],
  ["star", "Sports"],
  ["pin", "28 States"],
];

interface TickerIconProps {
  name: string;
  className?: string;
}

function TickerIcon({ name, className = "h-5 w-5" }: TickerIconProps) {
  if (name === "book") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2zM4 19V5M9 7h6" />
      </svg>
    );
  }
  if (name === "cap") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M2 9l10-5 10 5-10 5zM6 11.5V16c3 2.5 9 2.5 12 0v-4.5" />
      </svg>
    );
  }
  if (name === "school") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 21V9l9-6 9 6v12M9 21v-6h6v6M3 21h18" />
      </svg>
    );
  }
  if (name === "globe") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
      </svg>
    );
  }
  if (name === "sun") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" />
      </svg>
    );
  }
  if (name === "blocks") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <rect x="3" y="12" width="8" height="8" rx="1.5" />
        <rect x="13" y="12" width="8" height="8" rx="1.5" />
        <rect x="8" y="3" width="8" height="8" rx="1.5" />
      </svg>
    );
  }
  if (name === "bulb") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 00-4-10z" />
      </svg>
    );
  }
  if (name === "pencil") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3" />
      </svg>
    );
  }
  if (name === "atom") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="1.5" />
        <ellipse cx="12" cy="12" rx="10" ry="4" />
        <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(60 12 12)" />
        <ellipse cx="12" cy="12" rx="10" ry="4" transform="rotate(120 12 12)" />
      </svg>
    );
  }
  if (name === "star") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
      </svg>
    );
  }
  // pin
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  );
}

export type HeroContent = {
  badge?: string;
  titleLine1?: string;
  titleLine2?: string;
  subtitle?: string;
};

export default function Hero({
  schools = [],
  content,
  heroConfig,
  statsConfig,
  searchConfig,
  tickerConfig,
}: {
  schools?: SearchSchool[];
  content?: HeroContent;
  heroConfig?: HomepageConfig["hero"];
  statsConfig?: HomepageConfig["heroStats"];
  searchConfig?: HomepageConfig["searchCard"];
  tickerConfig?: HomepageConfig["ticker"];
}) {
  const [schoolType, setSchoolType] = useState<SchoolTypeLabel>(DEFAULT_PREF.type);
  const [selectedLocation, setSelectedLocation] = useState("");

  // Animated counters
  const [countSchools, setCountSchools] = useState(0);
  const [countStates, setCountStates] = useState(0);
  const [countParents, setCountParents] = useState(0);

  const bgRef = useRef<HTMLDivElement>(null);

  // Parallax mouse move effect matching Claude artifact
  useEffect(() => {
    function handleMouseMove(e: MouseEvent) {
      if (!bgRef.current) return;
      const x = ((e.clientX / window.innerWidth) - 0.5) * -24;
      const y = ((e.clientY / window.innerHeight) - 0.5) * -16;
      bgRef.current.style.transform = `translate(${x}px, ${y}px)`;
    }
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, []);

  // Stats counter animation matching Claude artifact
  useEffect(() => {
    const duration = 1800;
    const steps = 70;
    const intervalTime = duration / steps;

    let step = 0;
    const timer = setInterval(() => {
      step++;
      const progress = step / steps;
      setCountSchools(Math.round(2500 * progress));
      setCountStates(Math.round(28 * progress));
      setCountParents(Math.round(50000 * progress));

      if (step >= steps) {
        clearInterval(timer);
        setCountSchools(2500);
        setCountStates(28);
        setCountParents(50000);
      }
    }, intervalTime);

    return () => clearInterval(timer);
  }, []);

  // Sync preference with cookie and global events
  useEffect(() => {
    const sync = () => {
      const saved = readPreference();
      if (saved) {
        setSchoolType(saved.type);
        setSelectedLocation(saved.location);
      }
    };
    sync();
    window.addEventListener(PREF_EVENT, sync);
    return () => window.removeEventListener(PREF_EVENT, sync);
  }, []);

  const isBoarding = schoolType === "Boarding Schools" || schoolType === "Engineering Colleges" || schoolType === "Management Colleges";
  const locationLabel = isBoarding ? "State" : "City";

  function changeType(type: SchoolTypeLabel) {
    if (type === schoolType) return;
    setSchoolType(type);
    setSelectedLocation("");
    savePreference({ type, location: "" });
  }

  function chooseSchoolType(type: SchoolTypeLabel) {
    changeType(type);
    openLocationPicker(type);
  }

  const dbSchoolCount = schools.length > 0 ? schools.length : 2500;
  const dbStateCount = schools.length > 0 ? new Set(schools.map((s) => s.state).filter(Boolean)).size || 28 : 28;
  const hBadge = heroConfig?.badge || content?.badge || "A Brighter Future Begins Here";
  const hTitle1 = heroConfig?.titleLine1 || content?.titleLine1 || "Find the School";
  const hTitle2 = heroConfig?.titleLine2 || content?.titleLine2 || "That Feels Right.";
  const hSub = heroConfig?.subtitle || content?.subtitle || "Explore schools, compare facilities and fees, and find a learning environment where your child can learn, grow and shine.";
  const hStyle = heroConfig?.style;

  // Background media (image/video) + animation switches (set in admin: Banner & Text > Hero)
  const mediaType = heroConfig?.bgMediaType === "video" || heroConfig?.bgMediaType === "image" ? heroConfig.bgMediaType : "none";
  const mediaUrl = (heroConfig?.bgMediaUrl || "").trim();
  const mediaOn = mediaType !== "none" && mediaUrl !== "";
  const rawOpacity = Number(heroConfig?.bgMediaOpacity ?? 100);
  const mediaOpacity = (Number.isFinite(rawOpacity) ? Math.min(Math.max(rawOpacity, 0), 100) : 100) / 100;
  const animMode = heroConfig?.bgAnimation === "on" || heroConfig?.bgAnimation === "off" ? heroConfig.bgAnimation : "auto";
  const showAnim = animMode === "on" ? true : animMode === "off" ? false : !mediaOn;
  const showPlane = showAnim && heroConfig?.showAirplane !== false;

  const rawTabs = searchConfig?.tabs && searchConfig.tabs.length > 0
    ? searchConfig.tabs
        .filter((t) => !`${t.type} ${t.shortLabel}`.toLowerCase().includes("play"))
        .map((t) => ({ type: t.type as SchoolTypeLabel, shortLabel: t.shortLabel, icon: t.icon }))
    : schoolTypesConfig;
  const activeTabs = [
    ...rawTabs,
    ...schoolTypesConfig.filter(
      (defTab) => !rawTabs.some((rt) => rt.type === defTab.type)
    ),
  ];

  const activeTicker = tickerConfig?.items && tickerConfig.items.length > 0
    ? tickerConfig.items.filter((it) => !`${it.label}`.toLowerCase().includes("play")).map((it) => [it.icon, it.autoStates ? `${dbStateCount} States` : it.label] as [string, string])
    : tickerPills;

  return (
    <>
      {heroConfig?.visible !== false && (
      <section className="hero-art relative z-40" style={sectionBgStyle(hStyle)}>
        {/* Admin-set background image / video (transparent via opacity) */}
        {mediaOn && (
          <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ opacity: mediaOpacity }} aria-hidden="true">
            {mediaType === "video" ? (
              <video className="h-full w-full object-cover" src={mediaUrl} autoPlay muted loop playsInline preload="auto" />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img className="h-full w-full object-cover" src={mediaUrl} alt="" />
            )}
          </div>
        )}

        {/* Decorative background layer safely clipped to hero section */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden -z-1">
          {/* Rotating Conic Arc Glow */}
          {showAnim && <div className="hero-arc pointer-events-none" />}

          {/* Animated Background Container with Parallax */}
          <div ref={bgRef} className="bg pointer-events-none absolute inset-0 select-none transition-transform duration-300 ease-out">
          {showAnim && (<>
          {/* SVG Flight Trail & Animated Aeroplane (Properly Proportioned) */}
          {showPlane && (
          <svg className="fly absolute inset-0 h-full w-full pointer-events-none" viewBox="0 0 1200 700" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
            <path
              id="p1"
              className="art-trail"
              d="M-40 600 C120 640 260 520 340 470 C420 420 470 520 400 540 C330 560 340 430 470 390 C650 340 800 380 960 250 C1060 170 1140 120 1260 90"
            />
            <g className="art-plane" transform="scale(0.68)">
              <path d="M22 0L-22 -17L-12 0L-22 17Z" />
              <path className="fold" d="M-12 0L22 0M-12 0L-7 9" />
              <animateMotion dur="15s" repeatCount="indefinite" rotate="auto">
                <mpath href="#p1" />
              </animateMotion>
            </g>
          </svg>
          )}

          {/* Twinkling 4-Point Stars */}
          <span className="art-sp" style={{ left: "8%", top: "18%" }}>
            <svg viewBox="0 0 24 24"><path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" /></svg>
          </span>
          <span className="art-sp" style={{ left: "46%", top: "8%", animationDelay: "-1s", color: "#0a69a8" }}>
            <svg viewBox="0 0 24 24"><path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" /></svg>
          </span>
          <span className="art-sp" style={{ left: "92%", top: "55%", animationDelay: "-2s", color: "#7b3fa0" }}>
            <svg viewBox="0 0 24 24"><path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" /></svg>
          </span>
          <span className="art-sp" style={{ left: "30%", top: "88%", animationDelay: "-1.5s" }}>
            <svg viewBox="0 0 24 24"><path d="M12 0c1 7 5 11 12 12-7 1-11 5-12 12-1-7-5-11-12-12 7-1 11-5 12-12z" /></svg>
          </span>

          {/* Floating Educational Doodles (Enlarged & Prominently Visible) */}
          {/* 1. Book */}
          <span className="art-dr" style={{ left: "3%", top: "45%" }}>
            <TickerIcon name="book" className="w-10 h-10 sm:w-11 sm:h-11" />
          </span>
          {/* 2. Cap */}
          <span className="art-dr" style={{ left: "52%", top: "84%", animationDelay: "-5s" }}>
            <TickerIcon name="cap" className="w-10 h-10 sm:w-11 sm:h-11" />
          </span>
          {/* 3. Pencil */}
          <span className="art-dr" style={{ left: "2%", top: "80%", animationDelay: "-2s", color: "#e91e63" }}>
            <TickerIcon name="pencil" className="w-10 h-10 sm:w-11 sm:h-11" />
          </span>
          {/* 4. Bulb */}
          <span className="art-dr" style={{ left: "60%", top: "3%", animationDelay: "-7s", color: "#f5a524" }}>
            <TickerIcon name="bulb" className="w-10 h-10 sm:w-11 sm:h-11" />
          </span>
          {/* 5. Globe */}
          <span className="art-dr" style={{ left: "94%", top: "28%", animationDelay: "-4s", color: "#7b3fa0" }}>
            <TickerIcon name="globe" className="w-10 h-10 sm:w-11 sm:h-11" />
          </span>
          {/* 6. Atom (Rotating) */}
          <span className="art-dr" style={{ left: "42%", top: "91%", animation: "spin 16s linear infinite", color: "#0a69a8" }}>
            <TickerIcon name="atom" className="w-10 h-10 sm:w-11 sm:h-11" />
          </span>

          {/* Floating Pastel Circles */}
          <span className="art-cr" style={{ left: "20%", top: "6%", width: 28, height: 28, borderColor: "#e91e63" }} />
          <span className="art-cr" style={{ left: "76%", top: "91%", width: 38, height: 38, borderColor: "#0a69a8", animationDelay: "-3s" }} />
          <span className="art-cr" style={{ left: "97%", top: "8%", width: 22, height: 22, borderColor: "#f5a524", animationDelay: "-5s" }} />
          <span className="art-cr" style={{ left: "36%", top: "96%", width: 16, height: 16, background: "#7b3fa0", borderColor: "#7b3fa0", animationDelay: "-1s" }} />
          </>)}
        </div>
      </div>

        {/* ================= CENTERED HERO INNER CONTAINER (max-w-[1280px]) ================= */}
        <div className="relative mx-auto grid w-full max-w-[1280px] grid-cols-1 items-center gap-10 lg:gap-12 px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:grid-cols-[1.05fr_1.15fr]">
          {/* ================= LEFT COLUMN ================= */}
          <div>
            {/* Pill Badge */}
            <span className="pill inline-flex items-center gap-2 rounded-full border border-[#dbe6f3] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0a69a8] shadow-sm" style={badgeStyle(hStyle)}>
              <span className="dot" />
              {hBadge}
            </span>

            {/* Heading */}
            <h1 className="mt-4 text-3xl sm:text-4xl lg:text-[46px] xl:text-[50px] font-extrabold leading-[1.12] tracking-tight text-[#0f2742]" style={headingStyle(hStyle)}>
              <span className="l block overflow-hidden pb-[0.2em] -mb-[0.14em]">
                <span className="inline-block animate-[up_0.9s_cubic-bezier(0.2,0.8,0.2,1)_both]">
                  {hTitle1}
                </span>
              </span>
              <span className="l block overflow-hidden pb-[0.2em] -mb-[0.14em]">
                <span className="art-g">
                  {hTitle2}
                </span>
              </span>
            </h1>

            {/* Subtitle */}
            <p className="sub mt-3 max-w-lg text-[15px] sm:text-base leading-relaxed text-[#5b6b80]" style={subtextStyle(hStyle)}>
              {hSub}
            </p>

            {/* Stats Counter Row */}
            {statsConfig?.visible !== false && (
            <div className="stats mt-7 flex flex-wrap gap-6 sm:gap-8" style={sectionBgStyle(statsConfig?.style)}>
              {(statsConfig?.items && statsConfig.items.length > 0 ? statsConfig.items : [
                { label: "Schools listed", value: String(countSchools), auto: true },
                { label: "States covered", value: String(countStates), auto: true },
                { label: "Happy parents", value: String(countParents), auto: false },
              ]).map((st, idx) => {
                let displayVal = st.value;
                if (st.auto) {
                  if (idx === 0) displayVal = `${dbSchoolCount.toLocaleString("en-IN")}+`;
                  else if (idx === 1) displayVal = String(dbStateCount);
                } else if (/^\d+$/.test(String(st.value || "").replace(/,/g, ""))) {
                  displayVal = `${Number(String(st.value).replace(/,/g, "")).toLocaleString("en-IN")}+`;
                }
                return (
                  <div key={idx} className="stat border-l-[3px] border-[#e91e63] pl-3">
                    <b className="block font-heading text-2xl sm:text-[28px] font-extrabold text-[#0f2742] leading-none" style={headingStyle(statsConfig?.style)}>
                      {displayVal}
                    </b>
                    <span className="mt-1 block text-[11px] sm:text-xs font-semibold text-[#64748b]" style={subtextStyle(statsConfig?.style)}>
                      {st.label}
                    </span>
                  </div>
                );
              })}
            </div>
            )}
          </div>

          {/* ================= RIGHT COLUMN (GLASS PANEL) ================= */}
          {searchConfig?.visible !== false && (
          <div className="stage relative z-40 w-full">
            <div className="art-panel relative p-6 sm:p-7 rounded-[24px] w-full shadow-xl" style={sectionBgStyle(searchConfig?.style)}>
              {/* Header */}
              <div className="ph flex items-center justify-between">
                <div>
                  <h2 className="font-heading text-lg sm:text-xl lg:text-[22px] font-bold text-[#0f2742]" style={headingStyle(searchConfig?.style)}>
                    {searchConfig?.title || "Find your ideal school"}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#5b6b80]" style={subtextStyle(searchConfig?.style)}>
                    {searchConfig?.subtitle || "Select a school type to get started."}
                  </p>
                </div>
                <span className="tag rounded-full bg-[#e6f0fa] px-3 py-1 text-xs font-bold text-[#0a69a8]">
                  Start here
                </span>
              </div>

              {/* 3 Tabs */}
              <div className="tabs my-4 grid grid-cols-2 sm:grid-cols-4 gap-2">
                {activeTabs.map(({ type, shortLabel, icon }) => {
                  const active = schoolType === type;
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => chooseSchoolType(type)}
                      className={`tab flex flex-col items-center gap-1.5 rounded-xl border-2 py-3 px-2 text-center font-bold text-xs sm:text-[13px] transition-all duration-200 ${
                        active
                          ? "on border-[#0a69a8] bg-[#e6f0fa] text-[#0a69a8] shadow-sm shadow-[#0a69a8]/15"
                          : "border-[#dbe6f3] bg-white text-[#0f2742] hover:-translate-y-0.5 hover:border-[#0a69a8]"
                      }`}
                    >
                      <span className={`i text-lg sm:text-xl ${active ? "text-[#0a69a8]" : "text-[#5b6b80]"}`}>
                        <TickerIcon name={icon} className="h-5 w-5" />
                      </span>
                      <span className="truncate w-full">{shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* State/City Row */}
              <div
                onClick={() => openLocationPicker(schoolType)}
                className="state flex cursor-pointer items-center gap-3 rounded-xl border border-[#dbe6f3] bg-white/90 p-3 transition hover:border-[#0a69a8] hover:bg-white hover:shadow-sm"
              >
                <div className="art-pin flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#e6f0fa] text-lg text-[#e91e63]">
                  <TickerIcon name="pin" className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <small className="block text-[10px] font-semibold uppercase tracking-wider text-[#5b6b80]">
                    SELECT {locationLabel.toUpperCase()}
                  </small>
                  <b className="mt-0.5 block truncate text-sm sm:text-base font-extrabold text-[#0f2742]">
                    {selectedLocation || (isBoarding ? searchConfig?.statePlaceholder : searchConfig?.cityPlaceholder) || `Choose your ${locationLabel.toLowerCase()}`}
                  </b>
                </div>
                <a className="ml-auto text-xs font-bold text-[#0a69a8] hover:underline">
                  Change
                </a>
              </div>

              {/* Direct School Search Bar */}
              <div className="mt-4 relative z-50">
                <div className="sl mb-1.5 flex items-center justify-between text-[11px] font-bold tracking-wider text-[#0a69a8]">
                  <span>{(searchConfig?.directSearchLabel || "DIRECT SCHOOL SEARCH").toUpperCase()}</span>
                  <i className="normal-case tracking-normal text-[11px] text-[#5b6b80]">Instant profile preview</i>
                </div>
                <SchoolSearchBar
                  schools={schools}
                  schoolType={schoolType}
                  location={selectedLocation}
                  customPlaceholder={searchConfig?.searchPlaceholder}
                />
              </div>
            </div>
          </div>
          )}
        </div>
      </section>
      )}

      {/* ================= RUNNING MARQUEE STRIP ================= */}
      {tickerConfig?.visible !== false && (
      <div className="art-strip relative z-10" style={sectionBgStyle(tickerConfig?.style)}>
        <div className="art-mr">
          <div className="art-track">
            {/* 4 loops for endless smooth continuous scrolling */}
            {[0, 1, 2, 3].map((loopIdx) => (
              <div key={`group-${loopIdx}`} className="inline-flex">
                {activeTicker.map(([ic, text], idx) => (
                  <span key={`pill-${loopIdx}-${idx}`} className="art-pill">
                    <em>
                      <TickerIcon name={ic} className="h-5 w-5 text-white" />
                    </em>
                    <span className="pill-text">{text}</span>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      )}
    </>
  );
}
