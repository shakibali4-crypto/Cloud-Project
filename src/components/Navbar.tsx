import Link from "next/link";
import { Cloud } from "lucide-react";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/how-we-decide", label: "How We Decide" },
  { href: "/scenarios", label: "Scenarios" },
  { href: "/compare", label: "Compare" },
] as const;

interface NavbarProps {
  activePath?: (typeof NAV_LINKS)[number]["href"];
}

export function Navbar({ activePath = "/" }: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-800/80 bg-zinc-950/85 backdrop-blur">
      <nav
        aria-label="Primary"
        className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8"
      >
        <Link
          href="/"
          className="flex items-center gap-2.5 text-lg font-semibold tracking-tight text-zinc-50 transition-colors hover:text-sky-400"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
            <Cloud className="h-4 w-4" aria-hidden="true" />
          </span>
          <span>CloudWise</span>
        </Link>

        <ul className="flex items-center gap-1 sm:gap-1.5">
          {NAV_LINKS.map((link) => {
            const isActive = link.href === activePath;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors sm:px-3 ${
                    isActive
                      ? "bg-zinc-800 text-zinc-50"
                      : "text-zinc-400 hover:bg-zinc-900 hover:text-zinc-100"
                  }`}
                >
                  {link.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </header>
  );
}
