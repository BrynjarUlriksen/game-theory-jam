import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, PLAYER_COOKIE, verifyToken } from "@/lib/auth-token";

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  if (pathname === "/meg/inn" || pathname === "/admin/inn") return NextResponse.next();
  const redirectTo = (path: string, next?: string) => {
    const url = new URL(path, request.url);
    if (next) url.searchParams.set("neste", next);
    return NextResponse.redirect(url);
  };
  if (pathname === "/meg") {
    // The player data loader verifies this session against the current personal PIN.
    return request.cookies.has(PLAYER_COOKIE) ? NextResponse.next() : redirectTo("/meg/inn", pathname + search);
  }
  if (pathname === "/inn") return redirectTo("/admin/inn");
  if (await verifyToken("admin", request.cookies.get(ADMIN_COOKIE)?.value)) return NextResponse.next();
  return request.cookies.has(PLAYER_COOKIE) ? redirectTo("/meg") : redirectTo("/admin/inn", pathname + search);
}

export const config = {
  matcher: ["/((?!_next/static/|_next/image$|favicon.ico$).*)"],
};
