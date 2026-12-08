import Link from "next/link";
import Navbar from "./Navbar";
import Footer from "./Footer";
import Icon from "./Icon";
import type { CMSPageData } from "../lib/cmsApi";

function StepIcon({ icon }: { icon?: string }) {
  if (!icon) return null;
  if (icon.startsWith("http") || icon.startsWith("/") || icon.startsWith("data:")) {
    return <img src={icon} alt="" className="h-8 w-8 rounded-lg object-cover border border-[#DCE8F3]" />;
  }
  if (/^[a-zA-Z0-9_-]+$/.test(icon)) {
    return (
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0F7FC] text-[#0A5C91]">
        <Icon name={icon as any} className="h-4 w-4" />
      </span>
    );
  }
  return <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F0F7FC] text-base">{icon}</span>;
}

export default function CMSPageLayout({
  page,
  defaultBadge = "Admission Resource",
  support,
  children,
}: {
  page: CMSPageData | null;
  defaultBadge?: string;
  support?: { phone: string; whatsapp: string; email: string };
  children?: React.ReactNode;
}) {
  if (!page) {
    return (
      <main className="min-h-screen bg-white">
        <Navbar />
        {children ? (
          children
        ) : (
          <section className="bg-gradient-to-b from-[#EEF4FA] to-white py-16 text-center">
            <h1 className="text-3xl font-black text-[#0B2A47]">Loading Content...</h1>
          </section>
        )}
        <Footer />
      </main>
    );
  }

  const secObj = page.sections && !Array.isArray(page.sections) ? (page.sections as Record<string, any>) : null;
  const isStudio = Boolean(secObj && ("hero" in secObj || "steps" in secObj || "faq" in secObj || "pageSettings" in secObj));
  const studioHero = isStudio ? secObj?.hero || {} : null;
  const heroVisible = studioHero ? studioHero.visible !== false : true;
  const styleCfg = (isStudio && secObj?.style) || {};
  const ctaCfg = (isStudio && secObj?.cta) || null;
  const grievanceCfg = (isStudio && secObj?.grievance) || null;

  const tagVisible = studioHero ? studioHero.tag?.visible !== false : true;
  const tagText = (studioHero?.tag?.text ?? defaultBadge) || defaultBadge;

  const udCfg = studioHero?.updatedDate || { visible: true, mode: "auto", manualDate: "", label: "Updated at:" };
  const dateVisible = udCfg.visible !== false;
  const dateLabel = udCfg.label ?? "Updated at:";
  const rawDate = udCfg.mode === "manual" && udCfg.manualDate ? udCfg.manualDate : page.updated_at;
  const updatedDate = rawDate
    ? new Date(rawDate).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;

  const effDateCfg = studioHero?.effectiveDate;
  const effDateText =
    effDateCfg?.visible && effDateCfg?.date
      ? new Date(effDateCfg.date).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
      : null;

  const headingText = studioHero?.heading || page.title;
  const subtitleText = studioHero?.subtitle !== undefined ? studioHero.subtitle : page.subtitle;
  const introText = studioHero?.intro !== undefined ? studioHero.intro : page.content_html;
  const heroBg = studioHero?.bgImage || "";

  const buttons: { text: string; link: string; visible?: boolean }[] = isStudio && Array.isArray(secObj?.buttons)
    ? secObj.buttons
    : [
        { text: "Explore All Schools →", link: "/schools", visible: true },
        { text: "Compare Schools", link: "/compare", visible: true },
      ];

  const contactExtra = isStudio && secObj?.contactExtra ? secObj.contactExtra : null;
  const effSupport = contactExtra
    ? {
        visible: contactExtra.visible !== false,
        phone: contactExtra.supportPhone || support?.phone || "+91 91723 93083",
        secondaryPhone: contactExtra.secondaryPhone || "",
        whatsapp: contactExtra.whatsapp || support?.whatsapp || "9172393083",
        email: contactExtra.supportEmail || support?.email || "hello@vidyavista.in",
        admissionsEmail: contactExtra.admissionsEmail || "",
        officeHours: contactExtra.officeHours || "",
        responseTime: contactExtra.responseTime || "",
      }
    : support
      ? { ...support, visible: true, secondaryPhone: "", admissionsEmail: "", officeHours: "", responseTime: "" }
      : null;

  const studioSteps: { number?: string; title?: string; body?: string; description?: string; points?: string[]; image?: string; icon?: string; buttonText?: string; buttonLink?: string }[] =
    isStudio && Array.isArray(secObj?.steps) ? secObj.steps : [];

  const faqHeading = (isStudio && secObj?.faq?.heading) || "Frequently Asked Questions";
  const resolvedFaqs =
    page.faqs && page.faqs.length > 0
      ? page.faqs
      : isStudio && Array.isArray(secObj?.faq?.items)
        ? secObj.faq.items.map((it: any) => ({ q: it.question || it.q || "", a: it.answer || it.a || "" }))
        : [];

  return (
    <main className="min-h-screen bg-white" style={{ backgroundColor: styleCfg.bgColor || undefined, fontFamily: styleCfg.bodyFont || undefined }}>
      <Navbar />

      {/* Hero Header */}
      {heroVisible && (
      <section
        className="relative bg-gradient-to-b from-[#EEF4FA] to-white py-12 sm:py-16 border-b border-[#D6DDE5]/60"
        style={heroBg ? { backgroundImage: `linear-gradient(rgba(238,244,250,0.92), rgba(255,255,255,0.96)), url(${heroBg})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined}
      >
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between flex-wrap gap-3">
            {tagVisible ? (
              <div className="inline-flex items-center gap-2 rounded-full bg-[#E1F1FA] border border-[#BDE0F5] px-3.5 py-1 text-xs font-bold text-[#0A5C91]">
                <span>{tagText}</span>
              </div>
            ) : <span />}
            <div className="flex flex-wrap items-center gap-4">
              {effDateText && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                  {effDateCfg?.label || "Effective date:"} {effDateText}
                </span>
              )}
              {dateVisible && updatedDate && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  {dateLabel} {updatedDate}
                </span>
              )}
            </div>
          </div>

          <h1
            className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-black text-[#0B2A47] tracking-tight leading-[1.15] max-w-4xl"
            style={{ color: styleCfg.headingColor || undefined, fontFamily: styleCfg.headingFont || undefined }}
          >
            {headingText}
          </h1>

          {subtitleText && (
            <p className="mt-3 max-w-3xl text-base sm:text-lg text-[#4E5A68] leading-relaxed" style={{ color: styleCfg.subtextColor || undefined }}>
              {subtitleText}
            </p>
          )}

          {introText && (
            <div
              className="vv-prose mt-6 max-w-4xl whitespace-pre-line text-base text-[#4E5A68] leading-relaxed"
              style={{ color: styleCfg.subtextColor || undefined }}
              dangerouslySetInnerHTML={{ __html: introText }}
            />
          )}

          {buttons.some((b) => b.visible !== false && b.text) && (
            <div className="mt-6 flex flex-wrap gap-3">
              {buttons.map((btn, idx) => {
                if (btn.visible === false || !btn.text) return null;
                const isPrimary = idx === 0;
                return (
                  <Link
                    key={idx}
                    href={btn.link || "/schools"}
                    style={isPrimary && styleCfg.buttonColor ? { backgroundColor: styleCfg.buttonColor } : undefined}
                    className={
                      isPrimary
                        ? "inline-flex items-center gap-2 rounded-xl bg-[#0795DC] px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-[#0A5C91] transition"
                        : "inline-flex items-center gap-2 rounded-xl border border-[#D6DDE5] bg-white px-5 py-3 text-sm font-bold text-[#0B2A47] hover:border-[#0795DC] transition"
                    }
                  >
                    <span>{btn.text}</span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>
      )}

      {/* Auto Table of Contents (Legal / Long pages) */}
      {grievanceCfg?.showToc && studioSteps.length > 0 && (
        <section className="border-b border-[#E1E7EE] bg-[#F8FBFE] py-6">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <p className="text-xs font-extrabold uppercase tracking-wider text-[#0A5C91] mb-3">Table of Contents</p>
            <div className="flex flex-wrap gap-2">
              {studioSteps.map((st, i) => (
                <a
                  key={i}
                  href={`#sec-${i + 1}`}
                  className="rounded-lg border border-[#DCE8F3] bg-white px-3 py-1.5 text-xs font-bold text-[#0B2A47] hover:border-[#0795DC] hover:text-[#0A5C91] transition"
                >
                  {st.title || `Section ${i + 1}`}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      {effSupport && effSupport.visible && (
        <section className="py-8 border-b border-[#E1E7EE] bg-[#F8FBFE]">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {effSupport.phone && (
              <a href={`tel:${effSupport.phone.replace(/[^+\d]/g, "")}`} className="flex items-center gap-4 rounded-2xl border border-[#DCE8F3] bg-white p-5 shadow-sm hover:border-[#0795DC] transition">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E1F1FA] text-[#0A5C91] font-bold">📞</span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Support Phone</p>
                  <p className="text-sm font-extrabold text-[#0B2A47] mt-0.5">{effSupport.phone}</p>
                  {effSupport.secondaryPhone && <p className="text-xs font-semibold text-[#4E5A68] mt-0.5">{effSupport.secondaryPhone}</p>}
                </div>
              </a>
            )}
            {effSupport.whatsapp && (
              <a href={`https://wa.me/${effSupport.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl border border-[#DCE8F3] bg-white p-5 shadow-sm hover:border-[#25D366] transition">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D] font-bold">💬</span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">WhatsApp Helpline</p>
                  <p className="text-sm font-extrabold text-[#0B2A47] mt-0.5">{effSupport.whatsapp}</p>
                  {effSupport.officeHours && <p className="text-xs text-[#64748B] mt-0.5">{effSupport.officeHours}</p>}
                </div>
              </a>
            )}
            {effSupport.email && (
              <a href={`mailto:${effSupport.email}`} className="flex items-center gap-4 rounded-2xl border border-[#DCE8F3] bg-white p-5 shadow-sm hover:border-[#EC0E58] transition">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F6] text-[#EC0E58] font-bold">✉️</span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Support Email</p>
                  <p className="text-sm font-extrabold text-[#0B2A47] mt-0.5">{effSupport.email}</p>
                  {effSupport.admissionsEmail && <p className="text-xs font-semibold text-[#4E5A68] mt-0.5">Admissions: {effSupport.admissionsEmail}</p>}
                  {effSupport.responseTime && <p className="text-xs text-[#64748B] mt-0.5">{effSupport.responseTime}</p>}
                </div>
              </a>
            )}
          </div>
        </section>
      )}

      {/* Studio Guide Steps / Sections */}
      {studioSteps.length > 0 && (
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className={`grid gap-8 ${grievanceCfg?.showToc ? "lg:grid-cols-1 max-w-4xl mx-auto" : "lg:grid-cols-2"}`}>
              {studioSteps.map((st, idx) => {
                const bodyHtml = st.body !== undefined ? st.body : st.description || "";
                return (
                  <div
                    id={`sec-${idx + 1}`}
                    key={idx}
                    className="scroll-mt-24 rounded-2xl border border-[#E1E7EE] bg-white p-6 sm:p-8 shadow-sm hover:border-[#0795DC]/40 transition"
                  >
                    {st.image && (
                      <div className="mb-4 overflow-hidden rounded-xl bg-[#EEF4FA]">
                        <img src={st.image} alt={st.title || ""} className="h-48 w-full object-cover" />
                      </div>
                    )}
                    <div className="mb-3 flex items-center gap-3">
                      <div className="inline-flex h-8 min-w-[2rem] px-2 items-center justify-center rounded-lg bg-[#E1F1FA] text-xs font-bold text-[#0A5C91]">
                        {st.number || String(idx + 1).padStart(2, "0")}
                      </div>
                      <StepIcon icon={st.icon} />
                    </div>
                    <h3 className="text-xl font-bold text-[#0B2A47]" style={{ color: styleCfg.headingColor || undefined }}>
                      {st.title}
                    </h3>
                    {bodyHtml && (
                      <div
                        className="vv-prose mt-2 whitespace-pre-line text-sm leading-relaxed text-[#4E5A68]"
                        style={{ color: styleCfg.subtextColor || undefined }}
                        dangerouslySetInnerHTML={{ __html: bodyHtml }}
                      />
                    )}
                    {Array.isArray(st.points) && st.points.filter(Boolean).length > 0 && (
                      <ul className="mt-4 space-y-2 border-t border-[#F1F5F9] pt-4">
                        {st.points.filter(Boolean).map((pt, pIdx) => (
                          <li key={pIdx} className="flex items-start gap-2 text-xs sm:text-sm text-[#4E5A68]">
                            <span className="text-[#0795DC] mt-0.5 font-bold">&#10003;</span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {st.buttonText && (
                      <div className="mt-4">
                        <Link
                          href={st.buttonLink || "/schools"}
                          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0A5C91] hover:text-[#EC0E58] transition"
                        >
                          <span>{st.buttonText}</span>
                          <span>&rarr;</span>
                        </Link>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Main Content Sections */}
      {Array.isArray(page.sections) && page.sections.length > 0 && (
        <section className="py-12 sm:py-16">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-2">
              {page.sections.map((sec, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-[#E1E7EE] bg-white p-6 sm:p-8 shadow-sm hover:border-[#0795DC]/40 transition"
                >
                  {sec.image && (
                    <div className="mb-4 overflow-hidden rounded-xl bg-[#EEF4FA]">
                      <img src={sec.image} alt={sec.title} className="h-48 w-full object-cover" />
                    </div>
                  )}
                  <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E1F1FA] text-xs font-bold text-[#0A5C91] mb-3">
                    0{idx + 1}
                  </div>
                  <h3 className="text-xl font-bold text-[#0B2A47]">
                    {sec.title}
                  </h3>
                  {sec.html ? (
                    <div
                      className="vv-prose mt-2 text-sm leading-relaxed text-[#4E5A68]"
                      dangerouslySetInnerHTML={{ __html: sec.html }}
                    />
                  ) : sec.body ? (
                    <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-[#4E5A68]">
                      {sec.body}
                    </p>
                  ) : null}
                  {sec.table && (sec.table.headers?.length || sec.table.rows?.length) ? (
                    <div className="mt-4 overflow-x-auto rounded-xl border border-[#E1E7EE]">
                      <table className="w-full text-left text-xs sm:text-sm">
                        {Array.isArray(sec.table.headers) && sec.table.headers.length > 0 && (
                          <thead className="bg-[#F0F7FC] text-[#0A5C91] font-bold">
                            <tr>
                              {sec.table.headers.map((h: string, hi: number) => (
                                <th key={hi} className="px-3.5 py-2.5 border-b border-[#E1E7EE]">{h}</th>
                              ))}
                            </tr>
                          </thead>
                        )}
                        {Array.isArray(sec.table.rows) && sec.table.rows.length > 0 && (
                          <tbody className="divide-y divide-[#F1F5F9]">
                            {sec.table.rows.map((row: string[], ri: number) => (
                              <tr key={ri} className="hover:bg-[#F8FBFE]">
                                {row.map((cell: string, ci: number) => (
                                  <td key={ci} className="px-3.5 py-2.5 text-[#4E5A68]">{cell}</td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        )}
                      </table>
                    </div>
                  ) : null}
                  {Array.isArray(sec.points) && sec.points.length > 0 && (
                    <ul className="mt-4 space-y-2 border-t border-[#F1F5F9] pt-4">
                      {sec.points.map((pt: string, pIdx: number) => (
                        <li key={pIdx} className="flex items-start gap-2 text-xs sm:text-sm text-[#4E5A68]">
                          <span className="text-[#0795DC] mt-0.5 font-bold">&#10003;</span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* FAQs Section */}
      {resolvedFaqs.length > 0 && (
        <section className="py-12 bg-[#F8FBFE] border-t border-[#E1E7EE]">
          <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A47]">
                {faqHeading}
              </h2>
            </div>
            <div className="space-y-4">
              {resolvedFaqs.map((faq: { q: string; a: string }, fIdx: number) => (
                <div
                  key={fIdx}
                  className="rounded-xl border border-[#D6DDE5] bg-white p-5 shadow-sm"
                >
                  <h4 className="font-bold text-[#0B2A47] text-base">
                    {faq.q}
                  </h4>
                  <p className="mt-2 text-sm text-[#4E5A68] leading-relaxed">
                    {faq.a}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Grievance / Legal Contact Block */}
      {grievanceCfg?.visible && (
        <section className="py-10 border-t border-[#E1E7EE] bg-[#F8FBFE]">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
            <div className="rounded-2xl border border-[#DCE8F3] bg-white p-6 sm:p-8 shadow-sm">
              <h3 className="text-lg font-extrabold text-[#0B2A47]">{grievanceCfg.officerName || "Grievance & Privacy Contact"}</h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-3 text-sm text-[#4E5A68]">
                {grievanceCfg.email && (
                  <div>
                    <p className="text-xs font-bold uppercase text-[#64748B]">Grievance Email</p>
                    <a href={`mailto:${grievanceCfg.email}`} className="font-bold text-[#0A5C91]">{grievanceCfg.email}</a>
                  </div>
                )}
                {grievanceCfg.phone && (
                  <div>
                    <p className="text-xs font-bold uppercase text-[#64748B]">Phone</p>
                    <p className="font-bold text-[#0B2A47]">{grievanceCfg.phone}</p>
                  </div>
                )}
                {grievanceCfg.address && (
                  <div>
                    <p className="text-xs font-bold uppercase text-[#64748B]">Address</p>
                    <p>{grievanceCfg.address}</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* CTA Block */}
      {ctaCfg?.visible && (
        <section className="py-12 bg-gradient-to-r from-[#091E33] via-[#0A5C91] to-[#0795DC] text-white">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl font-black text-white">{ctaCfg.heading}</h2>
              {ctaCfg.description && <p className="mt-1.5 text-sm text-sky-100">{ctaCfg.description}</p>}
            </div>
            {ctaCfg.buttonText && (
              <Link
                href={ctaCfg.buttonLink || "#counselling"}
                className="shrink-0 rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-[#0B2A47] shadow-lg hover:bg-[#FFE3EC] transition"
              >
                {ctaCfg.buttonText}
              </Link>
            )}
          </div>
        </section>
      )}

      {children}

      <Footer />
    </main>
  );
}
