import Link from "next/link";
import { badgeStyle, buttonStyle, headingStyle, sectionBgStyle, subtextStyle, type HomepageConfig } from "../lib/homepageConfig";

export default function ForSchoolsBand({ config }: { config?: HomepageConfig["forSchoolsCta"] } = {}) {
  if (config?.visible === false) return null;
  return (
    <section className="bg-white py-12 sm:py-16" style={sectionBgStyle(config?.style)}>
      <div className="mx-auto grid max-w-[1240px] items-center gap-8 px-4 sm:px-6 lg:grid-cols-[1.2fr_0.8fr] lg:px-8">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#EC0E58]" style={badgeStyle(config?.style)}>
            {config?.badge || "For schools"}
          </p>
          <h2 className="mt-3 text-3xl font-medium tracking-tight text-[#172433] sm:text-4xl" style={headingStyle(config?.style)}>
            {config?.heading || "Put your campus where parents already compare."}
          </h2>
          <p className="mt-4 max-w-xl text-base leading-7 text-[#5C6A7B]" style={subtextStyle(config?.style)}>
            {config?.description || "Claim the profile, update fees and photos, and answer enquiries from one desk."} {config?.bullet ?? "Parents see a verified listing, not a brochure PDF."}
          </p>
        </div>
        <div className="flex flex-wrap gap-3 lg:justify-end">
          <Link
            href={config?.button1?.link || "/login?role=school"}
            className="vv-btn inline-flex rounded-full bg-[#172433] px-6 py-3.5 text-sm font-semibold text-white"
            style={buttonStyle(config?.style)}
          >
            {config?.button1?.text || "Open institution portal"}
          </Link>
          <Link
            href={config?.button2?.link || "/schools"}
            className="inline-flex rounded-full border border-[#E7DFD4] px-6 py-3.5 text-sm font-semibold text-[#172433] hover:border-[#172433]"
          >
            {config?.button2?.text || "See a live listing"}
          </Link>
        </div>
      </div>
    </section>
  );
}
