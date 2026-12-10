import { NextResponse, type NextRequest } from "next/server";
import { ADMIN_COOKIE, SITE_COOKIE, verifyToken } from "@/lib/auth-token";

// The single access gate: site PIN (or player PIN) for everything, admin PIN for /admin.
// Server actions re-check admin access with requireAdmin() as well.
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  // Player login also sets the site cookie, so a QR scan needs only the personal PIN.
  if (pathname === "/inn" || pathname === "/meg/inn") return NextResponse.next();

  const redirectTo = (path: string) => {
    const url = new URL(path, request.url);
    url.searchParams.set("neste", pathname + search);
    return NextResponse.redirect(url);
  };

  if (!(await verifyToken("site", request.cookies.get(SITE_COOKIE)?.value))) {
    return redirectTo("/inn");
  }

  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  if (isAdmin && pathname !== "/admin/inn") {
    if (!(await verifyToken("admin", request.cookies.get(ADMIN_COOKIE)?.value))) {
      return redirectTo("/admin/inn");
    }
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|ico|webp)$).*)"],
};
