"use client";

// Homepage "Top States / Popular Cities" cards. STATIC on purpose (not read from the admin).
//   - Add a place: one line in `states` or `cities` below.
//   - Photo: save your own picture in  public/images/places/  named after the place in small letters
//     with dashes, e.g.  mumbai.jpg   new-delhi.jpg   uttar-pradesh.jpg   (see README.txt in that folder).
//     Photo missing -> a coloured card with the name is shown, nothing breaks.
//   - Click -> listing page opens with that state / city ticked (/boarding-schools/<state>, /day-schools/<city>).
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { savePreference } from "../lib/preferences";
import { typePath } from "../lib/links";
import { slugify } from "../lib/seo";
import Icon from "./Icon";
import { badgeStyle, headingStyle, sectionBgStyle, subtextStyle, type HomepageConfig } from "../lib/homepageConfig";

type Place = { name: string; image: string };
const place = (name: string): Place => ({ name, image: `/images/places/${slugify(name)}.jpg` });

const states: Place[] = [
  "Maharashtra",
  "Karnataka",
  "Delhi",
  "Tamil Nadu",
  "Gujarat",
  "Rajasthan",
  "Uttar Pradesh",
  "Madhya Pradesh",
  "Telangana",
  "West Bengal",
  "Uttarakhand",
  "Punjab",
  "Haryana",
  "Kerala",
  "Himachal Pradesh",
  "Goa",
].map(place);

const cities: Place[] = [
  "Mumbai",
  "Bengaluru",
  "Pune",
  "Dehradun",
  "Hyderabad",
  "Jaipur",
  "New Delhi",
  "Chennai",
  "Kolkata",
  "Ahmedabad",
  "Lucknow",
  "Indore",
  "Nashik",
  "Thane",
  "Navi Mumbai",
  "Nagpur",
  "Noida",
  "Gurugram",
  "Chandigarh",
  "Bhopal",
].map(place);

const TINTS = [
  "from-[#0A5C91] to-[#0795DC]",
  "from-[#C8104F] to-[#EC0E58]",
  "from-[#39506B] to-[#6E8BAD]",
  "from-[#0A7BBF] to-[#6ABEEE]",
  "from-[#A34262] to-[#D97798]",
];

function LocationCard({ place, index, onClick }: { place: Place; index: number; onClick: () => void }) {
  const [broken, setBroken] = useState(false);
  const showImg = !broken;
  return (
    // outer: scales with the scroll position (--p = how close to the middle, --d = left/right offset)
    <div
      data-card
      className="w-44 shrink-0 snap-center transition-transform duration-150 ease-out will-change-transform sm:w-52"
      style={{ transform: "scale(calc(0.9 + 0.1 * var(--p, 1)))", opacity: "calc(0.7 + 0.3 * var(--p, 1))" } as React.CSSProperties}
    >
      <div className="vv-border rounded-2xl shadow-md shadow-[#12304A]/10 transition duration-300 hover:-translate-y-1.5 hover:shadow-2xl hover:shadow-[#0A5C91]/25">
      <button
        type="button"
        onClick={onClick}
        className="group relative block h-52 w-full overflow-hidden rounded-[14px] bg-[#DDEAF2] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#EC0E58] sm:h-60"
      >
        {showImg ? (
          <img
            src={place.image}
            alt={`${place.name} schools`}
            loading="lazy"
            onError={() => setBroken(true)}
            // photo slides slightly against the scroll (parallax) and zooms on hover
            style={{ transform: "translateX(calc(var(--d, 0) * -16px)) scale(1.18)" }}
            className="absolute inset-0 h-full w-full object-cover transition-[filter] duration-500 group-hover:brightness-110"
          />
        ) : (
          <div className={`absolute inset-0 bg-gradient-to-br ${TINTS[index % TINTS.length]}`}>
            <span className="absolute -right-3 -top-6 select-none text-[9rem] font-extrabold leading-none text-white/15">{place.name[0]}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B1E2D]/90 via-[#0B1E2D]/20 to-transparent transition-opacity duration-300 group-hover:from-[#0A3A5C]/95" />

        {/* name slides up on hover and reveals "View schools" */}
        <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2 transition-transform duration-300 group-hover:-translate-y-1">
          <div className="min-w-0">
            <span className="block text-lg font-extrabold leading-tight text-white sm:text-xl">{place.name}</span>
            <span className="mt-0.5 block translate-y-1 text-xs font-semibold text-white/80 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
              View schools
            </span>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/95 text-[#0A5C91] transition duration-300 group-hover:rotate-45 group-hover:bg-[#EC0E58] group-hover:text-white">
            <Icon name="arrowUpRight" className="h-5 w-5" />
          </span>
        </div>
      </button>
      </div>
    </div>
  );
}

/** one horizontal row: arrows + swipe; cards near the middle grow, the others shrink a little */
function Row({ items, onPick }: { items: Place[]; onPick: (name: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = ref.current;
    if (!c || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const update = () => {
      const mid = c.scrollLeft + c.clientWidth / 2;
      const half = c.clientWidth / 2;
      c.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
        const d = (el.offsetLeft + el.offsetWidth / 2 - mid) / half; // -1 (left edge) .. 1 (right edge)
        const p = Math.max(0, 1 - Math.min(1, Math.abs(d)));
        el.style.setProperty("--p", p.toFixed(3));
        el.style.setProperty("--d", Math.max(-1.5, Math.min(1.5, d)).toFixed(3));
      });
    };
    const onScroll = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(update); };
    update();
    c.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => { cancelAnimationFrame(raf); c.removeEventListener("scroll", onScroll); window.removeEventListener("resize", onScroll); };
  }, []);

  const scroll = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * 480, behavior: "smooth" });
  const arrow =
    "absolute top-1/2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-[#D6DDE5] bg-white text-[#0A5C91] shadow-lg transition hover:scale-110 hover:bg-[#0A5C91] hover:text-white md:flex";
  return (
    <div className="relative">
      <button type="button" aria-label="Scroll left" onClick={() => scroll(-1)} className={`${arrow} -left-3`}>
        <Icon name="chevronLeft" className="h-5 w-5" />
      </button>
      <div
        ref={ref}
        className="relative flex snap-x snap-proximity gap-4 overflow-x-auto scroll-smooth px-2 py-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {items.map((p, i) => (
          <LocationCard key={p.name} place={p} index={i} onClick={() => onPick(p.name)} />
        ))}
      </div>
      <button type="button" aria-label="Scroll right" onClick={() => scroll(1)} className={`${arrow} -right-3`}>
        <Icon name="chevronRight" className="h-5 w-5" />
      </button>
    </div>
  );
}

export default function PopularLocations({
  stateImages,
  cityImages,
  topStatesConfig,
  popularCitiesConfig,
}: {
  stateImages?: Record<string, string>;
  cityImages?: Record<string, string>;
  topStatesConfig?: HomepageConfig["topStates"];
  popularCitiesConfig?: HomepageConfig["popularCities"];
}) {
  const router = useRouter();
  const [stateTab, setStateTab] = useState<"boarding" | "engineering" | "management">("boarding");
  const [cityTab, setCityTab] = useState<"day" | "boarding" | "engineering" | "management">("day");
  const stateSource = topStatesConfig?.items && topStatesConfig.items.length > 0 ? topStatesConfig.items : states;
  const citySource = popularCitiesConfig?.items && popularCitiesConfig.items.length > 0 ? popularCitiesConfig.items : cities;

  const stateItems = stateSource.map((s) => ({
    name: s.name,
    image: (s.image && s.image.trim()) || stateImages?.[s.name]?.trim() || `/images/places/${slugify(s.name)}.jpg`,
  }));
  const cityItems = citySource.map((c) => ({
    name: c.name,
    image: (c.image && c.image.trim()) || cityImages?.[c.name]?.trim() || `/images/places/${slugify(c.name)}.jpg`,
  }));

  if (topStatesConfig?.visible === false && popularCitiesConfig?.visible === false) return null;

  return (
    <section id="places" className="overflow-hidden bg-gradient-to-b from-[#FAFCFD] via-[#F0F5F8] to-[#EEF5FA] py-12 sm:py-16">
      <div className="mx-auto max-w-[1240px] space-y-14 px-4 sm:px-6 lg:px-8">
        {/* Popular States */}
        {topStatesConfig?.visible !== false && (
        <div style={sectionBgStyle(topStatesConfig?.style)}>
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="inline-flex rounded-full bg-[#FAE5EC] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#C8104F]" style={badgeStyle(topStatesConfig?.style)}>
                {topStatesConfig?.badge || "Explore by state"}
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#12304A] sm:text-4xl" style={headingStyle(topStatesConfig?.style)}>
                {stateTab === "boarding"
                  ? topStatesConfig?.heading || "Top States for Boarding Schools"
                  : stateTab === "engineering"
                  ? "Top States for Engineering Colleges"
                  : "Top States for Management Colleges"}
              </h2>
              <p className="mt-3 text-base leading-7 text-[#5C6A7B]" style={subtextStyle(topStatesConfig?.style)}>
                {stateTab === "boarding"
                  ? topStatesConfig?.subtext || "Explore boarding schools in popular education destinations across India."
                  : stateTab === "engineering"
                  ? "Explore engineering colleges in popular education destinations across India."
                  : "Explore management & MBA colleges in popular education destinations across India."}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 rounded-2xl bg-[#E8EFF6] p-1.5">
              {(
                [
                  { id: "boarding", label: "Boarding Schools" },
                  { id: "engineering", label: "Engineering" },
                  { id: "management", label: "Management" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStateTab(tab.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    stateTab === tab.id ? "bg-white text-[#0A5C91] shadow-sm" : "text-[#5C6A7B] hover:text-[#12304A]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <Row
            items={stateItems}
            onPick={(name) => {
              if (stateTab === "engineering") {
                router.push(`/engineering-college-in-${slugify(name)}`);
                return;
              }
              if (stateTab === "management") {
                router.push(`/management-college-in-${slugify(name)}`);
                return;
              }
              savePreference({ type: "Boarding Schools", location: name });
              router.push(typePath("Boarding School", name));
            }}
          />
        </div>
        )}

        {/* Popular Cities */}
        {popularCitiesConfig?.visible !== false && (
        <div style={sectionBgStyle(popularCitiesConfig?.style)}>
          <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <span className="inline-flex rounded-full bg-[#DDEAF2] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0A5C91]" style={badgeStyle(popularCitiesConfig?.style)}>
                {popularCitiesConfig?.badge || "Explore by city"}
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-[#12304A] sm:text-4xl" style={headingStyle(popularCitiesConfig?.style)}>
                {cityTab === "day"
                  ? popularCitiesConfig?.heading || "Popular Cities for Day Schools"
                  : cityTab === "boarding"
                  ? "Popular Cities for Boarding Schools"
                  : cityTab === "engineering"
                  ? "Popular Cities for Engineering Colleges"
                  : "Popular Cities for Management Colleges"}
              </h2>
              <p className="mt-3 text-base leading-7 text-[#5C6A7B]" style={subtextStyle(popularCitiesConfig?.style)}>
                {cityTab === "day"
                  ? popularCitiesConfig?.subtext || "Discover day schools across India's leading education destinations."
                  : cityTab === "boarding"
                  ? "Discover boarding schools across India's leading education destinations."
                  : cityTab === "engineering"
                  ? "Discover top engineering colleges across India's leading cities."
                  : "Discover top MBA & management colleges across India's leading cities."}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 rounded-2xl bg-[#E8EFF6] p-1.5">
              {(
                [
                  { id: "day", label: "Day Schools" },
                  { id: "boarding", label: "Boarding Schools" },
                  { id: "engineering", label: "Engineering" },
                  { id: "management", label: "Management" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCityTab(tab.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    cityTab === tab.id ? "bg-white text-[#0A5C91] shadow-sm" : "text-[#5C6A7B] hover:text-[#12304A]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          <Row
            items={cityItems}
            onPick={(name) => {
              if (cityTab === "boarding") {
                savePreference({ type: "Boarding Schools", location: name });
                router.push(typePath("Boarding School", name));
                return;
              }
              if (cityTab === "engineering") {
                router.push(`/engineering-college-in-${slugify(name)}`);
                return;
              }
              if (cityTab === "management") {
                router.push(`/management-college-in-${slugify(name)}`);
                return;
              }
              savePreference({ type: "Day Schools", location: name });
              router.push(typePath("Day School", name));
            }}
          />
        </div>
        )}
      </div>
    </section>
  );
}
