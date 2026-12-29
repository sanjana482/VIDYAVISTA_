"use client";

import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_LISTING_EDITORIAL,
  getCategoryHelpline,
  renderLocationEditorialHtml,
  type EditorialCategory,
} from "../lib/editorialPlaceholders";
import { useListingSeoPayload } from "../lib/useListingSeo";
import { useSiteSettings } from "../lib/useSiteSettings";
import Icon from "./Icon";

export default function ListingEditorialBlock({
  variant,
  category,
  locationTitle,
  stateTitle,
  cityName,
  isAllIndia,
}: {
  variant: "top" | "bottom";
  category: EditorialCategory;
  locationTitle?: string;
  stateTitle?: string;
  cityName?: string;
  isAllIndia?: boolean;
}) {
  const payload = useListingSeoPayload();
  const { basicSettings } = useSiteSettings();
  const editorial = payload?.editorial || DEFAULT_LISTING_EDITORIAL;
  const helpline = getCategoryHelpline(basicSettings, category, payload?.helplines);

  const [expanded, setExpanded] = useState<boolean>(!!DEFAULT_LISTING_EDITORIAL.introDefaultExpanded);

  useEffect(() => {
    if (payload?.editorial && typeof payload.editorial.introDefaultExpanded === "boolean") {
      setExpanded(payload.editorial.introDefaultExpanded);
    }
  }, [payload?.editorial]);

  const rawHtml = useMemo(() => {
    if (variant === "top") {
      return (editorial.topByCategory?.[category] || "").trim() || DEFAULT_LISTING_EDITORIAL.topByCategory[category];
    }
    return (editorial.bottomByCategory?.[category] || "").trim() || DEFAULT_LISTING_EDITORIAL.bottomByCategory[category];
  }, [variant, category, editorial]);

  const processedHtml = useMemo(
    () =>
      renderLocationEditorialHtml(rawHtml, {
        locationTitle,
        stateTitle,
        cityName,
        isAllIndia,
        phone: helpline.phone,
      }),
    [rawHtml, locationTitle, stateTitle, cityName, isAllIndia, helpline.phone]
  );

  const extractedHeading = useMemo(() => {
    const m = processedHtml.match(/<h2[^>]*>([\s\S]*?)<\/h2>/i);
    return m ? m[1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim() : "";
  }, [processedHtml]);

  const extractedLead = useMemo(() => {
    const m = processedHtml.match(/<p[^>]*>([\s\S]*?)<\/p>/i);
    return m ? m[1].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim() : "";
  }, [processedHtml]);

  if (variant === "top" && editorial.introEnabled === false) return null;
  if (variant === "bottom" && editorial.bottomEnabled === false) return null;
  if (!processedHtml) return null;

  const sharedStyles = (
    <style>{`
      .vv-list-ed h2 {
        font-size: 1.35rem;
        line-height: 1.3;
        font-weight: 800;
        color: #0B2A47;
        margin: 0 0 0.7rem;
      }
      .vv-list-ed h3 {
        font-size: 1.08rem;
        line-height: 1.35;
        font-weight: 800;
        color: #0A5C91;
        margin: 1.35rem 0 0.45rem;
      }
      .vv-list-ed p {
        color: #475569;
        font-size: 0.94rem;
        line-height: 1.72;
        margin: 0 0 0.8rem;
      }
      .vv-list-ed ul {
        margin: 0.45rem 0 0.95rem;
        padding-left: 1.25rem;
      }
      .vv-list-ed ul.vv-chk {
        list-style: none;
        padding-left: 0;
      }
      .vv-list-ed ul.vv-chk li {
        position: relative;
        padding-left: 1.55rem;
        margin-bottom: 0.55rem;
        font-size: 0.92rem;
        line-height: 1.65;
        color: #334155;
      }
      .vv-list-ed ul.vv-chk li::before {
        content: "✓";
        position: absolute;
        left: 0;
        top: 0.1rem;
        width: 1.1rem;
        height: 1.1rem;
        border-radius: 9999px;
        background: #FFF2F6;
        color: #EC0E58;
        font-weight: 900;
        font-size: 0.7rem;
        display: inline-flex;
        align-items: center;
        justify-content: center;
      }
      .vv-list-ed .vv-grid {
        display: grid;
        grid-template-columns: repeat(1, minmax(0, 1fr));
        gap: 0.9rem;
        margin: 1rem 0 1.25rem;
      }
      @media (min-width: 768px) {
        .vv-list-ed .vv-grid {
          grid-template-columns: repeat(2, minmax(0, 1fr));
        }
      }
      .vv-list-ed .vv-box {
        background: #F8FBFE;
        border: 1px solid #DCE8F3;
        border-radius: 0.95rem;
        padding: 1rem 1.1rem;
      }
      .vv-list-ed .vv-box h3 {
        margin: 0 0 0.35rem;
        font-size: 0.98rem;
        color: #0B2A47;
      }
      .vv-list-ed .vv-box p {
        margin: 0;
        font-size: 0.88rem;
        line-height: 1.55;
        color: #475569;
      }
      .vv-list-ed .vv-closing {
        margin-top: 1.35rem;
        border-radius: 1rem;
        border: 1px solid #9ED8F5;
        background: linear-gradient(135deg, #EAF6FD 0%, #FFF5F8 100%);
        padding: 1.15rem 1.35rem;
      }
      .vv-list-ed .vv-closing h3 {
        margin: 0 0 0.35rem;
        color: #0B2A47;
        font-size: 1.05rem;
      }
      .vv-list-ed .vv-closing p {
        margin: 0 0 0.3rem;
        color: #334155;
      }
    `}</style>
  );

  if (variant === "top") {
    return (
      <div className="rounded-2xl border border-[#DCE8F3] bg-white/95 backdrop-blur-sm p-4 shadow-md shadow-[#0B2A47]/5 sm:px-6 sm:py-4">
        {sharedStyles}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF6FD] px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0A5C91]">
              {helpline.label} &amp; Guide
            </span>
            {extractedHeading && (
              <h3 className="mt-1.5 text-base sm:text-lg font-extrabold text-[#0B2A47] leading-snug">
                {extractedHeading}
              </h3>
            )}
            {!expanded && extractedLead && (
              <p className="mt-1 line-clamp-2 text-xs sm:text-sm text-[#4E5A68] leading-relaxed">
                {extractedLead}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <a
              href={`tel:${helpline.telHref}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#9ED8F5] bg-white px-3.5 py-2 text-xs font-extrabold text-[#0A5C91] shadow-sm transition hover:bg-[#EAF6FD]"
            >
              <Icon name="phone" className="h-3.5 w-3.5" /> {helpline.phone}
            </a>
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#0A5C91] px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-[#0795DC]"
            >
              {expanded ? "Hide Guide ↑" : "Read Guide ↓"}
            </button>
          </div>
        </div>
        {expanded && (
          <div
            className="vv-list-ed mt-4 border-t border-[#DCE8F3] pt-4"
            dangerouslySetInnerHTML={{ __html: processedHtml }}
          />
        )}
      </div>
    );
  }

  return (
    <section className="mx-auto max-w-[1720px] px-4 py-8 sm:px-6 lg:px-8 xl:px-12">
      {sharedStyles}
      <div className="rounded-3xl border border-[#DCE8F3] bg-white p-6 shadow-sm sm:p-8 lg:p-10">
        <div
          className="vv-list-ed"
          dangerouslySetInnerHTML={{ __html: processedHtml }}
        />
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#DCE8F3] bg-[#F8FBFE] p-4 sm:px-6">
          <div>
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#EC0E58]">
              {helpline.label}
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#0B2A47]">
              Speak with an admission advisor for fees, seat availability &amp; shortlisting.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={`tel:${helpline.telHref}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0A5C91] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm transition hover:bg-[#0795DC]"
            >
              <Icon name="phone" className="h-4 w-4" /> Call {helpline.phone}
            </a>
            <button
              type="button"
              data-open-counsellor="true"
              data-source={`Listing Editorial (${category})`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#EC0E58] px-4 py-2.5 text-xs sm:text-sm font-extrabold text-white shadow-sm transition hover:bg-[#C8104F]"
            >
              Free Counselling →
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
