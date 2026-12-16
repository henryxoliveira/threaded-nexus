const technologies = ["Postgres", "Redis", "BullMQ", "A local LLM"];

export function Stack() {
  return (
    <section id="stack" className="mx-auto max-w-[1280px] px-9 pb-20">
      <div className="mb-6 flex items-baseline justify-between border-b border-rule pb-3.5">
        <h2 className="font-mono text-sm font-medium uppercase tracking-[0.18em]">
          {"// Stack"}
        </h2>
        <span className="font-mono text-[11px] tracking-[0.14em] text-ink-soft">
          current intent
        </span>
      </div>

      <div className="border border-line bg-panel px-8 py-10 md:px-12">
        <p className="text-lg font-medium tracking-[-0.02em]">
          {technologies.join(" · ")}
        </p>
        <p className="mt-6 font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          Nothing is fixed yet. The agent runtime is still open: OpenClaw or
          another open-source framework.
        </p>
      </div>
    </section>
  );
}
