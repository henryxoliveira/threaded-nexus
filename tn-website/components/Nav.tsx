import { GitHubIcon } from "./GitHubIcon";
import { Logo } from "./Logo";

const links = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#stack", label: "Stack" },
  { href: "#status", label: "Status" },
];

export function Nav() {
  return (
    <header className="border-b border-rule">
      <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-[22px] sm:px-9">
        <a href="#" className="flex items-center gap-3 text-ink">
          <Logo className="h-8 w-8 shrink-0" />
          <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft">
            <span className="text-ink">●</span> Threaded Nexus
          </span>
        </a>

        <nav className="flex items-center gap-5 sm:gap-8">
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 sm:gap-8">
            {links.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  className="font-mono text-[11px] uppercase tracking-[0.14em] text-ink-soft hover:text-ink"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <a
            href="https://github.com/henryxoliveira/threaded-nexus"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub repository"
            className="text-ink-soft hover:text-ink"
          >
            <GitHubIcon className="h-[18px] w-[18px]" />
          </a>
        </nav>
      </div>
    </header>
  );
}
