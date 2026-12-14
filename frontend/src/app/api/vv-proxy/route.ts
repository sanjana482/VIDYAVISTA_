import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const UPSTREAM_API = (
  process.env.VV_BACKEND_API_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  "https://vv-backend-xcpp.onrender.com/api"
)
  .trim()
  .replace(/\/+$/, "");

async function forward(req: NextRequest) {
  const pathParam = req.nextUrl.searchParams.get("path") || "/";
  const cleanPath = pathParam.startsWith("/") ? pathParam : `/${pathParam}`;
  const targetUrl = `${UPSTREAM_API}${cleanPath}`;

  const fwdHeaders = new Headers();
  const auth = req.headers.get("authorization");
  if (auth) fwdHeaders.set("authorization", auth);
  const contentType = req.headers.get("content-type");
  if (contentType) fwdHeaders.set("content-type", contentType);
  const accept = req.headers.get("accept");
  fwdHeaders.set("accept", accept || "application/json");
  const rawCookie = req.headers.get("cookie") || "";
  const safeCookies = rawCookie
    .split(";")
    .map((c) => c.trim())
    .filter((c) => c && !/^sessionid=/i.test(c) && !/^csrftoken=/i.test(c))
    .join("; ");
  if (safeCookies) fwdHeaders.set("cookie", safeCookies);
  const xff = req.headers.get("x-forwarded-for");
  if (xff) fwdHeaders.set("x-forwarded-for", xff);

  const method = req.method.toUpperCase();
  const bodyBuf = method !== "GET" && method !== "HEAD" ? await req.arrayBuffer() : undefined;

  let lastErr: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 55000);
      const upstream = await fetch(targetUrl, {
        method,
        headers: fwdHeaders,
        body: bodyBuf && bodyBuf.byteLength > 0 ? bodyBuf : undefined,
        redirect: "follow",
        cache: "no-store",
        signal: controller.signal,
      });
      clearTimeout(timer);

      const resBuf = await upstream.arrayBuffer();
      const resHeaders = new Headers();
      const upCt = upstream.headers.get("content-type");
      if (upCt) resHeaders.set("content-type", upCt);
      resHeaders.set("cache-control", "no-store, no-cache, must-revalidate");
      const setCookie = upstream.headers.get("set-cookie");
      if (setCookie) resHeaders.set("set-cookie", setCookie);

      return new NextResponse(resBuf, { status: upstream.status, headers: resHeaders });
    } catch (err) {
      lastErr = err;
      if (attempt === 0) await new Promise((r) => setTimeout(r, 1200));
    }
  }
  return NextResponse.json(
    { ok: false, error: "Backend server is waking up. Please wait 5 seconds and try again.", detail: String(lastErr || "") },
    { status: 502 }
  );
}

export async function GET(req: NextRequest) { return forward(req); }
export async function POST(req: NextRequest) { return forward(req); }
export async function PUT(req: NextRequest) { return forward(req); }
export async function PATCH(req: NextRequest) { return forward(req); }
export async function DELETE(req: NextRequest) { return forward(req); }
