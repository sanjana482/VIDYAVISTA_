"use client";

import { useRouter } from "next/navigation";
import { openLocationPicker } from "../lib/places";
import { getSavedLocationFor, savePreference } from "../lib/preferences";
import { slugify } from "../lib/seo";
import Icon from "./Icon";
import {
  badgeStyle,
  headingStyle,
  sectionBgStyle,
  subtextStyle,
  type HomepageConfig,
} from "../lib/homepageConfig";

const defaultCategories = [
  {
    key: "boarding",
    title: "Boarding Schools",
    description: "Discover schools with residential facilities.",
    icon: "school",
    color: "bg-[#FAE5EC]",
    iconBg: "bg-[#F0C7D5]",
    textColor: "text-[#C8104F]",
    prefType: "Boarding Schools" as const,
    link: "/boarding-schools",
  },
  {
    key: "day",
    title: "Day Schools",
    description: "Explore schools for everyday learning and growth.",
    icon: "sun",
    color: "bg-[#DDEAF2]",
    iconBg: "bg-[#A6D8F5]",
    textColor: "text-[#0A5C91]",
    prefType: "Day Schools" as const,
    link: "/schools?type=Day+School",
  },
  {
    key: "engineering",
    title: "Engineering Colleges",
    description: "Compare top B.Tech & M.Tech campuses across India.",
    icon: "graduation",
    color: "bg-[#EEF6FC]",
    iconBg: "bg-[#BCE3FA]",
    textColor: "text-[#0A5C91]",
    prefType: "Engineering Colleges" as const,
    link: "/schools?type=Engineering",
  },
  {
    key: "management",
    title: "Management Colleges",
    description: "Explore MBA & PGDM B-Schools with placement insights.",
    icon: "trending",
    color: "bg-[#FDF0F5]",
    iconBg: "bg-[#F7C6D8]",
    textColor: "text-[#C8104F]",
    prefType: "Management Colleges" as const,
    link: "/schools?type=Management",
  },
];

export default function Categories({ config }: { config?: HomepageConfig["findYourFit"] } = {}) {
  const router = useRouter();

  if (config?.visible === false) return null;

  const cmsCards = (config?.cards || []).filter(
    (c) => !`${c.title || ""} ${c.link || ""}`.toLowerCase().includes("play")
  );

  const cards = defaultCategories.map((def) => {
    const match = cmsCards.find((c) => {
      const t = `${c.title || ""} ${c.link || ""}`.toLowerCase();
      return t.includes(def.key);
    });
    if (!match) {
      return { ...def, image: "" };
    }
    const cleanLink =
      match.link && !match.link.toLowerCase().includes("play") && match.link.startsWith("/")
        ? match.link
        : def.link;
    return {
      ...def,
      title: match.title || def.title,
      description: match.description || def.description,
      image: match.image || "",
      link: cleanLink,
    };
  });

  function exploreCategory(item: (typeof cards)[number]) {
    const savedLoc = getSavedLocationFor(item.prefType);
    if (!savedLoc) {
      openLocationPicker(item.prefType);
      return;
    }
    savePreference({ type: item.prefType, location: savedLoc });
    const locSlug = slugify(savedLoc);
    if (item.key === "boarding") router.push(`/boarding-school-in-${locSlug}`);
    else if (item.key === "day") router.push(`/day-school-in-${locSlug}`);
    else if (item.key === "engineering") router.push(`/engineering-college-in-${locSlug}`);
    else if (item.key === "management") router.push(`/management-college-in-${locSlug}`);
    else router.push(item.link);
  }

  return (
    <section className="relative overflow-hidden bg-[#FAFCFD] py-12 sm:py-16" style={sectionBgStyle(config?.style)}>
      <div className="pointer-events-none absolute -right-24 top-10 h-64 w-64 rounded-full bg-[#FFC2D4]/30 blur-3xl" />
      <div className="pointer-events-none absolute -left-24 bottom-0 h-64 w-64 rounded-full bg-[#A6D8F5]/30 blur-3xl" />
      <div className="relative mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <span
              className="inline-flex rounded-full bg-[#DDEAF2] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-[#0A5C91]"
              style={badgeStyle(config?.style)}
            >
              {config?.badge || "Find Your Fit"}
            </span>
            <h2
              className="mt-4 text-3xl font-extrabold tracking-tight text-[#12304A] sm:text-4xl"
              style={headingStyle(config?.style)}
            >
              {config?.heading && !config.heading.toLowerCase().includes("play") ? (
                config.heading
              ) : (
                <>
                  Explore Schools
                  <span className="block text-[#0A7BBF]">Your Way</span>
                </>
              )}
            </h2>
            <p className="mt-4 max-w-xl leading-7 text-[#5C6A7B]" style={subtextStyle(config?.style)}>
              {config?.subtext ||
                "Every student learns differently. Explore school & college categories and discover the right fit for your family."}
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((category) => (
            <button
              key={category.key}
              type="button"
              onClick={() => exploreCategory(category)}
              className={`group relative overflow-hidden rounded-3xl border border-white ${category.color} p-6 text-left shadow-sm transition duration-300 hover:-translate-y-2 hover:shadow-xl`}
            >
              {category.image && (
                <div className="relative mb-4 h-36 w-full overflow-hidden rounded-2xl">
                  <img
                    src={category.image}
                    alt={category.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
              )}
              <span className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-white/40 transition-transform duration-300 group-hover:scale-125" />
              <div
                className={`relative flex h-16 w-16 items-center justify-center rounded-2xl ${category.iconBg} text-3xl shadow-sm transition-transform duration-300 group-hover:rotate-3 group-hover:scale-110`}
              >
                <Icon name={category.icon} className="h-8 w-8" />
              </div>
              <h3 className={`relative mt-6 text-xl font-extrabold ${category.textColor}`}>
                {category.title}
              </h3>
              <p className="relative mt-3 min-h-[72px] text-sm leading-6 text-[#525F6D]">
                {category.description}
              </p>
              <div className={`relative mt-5 flex items-center gap-2 text-sm font-extrabold ${category.textColor}`}>
                Explore category
                <span className="transition-transform group-hover:translate-x-1">
                  →
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
