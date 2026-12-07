import Link from "next/link";
import Navbar from "./Navbar";
import Footer from "./Footer";
import type { CMSPageData } from "../lib/cmsApi";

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

  const updatedDate = page.updated_at
    ? new Date(page.updated_at).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      })
    : null;

  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      {/* Hero Header */}
      <section className="bg-gradient-to-b from-[#EEF4FA] to-white py-12 sm:py-16 border-b border-[#D6DDE5]/60">
        <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-[#E1F1FA] border border-[#BDE0F5] px-3.5 py-1 text-xs font-bold text-[#0A5C91]">
              <span>{defaultBadge}</span>
            </div>
            {updatedDate && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Updated at: {updatedDate}
              </span>
            )}
          </div>

          <h1 className="mt-4 text-3xl sm:text-4xl lg:text-5xl font-black text-[#0B2A47] tracking-tight leading-[1.15] max-w-4xl">
            {page.title}
          </h1>

          {page.subtitle && (
            <p className="mt-3 max-w-3xl text-base sm:text-lg text-[#4E5A68] leading-relaxed">
              {page.subtitle}
            </p>
          )}

          {page.content_html && (
            <div
              className="vv-prose mt-6 max-w-4xl text-base text-[#4E5A68] leading-relaxed"
              dangerouslySetInnerHTML={{ __html: page.content_html }}
            />
          )}

          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/schools"
              className="inline-flex items-center gap-2 rounded-xl bg-[#0795DC] px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-[#0A5C91] transition"
            >
              <span>Explore All Schools</span>
              <span>&rarr;</span>
            </Link>
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 rounded-xl border border-[#D6DDE5] bg-white px-5 py-3 text-sm font-bold text-[#0B2A47] hover:border-[#0795DC] transition"
            >
              <span>Compare Schools</span>
            </Link>
          </div>
        </div>
      </section>

      {support && (
        <section className="py-8 border-b border-[#E1E7EE] bg-[#F8FBFE]">
          <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 grid gap-4 sm:grid-cols-3">
            <a href={`tel:${support.phone.replace(/[^+\d]/g, "")}`} className="flex items-center gap-4 rounded-2xl border border-[#DCE8F3] bg-white p-5 shadow-sm hover:border-[#0795DC] transition">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#E1F1FA] text-[#0A5C91] font-bold">📞</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Support Phone</p>
                <p className="text-sm font-extrabold text-[#0B2A47] mt-0.5">{support.phone}</p>
              </div>
            </a>
            <a href={`https://wa.me/${support.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 rounded-2xl border border-[#DCE8F3] bg-white p-5 shadow-sm hover:border-[#25D366] transition">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D] font-bold">💬</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">WhatsApp Helpline</p>
                <p className="text-sm font-extrabold text-[#0B2A47] mt-0.5">{support.phone}</p>
              </div>
            </a>
            <a href={`mailto:${support.email}`} className="flex items-center gap-4 rounded-2xl border border-[#DCE8F3] bg-white p-5 shadow-sm hover:border-[#EC0E58] transition">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#FDF2F6] text-[#EC0E58] font-bold">✉️</span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#64748B]">Support Email</p>
                <p className="text-sm font-extrabold text-[#0B2A47] mt-0.5">{support.email}</p>
              </div>
            </a>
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
      {page.faqs && page.faqs.length > 0 && (
        <section className="py-12 bg-[#F8FBFE] border-t border-[#E1E7EE]">
          <div className="mx-auto max-w-[1000px] px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-8">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0B2A47]">
                Frequently Asked Questions
              </h2>
            </div>
            <div className="space-y-4">
              {page.faqs.map((faq, fIdx) => (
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

      {children}

      <Footer />
    </main>
  );
}
