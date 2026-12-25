import type { CollegeDetail } from "./collegesApi";

export type CollegeFaqItem = {
  id: number;
  question: string;
  answer: string;
};

/**
 * Guarantees at least 10 rich FAQs for every Engineering and Management college
 * profile page (combining admin/DB FAQs with college-specific fallbacks).
 */
export function buildCollegeFaqs(college: CollegeDetail): CollegeFaqItem[] {
  const primarySec = (college.sections || [])[0] === "management" ? "Management" : "Engineering";
  const locText = [college.city, college.state].filter(Boolean).join(", ");
  const courseList = (college.courses || [])
    .slice(0, 5)
    .map((c) => c.display_name || c.degree)
    .filter(Boolean)
    .join(", ");
  const examList = (college.entrance_exams || [])
    .map((e) => e.exam)
    .filter(Boolean)
    .join(", ");
  const facilityList = (college.facilities || [])
    .slice(0, 5)
    .map((f) => f.facility)
    .filter(Boolean)
    .join(", ");

  const autoFaqs: CollegeFaqItem[] = [
    {
      id: 901,
      question: `What courses does ${college.name}${locText ? `, ${locText}` : ""} offer?`,
      answer: `${college.name} offers ${courseList || `${primarySec} degree and diploma programs`}. Check the Courses & Fees section above for duration, intake, and specialization details.`,
    },
    {
      id: 902,
      question: `What is the annual fee structure at ${college.name}?`,
      answer: `Fees vary by program, specialization, and admission quota. View the Courses & Fees section on this page or submit an admission enquiry for the latest 2027-28 semester fee breakdown.`,
    },
    {
      id: 903,
      question: `Which entrance exams are accepted by ${college.name}?`,
      answer: examList
        ? `${college.name} considers scores from ${examList} along with institutional or state-level counselling.`
        : primarySec === "Management"
          ? `${college.name} generally considers CAT, XAT, MAT, CMAT, ATMA, or state MBA entrance tests as per program norms.`
          : `${college.name} generally considers JEE Main, JEE Advanced, or state engineering entrance exams (CETs) as per program norms.`,
    },
    {
      id: 904,
      question: `How are placements and packages at ${college.name}?`,
      answer: college.average_package_lpa
        ? `The institute reports an average package of ₹${college.average_package_lpa} LPA${college.highest_package_lpa ? ` and a highest package of ₹${college.highest_package_lpa} LPA` : ""}.`
        : `The campus training and placement cell coordinates internships, pre-placement talks, and annual campus recruitment drives.`,
    },
    {
      id: 905,
      question: `What is the admission process and eligibility for ${college.name}?`,
      answer: `Candidates must meet the minimum qualifying exam percentage and valid entrance score requirements, followed by online/offline registration, counselling, and document verification.`,
    },
    {
      id: 906,
      question: `Does ${college.name} provide hostel and campus facilities?`,
      answer: facilityList
        ? `Campus facilities at ${college.name} include ${facilityList}. Contact the admissions desk for hostel availability and room-sharing options.`
        : `${college.name} offers academic labs, library resources, and student support infrastructure. Enquire on this page for hostel and transport details.`,
    },
    {
      id: 907,
      question: `Are scholarships or fee waivers available at ${college.name}?`,
      answer:
        (college.scholarships || []).length > 0
          ? `Yes, ${college.name} lists ${(college.scholarships || []).slice(0, 3).map((s) => s.name).join(", ")} and merit/category-based financial aid.`
          : `Merit-based, government, and category scholarships may be available as per institutional and state norms. Confirm eligibility during counselling.`,
    },
    {
      id: 908,
      question: `What are the previous year cutoffs for ${college.name}?`,
      answer:
        (college.cutoffs || []).length > 0
          ? `Category-wise and round-wise cutoff ranks/percentiles are listed in the Cutoffs section above. Filter by exam to view the latest trends.`
          : `Cutoff ranks vary each year based on applicant volume, seat intake, and entrance exam difficulty. Submit an enquiry for expected cutoff guidance.`,
    },
    {
      id: 909,
      question: `Is ${college.name} a government or private institution, and what is its affiliation?`,
      answer: `${college.name} is a ${college.ownership || "recognized"} institution${college.affiliation ? ` affiliated to ${college.affiliation}` : ""}${college.established_year ? `, established in ${college.established_year}` : ""}.`,
    },
    {
      id: 910,
      question: `How can students contact ${college.name} or book a campus visit?`,
      answer: `You can submit the enquiry form on this page, check the Contact & Location section below, or call our ${primarySec} admission helpline for direct assistance.`,
    },
  ];

  const seen = new Set<string>();
  const merged: CollegeFaqItem[] = [];
  for (const item of [...(college.faqs || []), ...autoFaqs]) {
    const q = (item?.question || "").trim();
    const a = (item?.answer || "").trim();
    if (!q || !a) continue;
    const key = q.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    merged.push({ id: item.id || 900 + merged.length, question: q, answer: a });
  }
  return merged;
}
