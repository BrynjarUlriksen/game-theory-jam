import Link from "next/link";

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-serif text-xl font-semibold tracking-tight ${className}`}>
      Game Theory <span className="text-korall">Jam</span>
    </span>
  );
}

const links = [
  { href: "/ledertavle", label: "Ledertavle" },
  { href: "/program", label: "Program" },
  { href: "/regler", label: "Regler" },
];

export function SiteHeader() {
  return (
    <header className="bg-krem">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-4">
        <Link href="/" className="text-burgunder">
          <Wordmark />
        </Link>
        <nav className="flex gap-1 text-sm font-medium">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-full px-3 py-1.5 text-burgunder hover:bg-lys-krem"
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-auto bg-burgunder text-krem">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-8 text-sm">
        <Wordmark className="text-krem" />
        <div className="flex gap-4 opacity-80">
          <Link href="/skjerm" className="hover:underline">
            Storskjerm
          </Link>
          <Link href="/admin" className="hover:underline">
            Admin
          </Link>
        </div>
      </div>
    </footer>
  );
}
