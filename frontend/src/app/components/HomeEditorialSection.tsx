"use client";

import { useMemo } from "react";
import {
  DEFAULT_HOME_EDITORIAL,
  getCategoryHelpline,
  renderLocationEditorialHtml,
  type HomeEditorialConfig,
} from "../lib/editorialPlaceholders";
import { badgeStyle, headingStyle, sectionBgStyle, subtextStyle, type SectionStyle } from "../lib/homepageConfig";
import { useSiteSettings } from "../lib/useSiteSettings";
import Icon from "./Icon";

export default function HomeEditorialSection({
  config,
}: {
  config?: HomeEditorialConfig & { style?: SectionStyle };
}) {
  const { basicSettings } = useSiteSettings();
  const visible = config?.visible !== false;
  const helpline = getCategoryHelpline(basicSettings, "boarding");

  const badge = config?.badge || DEFAULT_HOME_EDITORIAL.badge;
  const title = config?.title || DEFAULT_HOME_EDITORIAL.title;
  const subtitle = config?.subtitle || DEFAULT_HOME_EDITORIAL.subtitle;
  const rawHtml = (config?.html || "").trim() || DEFAULT_HOME_EDITORIAL.html;

  const processedHtml = useMemo(
    () => renderLocationEditorialHtml(rawHtml, { locationTitle: "India", isAllIndia: true, phone: helpline.phone }),
    [rawHtml, helpline.phone]
  );

  if (!visible) return null;

  return (
    <section
      className="border-t border-[#E1E7EE] bg-[#F8FBFE] py-14 sm:py-16"
      style={sectionBgStyle(config?.style)}
    >
      <style>{`
        .vv-ed-scope h2 {
          font-size: 1.5rem;
          line-height: 1.25;
          font-weight: 800;
          color: #0B2A47;
          margin: 0 0 0.75rem;
        }
        .vv-ed-scope h3 {
          font-size: 1.15rem;
          line-height: 1.35;
          font-weight: 800;
          color: #0A5C91;
          margin: 1.5rem 0 0.5rem;
        }
        .vv-ed-scope p {
          color: #475569;
          font-size: 0.96rem;
          line-height: 1.75;
          margin: 0 0 0.85rem;
        }
        .vv-ed-scope ul {
          margin: 0.5rem 0 1rem;
          padding-left: 1.25rem;
          color: #334155;
        }
        .vv-ed-scope ul.vv-chk {
          list-style: none;
          padding-left: 0;
        }
        .vv-ed-scope ul.vv-chk li {
          position: relative;
          padding-left: 1.6rem;
          margin-bottom: 0.65rem;
          font-size: 0.95rem;
          line-height: 1.7;
          color: #334155;
        }
        .vv-ed-scope ul.vv-chk li::before {
          content: "✓";
          position: absolute;
          left: 0;
          top: 0.05rem;
          width: 1.15rem;
          height: 1.15rem;
          border-radius: 9999px;
          background: #FFF2F6;
          color: #EC0E58;
          font-weight: 900;
          font-size: 0.72rem;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .vv-ed-scope .vv-grid {
          display: grid;
          grid-template-columns: repeat(1, minmax(0, 1fr));
          gap: 1rem;
          margin: 1.1rem 0 1.4rem;
        }
        @media (min-width: 768px) {
          .vv-ed-scope .vv-grid {
            grid-template-columns: repeat(3, minmax(0, 1fr));
          }
        }
        .vv-ed-scope .vv-box {
          background: #F8FBFE;
          border: 1px solid #DCE8F3;
          border-radius: 1rem;
          padding: 1.15rem 1.25rem;
        }
        .vv-ed-scope .vv-box h3 {
          margin: 0 0 0.45rem;
          font-size: 1rem;
          color: #0B2A47;
        }
        .vv-ed-scope .vv-box p {
          margin: 0;
          font-size: 0.9rem;
          line-height: 1.6;
          color: #475569;
        }
        .vv-ed-scope .vv-closing {
          margin-top: 1.5rem;
          border-radius: 1.15rem;
          border: 1px solid #9ED8F5;
          background: linear-gradient(135deg, #EAF6FD 0%, #FFF5F8 100%);
          padding: 1.35rem 1.5rem;
        }
        .vv-ed-scope .vv-closing h3 {
          margin: 0 0 0.45rem;
          color: #0B2A47;
          font-size: 1.15rem;
        }
        .vv-ed-scope .vv-closing p {
          margin: 0 0 0.35rem;
          color: #334155;
        }
      `}</style>
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="rounded-3xl border border-[#DCE8F3] bg-white p-6 shadow-sm sm:p-10">
          <div className="flex flex-col gap-4 border-b border-[#E1E7EE] pb-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-3xl">
              <span
                className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF2F6] px-3.5 py-1 text-xs font-extrabold uppercase tracking-[0.14em] text-[#EC0E58]"
                style={badgeStyle(config?.style)}
              >
                {badge}
              </span>
              <h2
                className="mt-3 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl"
                style={headingStyle(config?.style)}
              >
                {title}
              </h2>
              {subtitle && (
                <p className="mt-2 text-sm sm:text-base text-[#4E5A68]" style={subtextStyle(config?.style)}>
                  {subtitle}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <a
                href={`tel:${helpline.telHref}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0A5C91] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm transition hover:bg-[#084A74]"
              >
                <Icon name="phone" className="h-4 w-4" /> Call Helpline: {helpline.phone}
              </a>
              <button
                type="button"
                data-open-counsellor="true"
                data-source="Homepage Editorial Guide"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EC0E58] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm transition hover:bg-[#C8104F]"
              >
                Free Counselling →
              </button>
            </div>
          </div>

          <div
            className="vv-ed-scope mt-6"
            dangerouslySetInnerHTML={{ __html: processedHtml }}
          />
        </div>
      </div>
    </section>
  );
}
