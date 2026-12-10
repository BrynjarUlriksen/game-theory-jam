import "server-only";
import { headers } from "next/headers";
import QRCode from "qrcode";

/** Absolute URL for a path on the current host, for QR codes. */
export async function absoluteUrl(path: string) {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}${path}`;
}

/** SVG markup for a QR code. Colors match the site. */
export function qrSvg(text: string) {
  return QRCode.toString(text, { type: "svg", margin: 1, color: { dark: "#450d21", light: "#00000000" } });
}
