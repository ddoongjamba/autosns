import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { CreatePostForm } from "@/components/posts/CreatePostForm";

export const metadata: Metadata = { title: "새 포스팅" };

export default function NewPostPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="새 포스팅 만들기" />
      <div className="flex-1 p-6">
        <CreatePostForm />
      </div>
    </div>
  );
}
