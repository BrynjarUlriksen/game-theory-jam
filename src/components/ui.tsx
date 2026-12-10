export function StatusPill({ status }: { status: "planlagt" | "live" | "ferdig" }) {
  const styles = {
    planlagt: "bg-lilla-10 text-lilla",
    live: "bg-korall text-white",
    ferdig: "bg-gull text-burgunder",
  } as const;
  const label = { planlagt: "Planlagt", live: "Pågår nå", ferdig: "Ferdig" } as const;
  return <span className={`pill ${styles[status]}`}>{label[status]}</span>;
}

export function Loading({ label = "Laster …" }: { label?: string }) {
  return <p className="py-10 text-center text-sm text-burgunder-50">{label}</p>;
}

export function PageTitle({ kicker, title, children }: { kicker?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="py-8 sm:py-12">
      {kicker && <p className="mb-2 text-xs font-semibold tracking-widest text-korall uppercase">{kicker}</p>}
      <h1 className="text-4xl font-semibold sm:text-5xl">{title}</h1>
      {children && <div className="mt-3 max-w-2xl text-burgunder-50">{children}</div>}
    </div>
  );
}
