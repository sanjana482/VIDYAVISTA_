import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import Navbar from "../../components/Navbar";
import Footer from "../../components/Footer";
import ListingHelplineBar, { CategoryCallButton } from "../../components/ListingHelplineBar";
import ProfileHero from "../../components/profile/ProfileHero";
import ProfileTabs from "../../components/profile/ProfileTabs";
import EnquirySidebar from "../../components/profile/EnquirySidebar";
import FeeSection from "../../components/profile/FeeSection";
import ReviewSection from "../../components/profile/ReviewSection";
import PhotoGallery from "../../components/profile/PhotoGallery";
import FaqList from "../../components/profile/FaqList";
import ReadMore from "../../components/profile/ReadMore";
import MobileEnquire from "../../components/profile/MobileEnquire";
import ApplyModal from "../../components/profile/ApplyModal";
import { Admission, Contact, Facilities, OwnerCard } from "../../components/profile/StaticSections";
import Icon from "../../components/Icon";
import SchoolViewTracker from "../../components/SchoolViewTracker";
import { BOARD_LABEL, stateFor, type School } from "../../data/schools";
import { fetchSchool, fetchSchoolBySlug, fetchSimilarSchools } from "../../lib/schoolsApi";
import { fetchCMSPage } from "../../lib/cmsApi";
import { resolveSiteSettings } from "../../lib/siteSettings";
import {
  abs, idFromParam, jsonLd, schoolPath, schoolSectionPath, schoolSlug, cityPath, statePath,
  SECTION_LABEL, type Section,
} from "../../lib/seo";
import { getSchoolCategoryPrefix } from "../../lib/urlHelpers";
import { classList, feeRange, feeSlabs, getProfile, lakh, rupee } from "../../data/profile";
import SchoolPreferenceSaver from "../../components/profile/SchoolPreferenceSaver";
import { fullInstitutionName } from "../../lib/editorialPlaceholders";

type SchoolWithViews = School & { views?: number };

export const findSchool = cache(async (param: string, track = false) => {
  const bySlug = await fetchSchoolBySlug(param, track);
  if (bySlug) return bySlug;
  // old links (/schools/9 or /schools/name-9) -> found by id, and the page redirects to the new URL
  const id = Number(idFromParam(param));
  return Number.isFinite(id) && id > 0 ? fetchSchool(id, track) : undefined;
});

/** title / description / canonical for every tab page */
export async function schoolMetadata(param: string, section?: Section): Promise<Metadata> {
  const s = await findSchool(param);
  if (!s) return { title: "School not found", robots: { index: false } };
  const r = feeRange(s);
  const range = `${lakh(r.min)} - ${lakh(r.max)}`;
  const place = `${s.area}, ${s.city}`;
  const META: Record<Section | "about", [string, string]> = {
    about: [
      s.profile?.metaTitle?.trim() || `${s.name}, ${s.area} – Fees, Admission 2027-28 & Reviews`,
      s.profile?.metaDescription?.trim() || `${s.name} is a ${s.board} ${s.type.toLowerCase()} in ${place}. Annual fees ${range}. See fees, facilities, admission process and parent reviews.`,
    ],
    fees: [
      `${s.name} Fees 2027-28 – Class-wise Fee Structure`,
      `Class-wise fee structure of ${s.name}, ${place} for 2027-28. Annual fees ${range}, with a breakdown of every fee component.`,
    ],
    facilities: [
      `${s.name} Facilities – Campus & Infrastructure`,
      `Facilities available at ${s.name}, ${place}. Compare with other ${s.board} schools in ${s.city}.`,
    ],
    admission: [
      `${s.name} Admission 2027-28 – Process, Eligibility & Documents`,
      `How to apply to ${s.name}, ${place} for 2027-28: admission process, eligibility and documents.`,
    ],
    contact: [
      `${s.name} Contact Number, Address & Location`,
      `Phone number, address and location of ${s.name}, ${place}. Enquire for 2027-28 admission.`,
    ],
    photos: [
      `${s.name} Photos – Campus & Gallery`,
      `See photos of ${s.name}, ${place}.`,
    ],
    reviews: [
      `${s.name} Reviews & Ratings – Parent Feedback`,
      `Read parent reviews and ratings of ${s.name}, ${place}.`,
    ],
    faqs: [
      `${s.name} FAQs – Fees, Admission & More`,
      `Answers to common questions about ${s.name}, ${place}: fees, admission and more.`,
    ],
  };
  const [title, description] = META[section ?? "about"];
  const url = schoolPath(s); // one long page: every section URL points to the main profile as canonical
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      title: `${title} | VidyaVista`,
      description,
      images: [{ url: s.image, alt: `${s.name} campus` }],
    },
    twitter: { card: "summary_large_image", title, description, images: [s.image] },
  };
}

function Section({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-40 border-t border-[#E1E7EE] py-10 first:border-t-0">
      {children}
    </section>
  );
}

export default async function SchoolProfileView({
  param,
  section,
  fromPrefix,
}: {
  param: string;
  section?: Section;
  fromPrefix?: string;
}) {
  const s = (await findSchool(param, false)) as SchoolWithViews | undefined;
  if (!s) notFound();
  const expectedPrefix = getSchoolCategoryPrefix(s.type);
  // one URL per page: /schools/9 -> /boarding-school/<slug>-<city>-<state> (permanent redirect)
  if (fromPrefix !== expectedPrefix || param !== schoolSlug(s)) {
    permanentRedirect(schoolSectionPath(s, section));
  }

  const show: Section | "about" = section ?? "about";
  const basePath = schoolPath(s);
  const stName = stateFor(s);
  const fullName = fullInstitutionName(s.name, s.city, stName);

  const p = getProfile(s);
  const range = feeRange(s);
  const hasFee = (range.min > 0 || range.max > 0) && Number.isFinite(range.min);
  const rangeText = hasFee ? `${lakh(range.min)} - ${lakh(range.max)}` : "Beginning Soon";
  const classes = classList(s);
  const firstCls = classes[0]?.cls || "";
  const lastCls = classes.length ? classes[classes.length - 1].cls : "";
  const slabs = { "2027-28": feeSlabs(s, "2027-28"), "2026-27": feeSlabs(s, "2026-27") };
  const [similarList, siteCms] = await Promise.all([
    fetchSimilarSchools(s),
    fetchCMSPage("site-settings").catch(() => null),
  ]);
  const siteProfile = resolveSiteSettings(siteCms).profile;
  const similar = { list: similarList, sameCity: similarList.length >= 3 };

  const stats = [
    { label: "Board", value: BOARD_LABEL[s.board] ?? s.board },
    { label: "School type", value: s.type },
    s.gender ? { label: "Gender", value: s.gender } : null,
    { label: "Classes", value: firstCls && lastCls ? `${firstCls} - ${lastCls}` : s.grades || "All Classes" },
    p.established ? { label: "Established", value: String(p.established) } : null,
    p.ratio ? { label: "Student : Teacher", value: `${p.ratio} : 1` } : null,
    { label: "Annual fee", value: hasFee ? `${lakh(range.min).replace(".00", "")} - ${lakh(range.max)}` : "Beginning Soon" },
    p.students ? { label: "Students", value: p.students.toLocaleString("en-IN") } : null,
    p.campus ? { label: "Campus", value: p.campus } : null,
  ].filter((x): x is { label: string; value: string } => !!x);

  const schoolSchema = {
    "@context": "https://schema.org",
    "@type": "School",
    "@id": abs(basePath),
    name: s.name,
    url: abs(basePath),
    image: s.image,
    description: p.intro,
    telephone: s.phone,
    ...(p.established ? { foundingDate: String(p.established) } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: s.area,
      addressLocality: s.city === "Delhi" ? "New Delhi" : s.city,
      addressRegion: stateFor(s),
      addressCountry: "IN",
    },
    // only add rating when real reviews exist (Google penalises fake / empty ratings)
    ...(s.reviews > 0
      ? { aggregateRating: { "@type": "AggregateRating", ratingValue: s.rating, reviewCount: s.reviews, bestRating: 5 } }
      : {}),
  };

  const crumbs = [
    { name: "Home", item: abs("/") },
    { name: "Schools", item: abs("/schools") },
    { name: stateFor(s) || s.city, item: abs(stateFor(s) ? statePath(stateFor(s)) : cityPath(s.city)) },
    { name: s.city, item: abs(cityPath(s.city)) },
    { name: s.name, item: abs(basePath) },
    ...(section ? [{ name: SECTION_LABEL[section], item: abs(schoolSectionPath(s, section)) }] : []),
  ];
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })),
  };
  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: p.faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };
  const schema: object[] = [schoolSchema, breadcrumbSchema];
  if (p.faqs.length) schema.push(faqSchema);

  // which sections exist on this school's page (empty ones are not shown, and get no tab)
  const sectionIds = [
    "about", "fees", ...(p.facilities.length ? ["facilities"] : []), "admission", "contact",
    ...(p.gallery.length ? ["photos"] : []), "reviews", ...(p.faqs.length ? ["faqs"] : []),
  ];

  return (
    <main className="min-h-screen bg-white pb-20 lg:pb-0">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(schema) }} />
      <Navbar />
      {/* Auto-save school city+type to cookie for next visit */}
      <SchoolPreferenceSaver schoolType={s.type} city={s.city} state={stateFor(s)} />

      <ProfileHero school={s} intro={p.intro} phoneHref={p.contact.phoneHref} stats={stats} viewsAlreadyTracked={false} />
      <ProfileTabs basePath={basePath} active={show} sections={sectionIds} />

      <div className="mx-auto grid max-w-[1720px] gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px] lg:px-8 xl:px-12">
        <div className="min-w-0">
          <Section id="about">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
                {siteProfile.aboutHeadingPrefix || "About"} {fullName}
              </h2>
              
            </div>
            <div className="mt-5"><ReadMore paragraphs={p.about} /></div>
            {p.highlights.length > 0 && (
              <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                {p.highlights.map((h) => (
                  <li key={h} className="flex gap-3 rounded-2xl border border-[#E1E7EE] bg-[#F6FAFD] px-4 py-4 text-[#4E5A68]">
                    <Icon name="check" className="mt-0.5 h-5 w-5 shrink-0 text-[#0795DC]" />{h}
                  </li>
                ))}
              </ul>
            )}
            {s.owner && <OwnerCard owner={s.owner} schoolName={s.name} />}
          </Section>

          <Section id="fees">
            <FeeSection
              schoolName={s.name}
              headingName={fullName}
              slabs={slabs}
              updated={p.feeUpdated}
              source={p.feeSource}
              goodToKnowLabel={siteProfile.goodToKnowLabel}
              sourceLabel={siteProfile.sourceLabel}
            />
          </Section>

          {p.facilities.length > 0 && (
            <Section id="facilities">
              <Facilities p={p} heading={`${siteProfile.facilitiesHeading || "Facilities"} at ${fullName}`} subtitle={siteProfile.facilitiesSubtitle} />
            </Section>
          )}
          <Section id="admission">
            <Admission p={p} heading={`${siteProfile.admissionHeading || "Admission process 2027-28"} at ${fullName}`} />
          </Section>
          <Section id="contact">
            <Contact
              p={p}
              name={s.name}
              social={s.social}
              heading={`${siteProfile.contactHeading || "Contact & location"} of ${fullName}`}
              maskContacts={siteProfile.maskContacts}
              maskLabel={siteProfile.maskLabel}
            />
          </Section>

          {p.gallery.length > 0 && (
            <Section id="photos">
              <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">{siteProfile.photosHeading || "Photos"} of {fullName}</h2>
              <PhotoGallery images={p.gallery} name={s.name} />
            </Section>
          )}

          <Section id="reviews">
            <ReviewSection schoolId={s.id} schoolSlug={s.slug} schoolName={s.name} headingName={fullName} rating={s.rating} count={s.reviews} reviews={s.reviewList ?? []} />
          </Section>

          {p.faqs.length > 0 && (
            <Section id="faqs">
              <h2 className="mb-6 text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">{siteProfile.faqsHeadingPrefix || "FAQs about"} {fullName}</h2>
              <FaqList faqs={p.faqs} />
            </Section>
          )}
        </div>

        <div className="pb-10 pt-10 lg:pb-0">
          <EnquirySidebar
            schoolName={s.name}
            schoolId={s.id}
            schoolType={s.type}
            feeRange={rangeText}
            phone={p.contact.phone}
            phoneHref={p.contact.phoneHref}
            classes={classes.map((c) => c.cls)}
          />
        </div>
      </div>

      {/* Similar schools */}
      <section className="mt-6 bg-gradient-to-b from-[#F3F9FD] to-white py-14">
        <div className="mx-auto max-w-[1720px] px-4 sm:px-6 lg:px-8 xl:px-12">
          <h2 className="text-2xl font-extrabold tracking-tight text-[#0B2A47] sm:text-3xl">
            {similar.sameCity ? `Similar schools near ${(s.area || s.city || "").split(",").slice(-1)[0].trim()}, ${s.city}` : siteProfile.similarHeading || "Similar schools you may like"}
          </h2>
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {similar.list.map((x) => (
              <Link key={x.id} href={schoolPath(x)} className="group overflow-hidden rounded-2xl border border-[#E1E7EE] bg-white shadow-sm transition hover:-translate-y-1 hover:border-[#9ED8F5] hover:shadow-xl hover:shadow-[#0795DC]/10">
                <div className="aspect-[16/8] overflow-hidden bg-[#E1F1FA]">
                  <img src={x.image} alt={`${x.name} campus`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                </div>
                <div className="p-5">
                  <h3 className="text-lg font-extrabold text-[#0B2A47] transition group-hover:text-[#0A7BBF]">{x.name}</h3>
                  <p className="mt-1 text-sm text-[#707E8F]">{x.area}, {x.city}</p>
                  <p className="mt-3 flex items-center justify-between text-sm">
                    <span className="font-extrabold text-[#EC0E58]">View school →</span>
                    <span className="text-[#5C6A7B]">from {rupee(x.fee)}</span>
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* CTA banner */}
      <section className="mx-auto max-w-[1720px] px-4 sm:px-6 pb-16 lg:px-8 xl:px-12">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-gradient-to-r from-[#0A5C91] via-[#0795DC] to-[#EC0E58] px-6 py-8 sm:px-8 sm:py-10 text-white shadow-2xl shadow-[#0795DC]/25 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-extrabold sm:text-3xl">Need help choosing the right school?</h2>
            <p className="mt-2 max-w-xl text-white/90">Talk to a free counsellor, compare fees and shortlist schools that match your child&apos;s needs.</p>
          </div>
          <button
            type="button"
            data-open-counsellor="true"
            data-source={`School Profile: ${s.name}`}
            data-city={s.city}
            data-class={classes[0]?.cls || "Class 1"}
            className="shrink-0 rounded-xl bg-white px-7 py-4 text-sm font-extrabold text-[#0A5C91] shadow-lg transition hover:-translate-y-0.5 hover:bg-[#F0F8FF]"
          >
            Get Counselling →
          </button>
        </div>
      </section>

      <ListingHelplineBar category={s.type} />
      <Footer
        context={{
          state: stateFor(s),
          city: s.city,
          schoolName: s.name,
          related: similar.list.map((x) => ({ name: x.name, href: schoolPath(x) })),
        }}
      />

      <ApplyModal
        schoolName={s.name}
        schoolId={s.id}
        city={s.city}
        status={p.admission.status}
        classes={classes.map((c) => c.cls)}
        slabs={slabs}
      />

      {/* Mobile action bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex gap-3 border-t border-[#E1E7EE] bg-white/95 p-3 shadow-[0_-8px_24px_rgba(11,42,71,0.08)] backdrop-blur lg:hidden">
        <CategoryCallButton category={s.type} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#0A5C91] to-[#0795DC] py-3.5 text-center text-sm font-extrabold text-white vv-btn" label="Call Now" />
        <MobileEnquire />
      </div>
    </main>
  );
}