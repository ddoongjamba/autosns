"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  ArrowLeft,
  Copy,
  Trash2,
  Clock,
  CheckCircle,
  XCircle,
  Loader2,
  Calendar,
  ImageIcon,
  AlertTriangle,
} from "lucide-react";
import { getPost, deletePost } from "@/lib/api";
import { Post } from "@/types";

const statusConfig: Record<
  string,
  {
    label: string;
    variant: "default" | "secondary" | "destructive" | "outline";
    icon: React.ElementType;
    color: string;
  }
> = {
  pending:    { label: "대기 중",  variant: "secondary",    icon: Clock,        color: "text-gray-500" },
  scheduled:  { label: "예약됨",   variant: "outline",      icon: Calendar,     color: "text-blue-500" },
  processing: { label: "처리 중",  variant: "secondary",    icon: Loader2,      color: "text-yellow-500" },
  success:    { label: "게시 완료", variant: "default",      icon: CheckCircle,  color: "text-green-500" },
  failed:     { label: "실패",     variant: "destructive",  icon: XCircle,      color: "text-red-500" },
};

const typeLabel: Record<string, string> = {
  photo: "사진", carousel: "캐러셀", video: "동영상", reel: "릴스",
};

function MetaRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between py-2.5">
      <span className="text-sm text-gray-500 shrink-0 w-28">{label}</span>
      <span className="text-sm text-gray-900 text-right">{value}</span>
    </div>
  );
}

interface Props {
  postId: number;
}

export function PostDetail({ postId }: Props) {
  const router = useRouter();
  const { data: post, isLoading } = useSWR<Post>(`post-${postId}`, () => getPost(postId));

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    setDeleting(true);
    try {
      await deletePost(postId);
      toast.success("포스팅이 삭제되었습니다.");
      router.push("/posts");
    } catch {
      toast.error("포스팅 삭제에 실패했습니다.");
      setDeleting(false);
      setShowDeleteDialog(false);
    }
  }

  async function handleCopyCaption() {
    if (!post?.caption) return;
    await navigator.clipboard.writeText(post.caption);
    toast.success("캡션이 복사되었습니다.");
  }

  if (isLoading) {
    return (
      <div className="space-y-4 max-w-2xl">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-32 animate-pulse rounded-lg bg-gray-100" />
        ))}
      </div>
    );
  }

  if (!post) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400">
        <XCircle className="mb-3 h-12 w-12 opacity-30" />
        <p>포스팅을 찾을 수 없습니다.</p>
        <Button variant="ghost" className="mt-4" onClick={() => router.push("/posts")}>
          목록으로 돌아가기
        </Button>
      </div>
    );
  }

  const status = statusConfig[post.status] ?? statusConfig.pending;
  const StatusIcon = status.icon;

  return (
    <>
      <div className="max-w-2xl space-y-5">
        {/* 상단 액션바 */}
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push("/posts")}
            className="gap-2 text-gray-600"
          >
            <ArrowLeft className="h-4 w-4" />
            포스팅 목록
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowDeleteDialog(true)}
            className="gap-2 text-red-500 hover:text-red-600 hover:border-red-300"
          >
            <Trash2 className="h-4 w-4" />
            삭제
          </Button>
        </div>

        {/* 상태 카드 */}
        <Card>
          <CardContent className="flex items-center gap-4 py-5">
            <div className={`rounded-full bg-gray-50 p-3 ${status.color}`}>
              <StatusIcon className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <Badge variant={status.variant} className="text-sm px-3 py-0.5">
                  {status.label}
                </Badge>
                <span className="text-sm text-gray-400">
                  {typeLabel[post.post_type] ?? post.post_type}
                </span>
              </div>
              <p className="mt-1 text-xs text-gray-400">
                포스팅 #{post.id} · 계정 #{post.account_id}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* 실패 에러 메시지 */}
        {post.status === "failed" && post.error_message && (
          <Card className="border-red-200 bg-red-50">
            <CardContent className="flex gap-3 py-4">
              <AlertTriangle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-red-700">게시 실패 사유</p>
                <p className="mt-1 text-sm text-red-600">{post.error_message}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* 캡션 */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">캡션</CardTitle>
            {post.caption && (
              <Button variant="ghost" size="sm" onClick={handleCopyCaption} className="gap-1.5 text-xs">
                <Copy className="h-3.5 w-3.5" />
                복사
              </Button>
            )}
          </CardHeader>
          <CardContent>
            {post.caption ? (
              <p className="text-sm leading-relaxed whitespace-pre-wrap text-gray-800">
                {post.caption}
              </p>
            ) : (
              <p className="text-sm text-gray-400">(캡션 없음)</p>
            )}
          </CardContent>
        </Card>

        {/* 미디어 파일 목록 */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-gray-500">
              미디어 파일 ({post.media_paths.length}개)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {post.media_paths.length === 0 ? (
              <p className="text-sm text-gray-400">첨부된 미디어 파일이 없습니다.</p>
            ) : (
              <ul className="space-y-2">
                {post.media_paths.map((path, i) => (
                  <li key={i} className="flex items-center gap-2 rounded-lg border bg-gray-50 px-3 py-2 text-sm">
                    <ImageIcon className="h-4 w-4 text-gray-400 shrink-0" />
                    <span className="truncate text-gray-700">{path.split("/").pop() ?? path}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* 메타 정보 */}
        <Card>
          <CardHeader className="pb-0">
            <CardTitle className="text-sm font-medium text-gray-500">상세 정보</CardTitle>
          </CardHeader>
          <CardContent className="divide-y">
            <MetaRow label="포스팅 유형" value={typeLabel[post.post_type] ?? post.post_type} />
            <MetaRow label="생성일시" value={new Date(post.created_at).toLocaleString("ko-KR")} />
            <MetaRow
              label="예약 시간"
              value={post.scheduled_at ? new Date(post.scheduled_at).toLocaleString("ko-KR") : "즉시 게시"}
            />
            {post.executed_at && (
              <MetaRow
                label="실행 시간"
                value={new Date(post.executed_at).toLocaleString("ko-KR")}
              />
            )}
            <MetaRow label="계정 ID" value={`#${post.account_id}`} />
          </CardContent>
        </Card>
      </div>

      <ConfirmDialog
        open={showDeleteDialog}
        title="포스팅 삭제"
        description={`"${post.caption?.slice(0, 30) || "이 포스팅"}"을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`}
        confirmLabel="삭제"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteDialog(false)}
      />
    </>
  );
}
