import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const VID_COOKIE = "vid";
const VID_MAX_AGE = 365 * 24 * 60 * 60; // 1 year
const VID_RE = /^[A-Za-z0-9_-]{16,128}$/;

export async function POST(req: NextRequest) {
  let body: { kind?: string; slug?: string } = {};
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const kind = String(body.kind || "").trim();
  const slug = String(body.slug || "").trim();
  if (!slug) {
    return NextResponse.json({ error: "slug is required" }, { status: 400 });
  }

  let apiBase = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000/api").replace(/\/+$/, "");
  if (!apiBase.endsWith("/api")) {
    apiBase += "/api";
  }
  let targetUrl = "";
  if (kind === "blog") {
    targetUrl = `${apiBase}/blog/${encodeURIComponent(slug)}/view/`;
  } else if (kind === "school") {
    targetUrl = `${apiBase}/schools/${encodeURIComponent(slug)}/view/`;
  } else {
    return NextResponse.json({ error: "Invalid kind" }, { status: 400 });
  }

  const existingVid = req.cookies.get(VID_COOKIE)?.value || "";
  const vid = VID_RE.test(existingVid) ? existingVid : crypto.randomBytes(24).toString("base64url");

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Cookie: `${VID_COOKIE}=${vid}`,
  };
  const cfIp = req.headers.get("cf-connecting-ip");
  const xff = req.headers.get("x-forwarded-for");
  const realIp = req.headers.get("x-real-ip");
  if (cfIp) headers["cf-connecting-ip"] = cfIp;
  if (xff) headers["x-forwarded-for"] = xff;
  if (realIp) headers["x-real-ip"] = realIp;

  try {
    const upstream = await fetch(targetUrl, {
      method: "POST",
      headers,
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => ({}));
    const res = NextResponse.json(data, { status: upstream.status });

    const isHttps =
      req.nextUrl.protocol === "https:" ||
      (req.headers.get("x-forwarded-proto") || "").split(",")[0].trim().toLowerCase() === "https";

    res.cookies.set(VID_COOKIE, vid, {
      httpOnly: true,
      maxAge: VID_MAX_AGE,
      path: "/",
      sameSite: "lax",
      secure: isHttps,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Upstream unavailable" }, { status: 502 });
  }
}
