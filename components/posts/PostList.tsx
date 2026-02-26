"use client";

import { useState } from "react";
import useSWR from "swr";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { listPosts, deletePost } from "@/lib/api";
import { Post, PostListResponse } from "@/types";

const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  pending:    { label: "대기",   variant: "secondary" },
  scheduled:  { label: "예약됨", variant: "outline" },
  processing: { label: "처리중", variant: "secondary" },
  success:    { label: "완료",   variant: "default" },
  failed:     { label: "실패",   variant: "destructive" },
};

const typeMap: Record<string, string> = {
  photo:    "사진",
  carousel: "캐러셀",
  video:    "동영상",
  reel:     "릴스",
};

export function PostList() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const { data, isLoading, mutate } = useSWR<PostListResponse>(
    `posts-${page}`,
    () => listPosts(page, 20)
  );

  const [pendingDelete, setPendingDelete] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deletePost(pendingDelete.id);
      mutate();
      toast.success("포스팅이 삭제되었습니다.");
    } catch {
      toast.error("포스팅 삭제에 실패했습니다.");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  const totalPages = data ? Math.ceil(data.total / 20) : 1;

  return (
    <>
      <div className="space-y-4">
        <div className="flex justify-end">
          <Link href="/posts/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              새 포스팅
            </Button>
          </Link>
        </div>

        <div className="rounded-lg border bg-white">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>캡션</TableHead>
                <TableHead>유형</TableHead>
                <TableHead>상태</TableHead>
                <TableHead>예약 시간</TableHead>
                <TableHead>생성일</TableHead>
                <TableHead className="w-12" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <TableCell key={j}>
                        <div className="h-4 animate-pulse rounded bg-gray-100" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !data || data.items.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center text-gray-400">
                    포스팅이 없습니다.
                  </TableCell>
                </TableRow>
              ) : (
                data.items.map((post) => {
                  const s = statusMap[post.status] ?? { label: post.status, variant: "secondary" as const };
                  return (
                    <TableRow
                      key={post.id}
                      className="cursor-pointer hover:bg-gray-50"
                      onClick={() => router.push(`/posts/${post.id}`)}
                    >
                      <TableCell className="max-w-[200px]">
                        <span className="truncate block">{post.caption || "(캡션 없음)"}</span>
                      </TableCell>
                      <TableCell>{typeMap[post.post_type] ?? post.post_type}</TableCell>
                      <TableCell>
                        <Badge variant={s.variant}>{s.label}</Badge>
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {post.scheduled_at
                          ? new Date(post.scheduled_at).toLocaleString("ko-KR")
                          : "즉시"}
                      </TableCell>
                      <TableCell className="text-sm text-gray-500">
                        {new Date(post.created_at).toLocaleDateString("ko-KR")}
                      </TableCell>
                      <TableCell
                        onClick={(e) => e.stopPropagation()} // 삭제 버튼 클릭이 행 이동을 막음
                      >
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-400 hover:text-red-600"
                          onClick={() => setPendingDelete(post)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>

        {data && totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-sm text-gray-600">{page} / {totalPages}</span>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="포스팅 삭제"
        description={
          pendingDelete
            ? `"${pendingDelete.caption?.slice(0, 30) || "이 포스팅"}"을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`
            : ""
        }
        confirmLabel="삭제"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
