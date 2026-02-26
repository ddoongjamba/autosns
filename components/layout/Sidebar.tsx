"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FileText,
  Sparkles,
  CreditCard,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useSidebar } from "./SidebarContext";

const navItems = [
  { href: "/dashboard", label: "대시보드", icon: LayoutDashboard },
  { href: "/accounts", label: "IG 계정", icon: Users },
  { href: "/posts", label: "포스팅", icon: FileText },
  { href: "/captions", label: "AI 캡션", icon: Sparkles },
  { href: "/subscription", label: "구독 관리", icon: CreditCard },
];

export function Sidebar() {
  const pathname = usePathname();
  const { open, close } = useSidebar();

  const nav = (
    <aside className="flex h-full w-56 flex-col border-r bg-background">
      <div className="flex h-14 items-center border-b px-6">
        <span className="text-lg font-bold text-blue-600">AutoSNS</span>
      </div>
      <nav className="flex-1 space-y-1 p-3">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active =
            pathname === href ||
            (href !== "/dashboard" && pathname.startsWith(href));
          return (
            <Link
              key={href}
              href={href}
              onClick={close}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-400"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );

  return (
    <>
      {/* 데스크톱: 항상 표시 */}
      <div className="hidden lg:flex lg:h-screen lg:w-56 lg:flex-shrink-0">
        {nav}
      </div>

      {/* 모바일: 오버레이 슬라이드 */}
      {/* 백드롭 */}
      <div
        className={cn(
          "fixed inset-0 z-40 bg-black/50 transition-opacity lg:hidden",
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={close}
        aria-hidden="true"
      />
      {/* 사이드바 패널 */}
      <div
        className={cn(
          "fixed inset-y-0 left-0 z-50 h-full w-56 transform transition-transform duration-300 ease-in-out lg:hidden",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {nav}
      </div>
    </>
  );
}
