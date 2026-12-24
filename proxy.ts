import { NextRequest, NextResponse } from "next/server";
export function proxy(r: NextRequest) {
  const path = r.nextUrl.pathname;
  if (path === "/")
    return NextResponse.redirect(
      new URL(r.cookies.get("lang")?.value === "ur" ? "/ur" : "/en", r.url),
    );
  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const csp =
    "default-src 'self'; script-src 'self' 'nonce-" +
    nonce +
    "' 'strict-dynamic' " +
    (process.env.NODE_ENV === "development" ? "'unsafe-eval'" : "") +
    "; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'";
  const headers = new Headers(r.headers);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  if (/^\/(en|ur)(\/|$)/.test(path))
    response.cookies.set("lang", path.slice(1, 3), {
      sameSite: "lax",
      maxAge: 31536000,
    });
  return response;
}
export const config = { matcher: ["/((?!api|_next|.*\\..*).*)"] };
