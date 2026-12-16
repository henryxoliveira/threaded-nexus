export function Footer() {
  return (
    <footer className="border-t border-rule">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between px-9 py-8">
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
          <span className="text-ink">●</span> Threaded Nexus
        </span>
        <a
          href="https://github.com/henryxoliveira/threaded-nexus"
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft hover:text-ink"
        >
          GitHub
        </a>
      </div>
    </footer>
  );
}
