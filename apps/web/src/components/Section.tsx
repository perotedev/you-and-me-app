/** A Settings card with its title. */
export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card flex flex-col gap-3 p-5">
      <h2 className="font-display text-2xl font-bold text-ink">{title}</h2>
      {children}
    </section>
  );
}
