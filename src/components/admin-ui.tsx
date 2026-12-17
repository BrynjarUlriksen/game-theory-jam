import Link from "next/link";
import { leaveAdmin } from "@/app/login-actions";
import { Wordmark } from "@/components/site-chrome";

const links = [
  { href: "/admin/avansert", label: "Oversikt" },
  { href: "/admin/spillere", label: "Spillere" },
  { href: "/admin/moter", label: "Møter" },
  { href: "/admin/mellomspill", label: "Mellomspill" },
  { href: "/admin/spillbank", label: "Spillbank" },
  { href: "/admin/justeringer", label: "Justeringer" },
  { href: "/admin/logg", label: "Logg" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="bg-burgunder text-krem">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <Link href="/admin" className="flex items-baseline gap-2">
            <Wordmark />
            <span className="pill bg-korall text-white">Kjør kvelden</span>
          </Link>
          <div className="flex items-center gap-2 text-sm">
            <Link href="/" className="rounded-full px-3 py-1.5 hover:bg-burgunder-50">
              Til siden
            </Link>
            <form action={leaveAdmin}>
              <button className="rounded-full border border-krem/40 px-3 py-1.5 hover:bg-burgunder-50">Logg ut</button>
            </form>
          </div>
        </div>
        <details className="mx-auto max-w-5xl px-4 pb-3 text-sm">
          <summary className="cursor-pointer">Avansert</summary>
          <nav className="mt-2 flex flex-wrap gap-1">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="shrink-0 rounded-full bg-burgunder-50/60 px-3 py-1.5 hover:bg-burgunder-50">
              {l.label}
            </Link>
          ))}
          </nav>
        </details>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </>
  );
}

export function AdminTitle({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-3xl font-semibold">{title}</h1>
      {children}
    </div>
  );
}

export { DangerButton } from "./danger-button";
