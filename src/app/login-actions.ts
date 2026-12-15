"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  ADMIN_COOKIE,
  COOKIE_MAX_AGE,
  adminPin,
  makeToken,
  safeEqual,
  safeNext,
} from "@/lib/auth-token";

export type LoginState = { error?: string };

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: COOKIE_MAX_AGE,
};

export async function enterAdmin(_: LoginState, form: FormData): Promise<LoginState> {
  const pin = String(form.get("pin") ?? "").trim();
  if (!adminPin() || !safeEqual(pin, adminPin())) return { error: "Feil PIN." };
  (await cookies()).set(ADMIN_COOKIE, (await makeToken("admin"))!, cookieOptions);
  redirect(safeNext(form.get("neste"), "/admin"));
}

export async function leaveAdmin() {
  (await cookies()).delete(ADMIN_COOKIE);
  redirect("/");
}
