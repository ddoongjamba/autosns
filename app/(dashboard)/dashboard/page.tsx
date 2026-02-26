import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { UsageCard } from "@/components/dashboard/UsageCard";
import { RecentPosts } from "@/components/dashboard/RecentPosts";

export const metadata: Metadata = { title: "대시보드" };

export default function DashboardPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="대시보드" />
      <div className="flex-1 p-6 space-y-6">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <UsageCard />
        </div>
        <RecentPosts />
      </div>
    </div>
  );
}
