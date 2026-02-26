"use client";

import useSWR from "swr";
import { useTheme } from "next-themes";
import { LogOut, Menu, Sun, Moon, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/useAuth";
import { getMe } from "@/lib/api";
import { User } from "@/types";
import { useSidebar } from "./SidebarContext";

interface HeaderProps {
  title: string;
}

const planLabel: Record<string, string> = {
  free: "무료",
  standard: "스탠다드",
  pro: "프로",
};

export function Header({ title }: HeaderProps) {
  const { logout } = useAuth();
  const { toggle } = useSidebar();
  const { theme, setTheme } = useTheme();
  const { data: user } = useSWR<User>("me", getMe, {
    revalidateOnFocus: false,
  });

  function toggleTheme() {
    setTheme(theme === "dark" ? "light" : "dark");
  }

  return (
    <header className="flex h-14 items-center justify-between border-b bg-background px-4 lg:px-6">
      <div className="flex items-center gap-3">
        {/* 모바일 햄버거 버튼 */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggle}
          className="lg:hidden text-muted-foreground"
          aria-label="메뉴 열기"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <h1 className="text-base font-semibold text-foreground">{title}</h1>
      </div>

      <div className="flex items-center gap-3">
        {user && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
              <UserIcon className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <span className="hidden sm:block">{user.email}</span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">
              {planLabel[user.plan] ?? user.plan}
            </span>
          </div>
        )}

        {/* 다크 모드 토글 */}
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          className="text-muted-foreground hover:text-foreground"
          aria-label="테마 전환"
        >
          <Sun className="h-4 w-4 rotate-0 scale-100 transition-transform dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-4 w-4 rotate-90 scale-0 transition-transform dark:rotate-0 dark:scale-100" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={logout}
          className="gap-2 text-muted-foreground hover:text-foreground"
        >
          <LogOut className="h-4 w-4" />
          <span className="hidden sm:block">로그아웃</span>
        </Button>
      </div>
    </header>
  );
}
