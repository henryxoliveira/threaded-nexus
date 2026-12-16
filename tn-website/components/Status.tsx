const commands = [
  "git clone https://github.com/henryxoliveira/threaded-nexus",
  "cd threaded-nexus",
  "less README.md",
];

export function Status() {
  return (
    <section id="status" className="mx-auto max-w-[1280px] px-9 pb-20">
      <div className="mb-6 flex items-baseline justify-between border-b border-rule pb-3.5">
        <h2 className="font-mono text-sm font-medium uppercase tracking-[0.18em]">
          {"// Status"}
        </h2>
        <span className="font-mono text-[11px] tracking-[0.14em] text-ink-soft">
          design phase
        </span>
      </div>

      <div className="border border-line bg-ink text-bone">
        <div className="border-b border-white/10 px-6 py-4 font-mono text-[11px] uppercase tracking-[0.14em] text-bone/60">
          No agent code to install yet
        </div>
        <pre className="overflow-x-auto px-6 py-8 font-mono text-[13px] leading-7">
          {commands.map((cmd) => (
            <div key={cmd}>
              <span className="mr-4 select-none text-bone/30">$</span>
              {cmd}
            </div>
          ))}
        </pre>
        <div className="border-t border-white/10 px-6 py-4 font-mono text-[11px] tracking-[0.08em] text-bone/60">
          The README holds the vision, the principles, and the open questions.
          The plan changes as the project is built.
        </div>
      </div>
    </section>
  );
}
