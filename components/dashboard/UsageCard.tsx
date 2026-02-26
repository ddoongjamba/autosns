"use client";

import useSWR from "swr";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getMyUsage } from "@/lib/api";
import { UsageResponse } from "@/types";

export function UsageCard() {
  const { data, isLoading } = useSWR<UsageResponse>("usage", getMyUsage);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-medium text-gray-500">이번 달 사용량</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-8 animate-pulse rounded bg-gray-100" />
        </CardContent>
      </Card>
    );
  }

  if (!data) return null;

  const isUnlimited = data.limit === -1;
  const percent = isUnlimited ? 0 : Math.round((data.used / data.limit) * 100);
  const planLabel: Record<string, string> = { free: "무료", standard: "스탠다드", pro: "프로" };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-gray-500">이번 달 포스팅 사용량</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-end justify-between">
          <span className="text-3xl font-bold">{data.used}</span>
          <span className="text-sm text-gray-500">
            {isUnlimited ? "무제한" : `/ ${data.limit}회`}
          </span>
        </div>
        {!isUnlimited && (
          <Progress value={percent} className="h-2" />
        )}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <span>플랜: {planLabel[data.plan] ?? data.plan}</span>
          {!isUnlimited && data.remaining !== null && (
            <span>{data.remaining}회 남음</span>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
