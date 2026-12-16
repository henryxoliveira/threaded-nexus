function ArchitectureDiagram() {
  const box =
    "border border-line bg-panel px-4 py-3 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-soft";
  const arrow = "text-ink-soft font-mono text-xs";

  return (
    <div className="border border-line bg-panel p-8 md:p-10">
      <div className="flex flex-col items-center gap-4 md:flex-row md:justify-between md:gap-6">
        <div className={`${box} text-center`}>
          Your channels
          <br />
          What you text it
        </div>
        <span className={arrow}>→</span>
        <div className={`${box} text-center`}>Append-only store</div>
        <span className={arrow}>→</span>
        <div className={`${box} text-center`}>Local LLM</div>
        <span className={arrow}>→</span>
        <div className={`${box} text-center`}>Tool Gateway</div>
        <span className={arrow}>→</span>
        <div className={`${box} border-ink/20 text-center text-ink`}>
          Approval Queue
        </div>
      </div>
    </div>
  );
}

const steps = [
  {
    index: "001",
    title: "Capture",
    body: "Text the agent a screenshot of an email or the transcript of a call. Connectors pull in the rest from Gmail, Calendar, LinkedIn, iMessage, Telegram, Discord, and WhatsApp. Everything ingested is stored append-only and treated as untrusted data.",
  },
  {
    index: "002",
    title: "Thread",
    body: "A worker normalizes each interaction into a common schema. A local model then builds one thread per person and per role, summarizes it, and surfaces follow-ups.",
  },
  {
    index: "003",
    title: "Approve",
    body: "Proposed actions, such as a follow-up email, wait in an approval queue. Nothing runs until you approve, edit, or reject it, and each decision becomes training data for the agent.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto max-w-[1280px] px-9 pb-20">
      <div className="mb-6 flex items-baseline justify-between border-b border-rule pb-3.5">
        <h2 className="font-mono text-sm font-medium uppercase tracking-[0.18em]">
          {"// How it works"}
        </h2>
        <span className="font-mono text-[11px] tracking-[0.14em] text-ink-soft">
          planned design
        </span>
      </div>

      <ArchitectureDiagram />

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {steps.map((step) => (
          <div
            key={step.index}
            className="border border-line bg-panel p-7"
          >
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
              {step.index} — {step.title}
            </span>
            <p className="mt-4 text-base leading-normal text-ink-soft">
              {step.body}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
