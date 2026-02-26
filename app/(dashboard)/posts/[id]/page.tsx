import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { PostDetail } from "@/components/posts/PostDetail";

export const metadata: Metadata = { title: "포스팅 상세" };

interface Props {
  params: Promise<{ id: string }>;
}

export default async function PostDetailPage({ params }: Props) {
  const { id } = await params;
  const postId = Number(id);

  return (
    <div className="flex flex-col h-full">
      <Header title="포스팅 상세" />
      <div className="flex-1 p-6">
        <PostDetail postId={postId} />
      </div>
    </div>
  );
}
