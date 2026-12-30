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

  // 1. Board x State/City boarding listings: /<board>/boarding-school-in-<place>
  // Redirect any legacy -available-in- to -in- (301)
  const boardMatch = pl.match(/^\/(cbse|ib|icse|igcse|state-board)\/(boarding-school-available-in-|boarding-school-in-)(.+)$/);
  if (boardMatch) {
    const boardSlug = boardMatch[1];
    const prefix = boardMatch[2];
    const slugPart = p.slice(1 + boardSlug.length + 1 + prefix.length);
    if (slugPart) {
      if (prefix === "boarding-school-available-in-") {
        return NextResponse.redirect(
          new URL(`/${boardSlug}/boarding-school-in-${slugPart}${req.nextUrl.search || ""}`, req.url),
          301
        );
      }
      const url = req.nextUrl.clone();
      url.pathname = `/boarding-schools/${encodeURIComponent(slugPart)}`;
      url.searchParams.set("board", BOARD_API_MAP[boardSlug] || boardSlug.toUpperCase());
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
