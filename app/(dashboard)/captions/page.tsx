import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { CaptionGenerator } from "@/components/captions/CaptionGenerator";

export const metadata: Metadata = { title: "AI 캡션 생성" };

export default function CaptionsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="AI 캡션 생성" />
      <div className="flex-1 p-6">
        <CaptionGenerator />
      </div>
    </div>
  );
}
