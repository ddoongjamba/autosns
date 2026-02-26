"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Upload, X, Sparkles, Video, Loader2 } from "lucide-react";
import { listAccounts, uploadMedia, createPost, generateCaption } from "@/lib/api";
import { IGAccount, MediaFile } from "@/types";

interface PreviewItem {
  uid: string;
  file: File;
  previewUrl: string;
  uploading: boolean;
  mediaFile?: MediaFile;
}

const POST_TYPES = [
  { value: "photo", label: "사진" },
  { value: "carousel", label: "캐러셀" },
  { value: "video", label: "동영상" },
  { value: "reel", label: "릴스" },
] as const;

const schema = z.object({
  accountId: z.string().min(1, "계정을 선택해 주세요."),
  postType: z.enum(["photo", "carousel", "video", "reel"]),
  caption: z.string().optional(),
  scheduledAt: z.string().optional(),
});
type FormData = z.infer<typeof schema>;

export function CreatePostForm() {
  const router = useRouter();
  const { data: accounts } = useSWR<IGAccount[]>("accounts", listAccounts);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: { postType: "photo" },
  });

  const postType = watch("postType");

  const [previewItems, setPreviewItems] = useState<PreviewItem[]>([]);
  const [generatingCaption, setGeneratingCaption] = useState(false);
  const [captionTopic, setCaptionTopic] = useState("");
  const [mediaError, setMediaError] = useState("");

  // Cleanup object URLs on unmount
  useEffect(() => {
    return () => {
      previewItems.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    if (fileInputRef.current) fileInputRef.current.value = "";
    setMediaError("");

    const newItems: PreviewItem[] = files.map((file) => ({
      uid: crypto.randomUUID(),
      file,
      previewUrl: URL.createObjectURL(file),
      uploading: true,
    }));
    setPreviewItems((prev) => [...prev, ...newItems]);

    await Promise.all(
      newItems.map(async (item) => {
        try {
          const mediaFile = await uploadMedia(item.file);
          setPreviewItems((prev) =>
            prev.map((p) =>
              p.uid === item.uid ? { ...p, uploading: false, mediaFile } : p
            )
          );
        } catch {
          URL.revokeObjectURL(item.previewUrl);
          setPreviewItems((prev) => prev.filter((p) => p.uid !== item.uid));
          toast.error(`"${item.file.name}" 업로드 실패`);
        }
      })
    );
  }

  function removeFile(uid: string) {
    setPreviewItems((prev) => {
      const item = prev.find((p) => p.uid === uid);
      if (item) URL.revokeObjectURL(item.previewUrl);
      return prev.filter((p) => p.uid !== uid);
    });
  }

  async function handleGenerateCaption() {
    if (!captionTopic.trim()) {
      toast.error("캡션 주제를 입력해 주세요.");
      return;
    }
    setGeneratingCaption(true);
    const toastId = toast.loading("AI 캡션 생성 중...");
    try {
      const result = await generateCaption({
        topic: captionTopic,
        tone: "친근한",
        hashtag_count: 10,
        language: "ko",
      });
      setValue("caption", result.full_text);
      toast.success("캡션이 생성되었습니다.", { id: toastId });
    } catch {
      toast.error("캡션 생성에 실패했습니다.", { id: toastId });
    } finally {
      setGeneratingCaption(false);
    }
  }

  async function onSubmit(data: FormData) {
    const uploadedMediaFiles = previewItems.filter((p) => p.mediaFile && !p.uploading);
    if (uploadedMediaFiles.length === 0) {
      setMediaError("미디어 파일을 업로드해 주세요.");
      return;
    }
    if (previewItems.some((p) => p.uploading)) {
      setMediaError("업로드가 완료될 때까지 기다려 주세요.");
      return;
    }

    try {
      await createPost({
        account_id: Number(data.accountId),
        post_type: data.postType,
        caption: data.caption ?? "",
        media_file_ids: uploadedMediaFiles.map((p) => p.mediaFile!.id),
        scheduled_at: data.scheduledAt || null,
      });
      toast.success(data.scheduledAt ? "포스팅이 예약되었습니다." : "포스팅이 생성되었습니다.");
      router.push("/posts");
    } catch (err: unknown) {
      const msg = (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail;
      toast.error(msg || "포스팅 생성에 실패했습니다.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 max-w-2xl">
      {/* Account Selection */}
      <div className="space-y-2">
        <Label htmlFor="account">Instagram 계정</Label>
        <select
          id="account"
          {...register("accountId")}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">계정 선택...</option>
          {accounts?.map((a) => (
            <option key={a.id} value={String(a.id)}>
              @{a.username}
            </option>
          ))}
        </select>
        {errors.accountId && (
          <p className="text-xs text-red-500">{errors.accountId.message}</p>
        )}
      </div>

      {/* Post Type */}
      <div className="space-y-2">
        <Label>포스팅 유형</Label>
        <div className="flex gap-2">
          {POST_TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              onClick={() => setValue("postType", t.value)}
              className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                postType === t.value
                  ? "border-blue-500 bg-blue-50 text-blue-700"
                  : "border-gray-200 text-gray-600 hover:border-gray-300"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Media Upload */}
      <div className="space-y-2">
        <Label>미디어 파일</Label>
        <Card
          className="cursor-pointer border-dashed hover:border-blue-300"
          onClick={() => fileInputRef.current?.click()}
        >
          <CardContent className="flex flex-col items-center py-8 text-gray-400">
            <Upload className="mb-2 h-8 w-8" />
            <p className="text-sm">클릭하여 파일 선택</p>
            <p className="text-xs mt-1">이미지 또는 동영상</p>
          </CardContent>
        </Card>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          multiple
          className="hidden"
          onChange={handleFileChange}
        />
        {mediaError && <p className="text-xs text-red-500">{mediaError}</p>}
        {previewItems.length > 0 && (
          <div className="grid grid-cols-3 gap-3 mt-3 sm:grid-cols-4">
            {previewItems.map((item) => {
              const isVideo = item.file.type.startsWith("video/");
              return (
                <div
                  key={item.uid}
                  className="group relative aspect-square overflow-hidden rounded-lg border bg-gray-100"
                >
                  {isVideo ? (
                    <div className="flex h-full flex-col items-center justify-center gap-1 text-gray-400">
                      <Video className="h-8 w-8" />
                      <span className="px-2 text-center text-[10px] leading-tight line-clamp-2">
                        {item.file.name}
                      </span>
                    </div>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-full w-full object-cover"
                    />
                  )}
                  {item.uploading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-black/40">
                      <Loader2 className="h-6 w-6 animate-spin text-white" />
                    </div>
                  )}
                  {!item.uploading && (
                    <button
                      type="button"
                      onClick={() => removeFile(item.uid)}
                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-white opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-500"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Separator />

      {/* Caption */}
      <div className="space-y-3">
        <Label htmlFor="caption">캡션</Label>
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="AI 캡션 주제 입력 (예: 카페 신메뉴)"
            value={captionTopic}
            onChange={(e) => setCaptionTopic(e.target.value)}
            className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button
            type="button"
            variant="outline"
            onClick={handleGenerateCaption}
            disabled={generatingCaption}
            className="gap-2 shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            {generatingCaption ? "생성 중..." : "AI 생성"}
          </Button>
        </div>
        <textarea
          id="caption"
          {...register("caption")}
          placeholder="캡션을 입력하거나 AI로 생성하세요"
          rows={5}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring resize-none"
        />
      </div>

      {/* Schedule */}
      <div className="space-y-2">
        <Label htmlFor="scheduledAt">예약 시간 (선택)</Label>
        <input
          id="scheduledAt"
          type="datetime-local"
          {...register("scheduledAt")}
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <p className="text-xs text-gray-400">비워두면 즉시 게시됩니다.</p>
      </div>

      <div className="flex gap-3">
        <Button type="button" variant="outline" onClick={() => router.push("/posts")}>
          취소
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "생성 중..." : "포스팅 생성"}
        </Button>
      </div>
    </form>
  );
}
