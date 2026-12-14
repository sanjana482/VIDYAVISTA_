import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function getUpstreamBase(): string {
  const raw = (
    process.env.VV_BACKEND_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://vv-backend-xcpp.onrender.com/api"
  )
    .trim()
    .replace(/\/+$/, "");
  if (/localhost|127\.0\.0\.1/i.test(raw) && process.env.VERCEL) {
    return "https://vv-backend-xcpp.onrender.com/api";
  }
  const httpsRaw = process.env.VERCEL && raw.startsWith("http://") ? raw.replace(/^http:\/\//i, "https://") : raw;
  return httpsRaw.endsWith("/api") ? httpsRaw : `${httpsRaw}/api`;
}

async function forward(req: NextRequest) {
  const targetPath = req.nextUrl.searchParams.get("path") || "";
  if (!targetPath.startsWith("/") || targetPath.includes("://") || targetPath.startsWith("//")) {
    return NextResponse.json({ ok: false, message: "Invalid API path." }, { status: 400 });
  }

  const upstreamBase = getUpstreamBase();
  const targetUrl = `${upstreamBase}${targetPath}`;

  const fwdHeaders = new Headers();
  const auth = req.headers.get("authorization");
  if (auth) fwdHeaders.set("authorization", auth);
  const contentType = req.headers.get("content-type");
  if (contentType) fwdHeaders.set("content-type", contentType);
  const cookie = req.headers.get("cookie");
  if (cookie) fwdHeaders.set("cookie", cookie);
  const xff = req.headers.get("x-forwarded-for");
  if (xff) fwdHeaders.set("x-forwarded-for", xff);
  fwdHeaders.set("accept", "application/json, text/plain, */*");

  const hasBody = !["GET", "HEAD"].includes(req.method.toUpperCase());
  const bodyBuf = hasBody ? await req.arrayBuffer() : undefined;

  let lastErr: unknown = null;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const upstreamRes = await fetch(targetUrl, {
        method: req.method,
        headers: fwdHeaders,
        body: bodyBuf && bodyBuf.byteLength > 0 ? bodyBuf : undefined,
        cache: "no-store",
        redirect: "manual",
      });
      const respBuf = await upstreamRes.arrayBuffer();
      const outHeaders = new Headers();
      const respCt = upstreamRes.headers.get("content-type") || "application/json";
      outHeaders.set("content-type", respCt);
      const setCookie = upstreamRes.headers.get("set-cookie");
      if (setCookie) outHeaders.set("set-cookie", setCookie);
      return new NextResponse(respBuf, {
        status: upstreamRes.status,
        headers: outHeaders,
      });
    } catch (err) {
      lastErr = err;
      if (attempt < 2) {
        await new Promise((r) => setTimeout(r, 1200));
      }
    }
  }

  return NextResponse.json(
    {
      ok: false,
      message: `Backend server is waking up or unreachable (${lastErr instanceof Error ? lastErr.message : "network error"}). Please wait 15 seconds and click Refresh.`,
    },
    { status: 502 }
  );
}

export async function GET(req: NextRequest) {
  return forward(req);
}
export async function POST(req: NextRequest) {
  return forward(req);
}
export async function PUT(req: NextRequest) {
  return forward(req);
}
export async function PATCH(req: NextRequest) {
  return forward(req);
}
export async function DELETE(req: NextRequest) {
  return forward(req);
}
