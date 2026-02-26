"use client";

import useSWR from "swr";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { listPosts } from "@/lib/api";
import { PostListResponse } from "@/types";

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending: { label: "대기", variant: "secondary" },
  scheduled: { label: "예약됨", variant: "outline" },
  processing: { label: "처리중", variant: "secondary" },
  success: { label: "완료", variant: "default" },
  failed: { label: "실패", variant: "destructive" },
};

export function RecentPosts() {
  const { data, isLoading } = useSWR<PostListResponse>("posts-recent", () => listPosts(1, 5));

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-gray-500">최근 포스팅</CardTitle>
        <Link href="/posts">
          <Button variant="ghost" size="sm" className="text-xs">
            전체보기
          </Button>
        </Link>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-10 animate-pulse rounded bg-gray-100" />
            ))}
          </div>
        ) : !data || data.items.length === 0 ? (
          <p className="py-4 text-center text-sm text-gray-400">포스팅이 없습니다.</p>
        ) : (
          <div className="space-y-2">
            {data.items.map((post) => {
              const s = statusMap[post.status] ?? { label: post.status, variant: "secondary" as const };
              return (
                <div
                  key={post.id}
                  className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm"
                >
                  <span className="truncate max-w-[200px] text-gray-700">
                    {post.caption || "(캡션 없음)"}
                  </span>
                  <Badge variant={s.variant}>{s.label}</Badge>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
