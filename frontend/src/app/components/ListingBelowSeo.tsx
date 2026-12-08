"use client";

import { useListingSeo } from "../lib/useListingSeo";
import Icon from "./Icon";

export default function ListingBelowSeo() {
  const seo = useListingSeo();
  if (!seo) return null;

  const hasAbout = Boolean(seo.aboutHeading || seo.aboutBody || (seo.highlights && seo.highlights.length > 0));
  if (!hasAbout && !seo.topSchoolsHeading) return null;

  return (
    <section className="border-t border-[#E1E7EE] bg-[#F8FBFE] py-12">
      <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-8 xl:px-12">
        {seo.topSchoolsHeading && (
          <p className="mb-2 text-xs font-extrabold uppercase tracking-[0.16em] text-[#0A5C91]">
            {seo.topSchoolsHeading}
          </p>
        )}
        {seo.aboutHeading && (
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
            {seo.aboutHeading}
          </h2>
        )}
        {seo.aboutBody && (
          <p className="mt-4 max-w-5xl whitespace-pre-line text-sm leading-7 text-[#4E5A68] sm:text-base">
            {seo.aboutBody}
          </p>
        )}
        {seo.highlights && seo.highlights.filter(Boolean).length > 0 && (
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {seo.highlights.filter(Boolean).map((h, i) => (
              <li
                key={i}
                className="flex items-start gap-2.5 rounded-xl border border-[#DCE8F3] bg-white px-4 py-3.5 text-sm font-semibold text-[#0B2A47] shadow-sm"
              >
                <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-[#0795DC]" />
                <span>{h}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
