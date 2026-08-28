"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";

const STEPS = [
  { path: "/", label: "Onboard", n: 1 },
  { path: "/connect", label: "Connect", n: 2 },
  { path: "/rank", label: "Rank", n: 3 },
  { path: "/activate", label: "Activate", n: 4 },
  { path: "/track", label: "Track", n: 5 },
  { path: "/evaluate", label: "Evaluate", n: 6 },
];

function activeIndex(pathname: string): number {
  if (pathname === "/") return 0;
  const idx = STEPS.findIndex(
    (s) => s.path !== "/" && pathname.startsWith(s.path)
  );
  return idx === -1 ? 0 : idx;
}

export default function StepHeader() {
  const pathname = usePathname();
  const active = activeIndex(pathname);

  return (
    <nav aria-label="Progress" className="w-full">
      <ol className="flex items-center gap-1 overflow-x-auto">
        {STEPS.map((s, i) => {
          const isActive = i === active;
          const isDone = i < active;
          return (
            <li key={s.path} className="flex items-center flex-1 min-w-0">
              <Link
                href={s.path}
                className={`flex items-center gap-2 py-2 px-2 rounded-lg group ${
                  isActive ? "text-[#1a1a1a]" : "text-[#6b6b6b]"
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold shrink-0 ${
                    isActive
                      ? "bg-[#ea580c] text-white"
                      : isDone
                        ? "bg-[#1a1a1a] text-white"
                        : "bg-[#e5e5e0] text-[#6b6b6b]"
                  }`}
                >
                  {isDone ? "✓" : s.n}
                </span>
                <span
                  className={`text-sm font-medium whitespace-nowrap ${
                    isActive ? "text-[#1a1a1a]" : ""
                  }`}
                >
                  {s.label}
                </span>
              </Link>
              {i < STEPS.length - 1 && (
                <div
                  className={`flex-1 h-px mx-1 ${
                    i < active ? "bg-[#1a1a1a]" : "bg-[#e5e5e0]"
                  }`}
                />
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
