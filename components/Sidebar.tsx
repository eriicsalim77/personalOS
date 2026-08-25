"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  { href: "/", label: "Dashboard", icon: "⚡" },
  { href: "/jobs", label: "Jobs", icon: "💼" },
  { href: "/jobs/new", label: "Add Job", icon: "➕" },
  { href: "/contacts", label: "Contacts", icon: "👥" },
  { href: "/signal-search", label: "Signal Search", icon: "🎯" },
];

export default function Sidebar() {
  const path = usePathname();

  return (
    <aside className="w-52 shrink-0 bg-[#1a1d26] border-r border-[#2a2d3a] flex flex-col">
      <div className="p-5 border-b border-[#2a2d3a]">
        <p className="text-xs text-[#6b7280] uppercase tracking-wider mb-1">Eric Salim</p>
        <p className="text-sm font-semibold text-[#e8eaf0]">Job Search OS</p>
        <p className="text-xs text-[#4f6ef7] mt-1">🎯 OPT · July 2026</p>
      </div>

      <nav className="flex-1 p-3 space-y-1">
        {nav.map(({ href, label, icon }) => {
          const active = path === href || (href !== "/" && path.startsWith(href) && href !== "/jobs/new");
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors ${
                active
                  ? "bg-[#4f6ef7]/10 text-[#4f6ef7] font-medium"
                  : "text-[#6b7280] hover:text-[#e8eaf0] hover:bg-[#2a2d3a]"
              }`}
            >
              <span>{icon}</span>
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#2a2d3a]">
        <p className="text-xs text-[#6b7280]">Roles: Analyst · Associate · Coordinator</p>
      </div>
    </aside>
  );
}
