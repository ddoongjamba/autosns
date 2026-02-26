import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { PostList } from "@/components/posts/PostList";

export const metadata: Metadata = { title: "포스팅 관리" };

export default function PostsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="포스팅 관리" />
      <div className="flex-1 p-6">
        <PostList />
      </div>
    </div>
  );
}
