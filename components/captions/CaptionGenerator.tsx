"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Sparkles, Copy } from "lucide-react";
import { generateCaption } from "@/lib/api";
import { GenerateCaptionResponse } from "@/types";

const TONES = ["친근한", "전문적", "유머러스"] as const;

const schema = z.object({
  topic: z.string().min(1, "포스팅 주제를 입력해 주세요."),
  extraContext: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function CaptionGenerator() {
  const [tone, setTone] = useState<string>("친근한");
  const [hashtagCount, setHashtagCount] = useState(10);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GenerateCaptionResponse | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    setLoading(true);
    const toastId = toast.loading("AI 캡션 생성 중...");
    try {
      const res = await generateCaption({
        topic: data.topic,
        tone,
        hashtag_count: hashtagCount,
        language: "ko",
        extra_context: data.extraContext || undefined,
      });
      setResult(res);
      toast.success("캡션이 생성되었습니다.", { id: toastId });
    } catch {
      toast.error("캡션 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.", { id: toastId });
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!result) return;
    await navigator.clipboard.writeText(result.full_text);
    toast.success("클립보드에 복사되었습니다.");
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2 max-w-4xl">
      {/* Input Form */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">캡션 설정</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="topic">포스팅 주제 *</Label>
              <Input
                id="topic"
                placeholder="예: 카페 신메뉴 아이스 라떼"
                {...register("topic")}
              />
              {errors.topic && (
                <p className="text-xs text-red-500">{errors.topic.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>말투 스타일</Label>
              <div className="flex gap-2">
                {TONES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTone(t)}
                    className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                      tone === t
                        ? "border-blue-500 bg-blue-50 text-blue-700"
                        : "border-gray-200 text-gray-600 hover:border-gray-300"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="hashtag-count">해시태그 수: {hashtagCount}개</Label>
              <input
                id="hashtag-count"
                type="range"
                min={5}
                max={30}
                value={hashtagCount}
                onChange={(e) => setHashtagCount(Number(e.target.value))}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-400">
                <span>5개</span>
                <span>30개</span>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="extraContext">추가 정보 (선택)</Label>
              <textarea
                id="extraContext"
                placeholder="예: 20% 할인 이벤트, 오늘만 특가"
                {...register("extraContext")}
                rows={3}
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
              />
            </div>

            <Button type="submit" className="w-full gap-2" disabled={loading}>
              <Sparkles className="h-4 w-4" />
              {loading ? "생성 중..." : "AI 캡션 생성"}
            </Button>
          </form>
        </CardContent>
      </Card>

      {/* Result */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base">생성된 캡션</CardTitle>
          {result && (
            <Button variant="outline" size="sm" onClick={handleCopy} className="gap-2">
              <Copy className="h-4 w-4" />
              복사
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {!result ? (
            <div className="flex h-64 items-center justify-center text-gray-300">
              <div className="text-center">
                <Sparkles className="mx-auto mb-3 h-12 w-12 opacity-30" />
                <p className="text-sm">왼쪽에서 설정 후 생성하세요</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-xs font-medium text-gray-400 mb-2">본문</p>
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{result.caption}</p>
              </div>
              <Separator />
              <div>
                <p className="text-xs font-medium text-gray-400 mb-2">해시태그</p>
                <div className="flex flex-wrap gap-1">
                  {result.hashtags.map((tag, i) => (
                    <span
                      key={i}
                      className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
