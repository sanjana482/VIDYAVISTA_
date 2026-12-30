import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const INDIAN_STATE_SLUGS = new Set([
  "andhra-pradesh", "arunachal-pradesh", "assam", "bihar", "chandigarh",
  "chhattisgarh", "dadra-and-nagar-haveli", "daman-and-diu", "delhi", "delhi-ncr",
  "goa", "gujarat", "haryana", "himachal-pradesh", "jammu-and-kashmir",
  "jharkhand", "karnataka", "kerala", "ladakh", "lakshadweep",
  "madhya-pradesh", "maharashtra", "manipur", "meghalaya", "mizoram",
  "nagaland", "odisha", "puducherry", "punjab", "rajasthan",
  "sikkim", "tamil-nadu", "telangana", "tripura", "uttar-pradesh",
  "uttarakhand", "west-bengal",
]);

const BOARD_API_MAP: Record<string, string> = {
  cbse: "CBSE",
  ib: "IB",
  icse: "ICSE",
  igcse: "Cambridge",
  "state-board": "State Board",
};

const GENDER_API_MAP: Record<string, string> = {
  "co-ed": "Co-ed",
  girls: "Girls",
  boys: "Boys",
};

const FEE_API_MAP: Record<string, { min: string; max: string; label: string }> = {
  "under-50000": { min: "", max: "50000", label: "Under ₹50,000" },
  "50000-to-100000": { min: "50000", max: "100000", label: "₹50,000 to ₹1 lakh" },
  "100000-to-200000": { min: "100000", max: "200000", label: "₹1 to ₹2 lakh" },
  "200000-to-400000": { min: "200000", max: "400000", label: "₹2 to ₹4 lakh" },
  "above-400000": { min: "400000", max: "", label: "Above ₹4 lakh" },
};

function toTitleWords(slug: string): string {
  return decodeURIComponent(slug)
    .split("-")
    .filter(Boolean)
    .map((w) => (w.toLowerCase() === "ncr" ? "NCR" : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

export function middleware(req: NextRequest) {
  const rawPathname = req.nextUrl.pathname || "/";
  const p = rawPathname.length > 1 ? rawPathname.replace(/\/+$/, "") : rawPathname;
  const pl = p.toLowerCase();

  if (pl === "/terms-conditions") {
    return NextResponse.redirect(new URL("/terms", req.url), 301);
  }

  // 1. Filtered listings: /<board|gender|fee-band>/(boarding-school-in-|day-school-in-|play-school-in-)<place>
  // Redirect any legacy -available-in- to -in- (301)
  const filterMatch = pl.match(
    /^\/(cbse|ib|icse|igcse|state-board|co-ed|girls|boys|under-50000|50000-to-100000|100000-to-200000|200000-to-400000|above-400000)\/(boarding-school-available-in-|boarding-school-in-|day-school-available-in-|day-school-in-|play-school-available-in-|play-school-in-)(.+)$/
  );
  if (filterMatch) {
    const filterSlug = filterMatch[1];
    const prefix = filterMatch[2];
    const slugPart = p.slice(1 + filterSlug.length + 1 + prefix.length);
    if (slugPart) {
      if (prefix.includes("-available-in-")) {
        const cleanPrefix = prefix.replace("-available-in-", "-in-");
        return NextResponse.redirect(
          new URL(`/${filterSlug}/${cleanPrefix}${slugPart}${req.nextUrl.search || ""}`, req.url),
          301
        );
      }
      const url = req.nextUrl.clone();
      if (prefix.startsWith("boarding-school-")) {
        url.pathname = `/boarding-schools/${encodeURIComponent(slugPart)}`;
      } else if (prefix.startsWith("day-school-")) {
        url.pathname = `/day-schools/${encodeURIComponent(slugPart)}`;
      } else {
        const isState = INDIAN_STATE_SLUGS.has(slugPart.toLowerCase());
        url.pathname = "/schools";
        url.searchParams.set("type", "Play School");
        url.searchParams.set(isState ? "state" : "city", toTitleWords(slugPart));
      }
      if (BOARD_API_MAP[filterSlug]) {
        url.searchParams.set("board", BOARD_API_MAP[filterSlug]);
      } else if (GENDER_API_MAP[filterSlug]) {
        url.searchParams.set("gender", GENDER_API_MAP[filterSlug]);
      } else if (FEE_API_MAP[filterSlug]) {
        const fee = FEE_API_MAP[filterSlug];
        if (fee.min) url.searchParams.set("min", fee.min);
        if (fee.max) url.searchParams.set("max", fee.max);
        url.searchParams.set("feeLabel", fee.label);
      }
      url.searchParams.set("seoPath", pl);
      return NextResponse.rewrite(url);
    }
  }

  // 2. Redirect all legacy *-available-in-<state> to *-in-<state> (301)
  const availPrefixes: Array<[string, string]> = [
    ["/boarding-school-available-in-", "/boarding-school-in-"],
    ["/engineering-college-available-in-", "/engineering-college-in-"],
    ["/management-college-available-in-", "/management-college-in-"],
  ];
  for (const [oldPre, newPre] of availPrefixes) {
    if (pl.startsWith(oldPre) && p.length > oldPre.length) {
      const slugPart = p.slice(oldPre.length);
      return NextResponse.redirect(new URL(`${newPre}${slugPart}${req.nextUrl.search || ""}`, req.url), 301);
    }
  }

  // 3. Rewrite /boarding-school-in-<place>, /day-school-in-<place>, /play-school-in-<place>
  if (pl.startsWith("/boarding-school-in-") && p.length > "/boarding-school-in-".length) {
    const slugPart = p.slice("/boarding-school-in-".length);
    const url = req.nextUrl.clone();
    url.pathname = `/boarding-schools/${encodeURIComponent(slugPart)}`;
    url.searchParams.set("seoPath", pl);
    return NextResponse.rewrite(url);
  }
  if (pl.startsWith("/day-school-in-") && p.length > "/day-school-in-".length) {
    const slugPart = p.slice("/day-school-in-".length);
    const url = req.nextUrl.clone();
    url.pathname = `/day-schools/${encodeURIComponent(slugPart)}`;
    url.searchParams.set("seoPath", pl);
    return NextResponse.rewrite(url);
  }
  if (pl.startsWith("/play-school-in-") && p.length > "/play-school-in-".length) {
    const slugPart = p.slice("/play-school-in-".length);
    const isState = INDIAN_STATE_SLUGS.has(slugPart.toLowerCase());
    const url = req.nextUrl.clone();
    url.pathname = "/schools";
    url.searchParams.set("type", "Play School");
    url.searchParams.set(isState ? "state" : "city", toTitleWords(slugPart));
    url.searchParams.set("seoPath", pl);
    return NextResponse.rewrite(url);
  }

  // 4. Category-prefixed detail profile URLs -> rewrite to /schools/[id] or /college/[slug]
  const schoolDetailPrefixes: Array<[string, string]> = [
    ["/boarding-school/", "boarding-school"],
    ["/day-school/", "day-school"],
    ["/play-school/", "play-school"],
  ];
  for (const [pre, tag] of schoolDetailPrefixes) {
    if (pl.startsWith(pre) && p.length > pre.length) {
      const slugPart = p.slice(pre.length);
      const url = req.nextUrl.clone();
      url.pathname = `/schools/${encodeURIComponent(slugPart)}`;
      url.searchParams.set("fromPrefix", tag);
      return NextResponse.rewrite(url);
    }
  }
  const collegeDetailPrefixes: Array<[string, string]> = [
    ["/engineering-college/", "engineering-college"],
    ["/management-college/", "management-college"],
  ];
  for (const [pre, tag] of collegeDetailPrefixes) {
    if (pl.startsWith(pre) && p.length > pre.length) {
      const slugPart = p.slice(pre.length);
      const url = req.nextUrl.clone();
      url.pathname = `/college/${encodeURIComponent(slugPart)}`;
      url.searchParams.set("fromPrefix", tag);
      return NextResponse.rewrite(url);
    }
  }

  // 4. Rewrite /engineering-college-in-<state-or-city> and /management-college-in-<state-or-city>
  const collegePrefixes: Array<[string, "Engineering" | "Management"]> = [
    ["/engineering-college-in-", "Engineering"],
    ["/management-college-in-", "Management"],
  ];
  for (const [pre, typeVal] of collegePrefixes) {
    if (pl.startsWith(pre) && p.length > pre.length) {
      const slugPart = p.slice(pre.length);
      const isState = INDIAN_STATE_SLUGS.has(slugPart.toLowerCase());
      const url = req.nextUrl.clone();
      url.pathname = "/schools";
      url.searchParams.set("type", typeVal);
      url.searchParams.set(isState ? "state" : "city", toTitleWords(slugPart));
      url.searchParams.set("seoPath", pl);
      return NextResponse.rewrite(url);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|api/|favicon|icon|images/|assets/|robots.txt|sitemap.xml).*)",
  ],
};
