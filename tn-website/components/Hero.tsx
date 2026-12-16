import { Logo } from "./Logo";

export function Hero() {
  return (
    <section className="mx-auto max-w-[1280px] px-9 pt-16 pb-20">
      <div className="grid items-center gap-12 border border-line bg-panel p-9 md:grid-cols-2 md:gap-12 md:p-14">
        <div className="relative flex aspect-square items-center justify-center">
          <div
            className="pointer-events-none absolute inset-0 border border-dashed"
            style={{ borderColor: "rgba(17, 17, 17, 0.06)" }}
          />
          <Logo className="h-[78%] w-[78%] text-ink" />
        </div>

        <div className="flex flex-col gap-7">
          <h1 className="text-[clamp(48px,6vw,84px)] leading-[0.92] font-semibold tracking-[-0.025em]">
            Threaded
            <span className="block font-medium italic">Nexus</span>
          </h1>
          <p className="max-w-[38ch] text-lg leading-[1.45] text-ink-soft">
            Threaded Nexus is an always-on personal agent that runs on your
            own server. It gathers your professional conversations into one
            thread per person and per role, and proposes the next step.
            Storage and inference stay on your hardware, and nothing runs
            without your approval.
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            <span className="text-ink">●</span> Open source · design phase
          </p>
        </div>
      </div>
    </section>
  );
}
