"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  COOKIE_MAX_AGE,
  SITE_COOKIE,
  adminPin,
  makeToken,
  safeEqual,
  safeNext,
  sitePin,
} from "@/lib/auth-token";

export type LoginState = { error?: string };

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: COOKIE_MAX_AGE,
};

export async function enterSite(_: LoginState, form: FormData): Promise<LoginState> {
  const pin = String(form.get("pin") ?? "").trim();
  if (!safeEqual(pin, sitePin())) return { error: "Feil PIN." };
  (await cookies()).set(SITE_COOKIE, (await makeToken("site"))!, cookieOptions);
  redirect(safeNext(form.get("neste")));
}

export async function enterAdmin(_: LoginState, form: FormData): Promise<LoginState> {
  const pin = String(form.get("pin") ?? "").trim();
  if (!safeEqual(pin, adminPin())) return { error: "Feil PIN." };
  (await cookies()).set(ADMIN_COOKIE, (await makeToken("admin"))!, cookieOptions);
  redirect(safeNext(form.get("neste"), "/admin"));
}

export async function leaveAdmin() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/");
}
