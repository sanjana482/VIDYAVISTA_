"use client";

import { useRouter } from "next/navigation";
import { readPreference, savePreference } from "../lib/preferences";
import { badgeStyle, headingStyle, sectionBgStyle, subtextStyle, type HomepageConfig } from "../lib/homepageConfig";

const defaultCategories = [
  {
    title: "Boarding Schools",
    description:
      "Fully residential campuses across India fostering independence, discipline, and holistic growth.",
    tag: "Residential",
    href: "/schools?type=Boarding+School",
    accent: "from-[#0B2A47] to-[#0795DC]",
    badgeCls: "bg-[#EEF8FE] text-[#0B2A47]",
  },
  {
    title: "Day Schools",
    description:
      "Local CBSE, ICSE & IB day campuses with strong academics, sports, and safe transport.",
    tag: "Daily campus",
    href: "/schools?type=Day+School",
    accent: "from-[#0795DC] to-[#38BDF8]",
    badgeCls: "bg-[#EEF8FE] text-[#0A5C91]",
  },
  {
    title: "Engineering Colleges",
    description:
      "Top B.Tech, M.Tech & IIT/NIT campuses compared by JEE/CET cutoffs, fees, and placement CTC.",
    tag: "B.Tech / M.Tech",
    href: "/schools?type=Engineering",
    accent: "from-[#0A5C91] to-[#0795DC]",
    badgeCls: "bg-[#EEF8FE] text-[#0795DC]",
  },
  {
    title: "Management Colleges",
    description:
      "Premier MBA & PGDM business schools compared by CAT/MAT cutoffs, ROI, and corporate recruiters.",
    tag: "MBA / PGDM",
    href: "/schools?type=Management",
    accent: "from-[#EC0E58] to-[#FF6B9A]",
    badgeCls: "bg-[#FFF2F6] text-[#EC0E58]",
  },
];

export default function Categories({ config }: { config?: HomepageConfig["findYourFit"] } = {}) {
  const router = useRouter();

  if (config?.visible === false) return null;

  const cmsMap = new Map(
    (config?.cards || [])
      .filter((c) => !`${c.title} ${c.link}`.toLowerCase().includes("play"))
      .map((c) => [c.title.trim().toLowerCase(), c])
  );

  const categories = defaultCategories.map((cat) => {
    const match = cmsMap.get(cat.title.toLowerCase());
    if (!match) return cat;
    return {
      ...cat,
      description: match.description || cat.description,
      href: match.link && !match.link.toLowerCase().includes("play") ? match.link : cat.href,
    };
  });

  function exploreCategory(item: (typeof categories)[number]) {
    const saved = readPreference();
    savePreference({
      type: item.title as never,
      location: saved?.location || "",
    });
    router.push(item.href);
  }

  return (
    <section className="bg-white py-16 lg:py-20" style={sectionBgStyle(config?.style)}>
      <div className="mx-auto max-w-7xl px-5 lg:px-8">
        <div className="max-w-2xl">
          <span
            className="inline-flex items-center gap-2 rounded-full bg-[#EEF8FE] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0795DC]"
            style={badgeStyle(config?.style)}
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#EC0E58]" />
            {config?.badge || "Find your fit"}
          </span>
          <h2
            className="mt-3 text-3xl font-extrabold tracking-tight text-[#0B2A47] sm:text-4xl"
            style={headingStyle(config?.style)}
          >
            {config?.heading || "Explore Schools & Colleges Your Way"}
          </h2>
          <p className="mt-2.5 text-sm leading-6 text-[#4E5A68] sm:text-base" style={subtextStyle(config?.style)}>
            {config?.subtext ||
              "Pick a school or higher education track to explore verified fees, entrance criteria, and campus reviews."}
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {categories.map((cat) => (
            <button
              key={cat.title}
              type="button"
              onClick={() => exploreCategory(cat)}
              className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#E1E7EE] bg-white p-6 text-left shadow-sm transition duration-200 hover:-translate-y-1 hover:border-[#0795DC]/50 hover:shadow-xl"
            >
              <div className={`pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r ${cat.accent}`} />
              <div>
                <span className={`inline-block rounded-full px-3 py-1 text-[11px] font-extrabold ${cat.badgeCls}`}>
                  {cat.tag}
                </span>
                <h3 className="mt-4 text-xl font-extrabold text-[#0B2A47] group-hover:text-[#0795DC]">
                  {cat.title}
                </h3>
                <p className="mt-2 text-xs leading-5 text-[#4E5A68]">{cat.description}</p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[#EEF2F6] pt-4 text-xs font-extrabold text-[#0B2A47] group-hover:text-[#EC0E58]">
                <span>Explore {cat.title}</span>
                <span>→</span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
