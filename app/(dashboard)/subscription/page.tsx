"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import Script from "next/script";
import { toast } from "sonner";
import { Header } from "@/components/layout/Header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Check, ArrowUp, ArrowDown } from "lucide-react";
import {
  listPlans,
  getMySubscription,
  getMyUsage,
  upgradePlan,
  verifyPayment,
} from "@/lib/api";
import { PlanInfo, PlanName, SubscriptionResponse, UsageResponse, User } from "@/types";
import { getMe } from "@/lib/api";

const PLAN_ORDER: PlanName[] = ["free", "standard", "pro"];

const planFeatures: Record<string, string[]> = {
  free: ["월 10회 포스팅", "기본 기능", "1개 IG 계정"],
  standard: ["월 20회 포스팅", "AI 캡션 생성", "3개 IG 계정", "예약 포스팅"],
  pro: ["무제한 포스팅", "모든 기능 포함", "무제한 IG 계정", "예약 포스팅", "우선 지원"],
};

const planLabel: Record<string, string> = {
  free: "무료",
  standard: "스탠다드",
  pro: "프로",
};

const planColors: Record<string, string> = {
  free: "border-gray-200",
  standard: "border-blue-400",
  pro: "border-purple-400",
};

// 플랜별 결제 금액 (백엔드와 동일하게 유지)
const PLAN_PRICES: Record<string, number> = {
  standard: 29000,
  pro: 59000,
};

function formatPrice(krw: number): string {
  if (krw === 0) return "무료";
  return `₩${krw.toLocaleString("ko-KR")}/월`;
}

export default function SubscriptionPage() {
  const { data: plans } = useSWR<PlanInfo[]>("plans", listPlans);
  const { data: sub, mutate: mutateSub } = useSWR<SubscriptionResponse>(
    "subscription",
    getMySubscription
  );
  const { data: usage, mutate: mutateUsage } = useSWR<UsageResponse>("usage", getMyUsage);
  const { data: user } = useSWR<User>("me", getMe, { revalidateOnFocus: false });

  const [loadingPlan, setLoadingPlan] = useState<PlanName | null>(null);
  const [sdkReady, setSdkReady] = useState(false);

  // 아임포트 SDK 초기화
  useEffect(() => {
    if (sdkReady && window.IMP) {
      const impCode = process.env.NEXT_PUBLIC_IMP_CODE ?? "";
      if (impCode) window.IMP.init(impCode);
    }
  }, [sdkReady]);

  const currentIdx = PLAN_ORDER.indexOf((sub?.plan ?? "free") as PlanName);
  const percent =
    usage && usage.limit !== -1 ? Math.round((usage.used / usage.limit) * 100) : 0;

  /** 무료 다운그레이드 — 결제 없이 직접 변경 */
  async function handleDowngradeToFree() {
    setLoadingPlan("free");
    try {
      const updated = await upgradePlan("free");
      mutateSub(updated);
      mutateUsage();
      toast.success("무료 플랜으로 변경되었습니다.");
    } catch {
      toast.error("플랜 변경에 실패했습니다.");
    } finally {
      setLoadingPlan(null);
    }
  }

  /** 유료 업그레이드 — 아임포트 결제 모달 → 서버 검증 → 플랜 변경 */
  function handlePaidUpgrade(targetPlan: "standard" | "pro") {
    if (!window.IMP) {
      toast.error("결제 모듈을 불러오는 중입니다. 잠시 후 다시 시도해 주세요.");
      return;
    }

    const impCode = process.env.NEXT_PUBLIC_IMP_CODE ?? "";
    if (!impCode || impCode === "imp_xxxxxxxxxx") {
      toast.error("아임포트 가맹점 코드가 설정되지 않았습니다. .env.local을 확인하세요.");
      return;
    }

    const merchantUid = `autosns_${targetPlan}_${Date.now()}`;
    const amount = PLAN_PRICES[targetPlan];

    setLoadingPlan(targetPlan);

    window.IMP.request_pay(
      {
        pg: "html5_inicis",          // 이니시스 (테스트: kakaopay)
        pay_method: "card",
        merchant_uid: merchantUid,
        name: `AutoSNS ${planLabel[targetPlan]} 플랜`,
        amount,
        buyer_email: user?.email ?? "",
        buyer_name: user?.email ?? "",
        buyer_tel: "010-0000-0000",  // 필수값 — 실제 구현 시 유저 정보 연동
      },
      async (response) => {
        if (!response.success || !response.imp_uid) {
          toast.error(response.error_msg ?? "결제가 취소되었습니다.");
          setLoadingPlan(null);
          return;
        }

        // 서버에서 결제 금액 재검증
        try {
          await verifyPayment(response.imp_uid, merchantUid, targetPlan);
          // 검증 성공 → SWR 캐시 갱신
          const newSub: SubscriptionResponse = {
            plan: targetPlan,
            monthly_limit: targetPlan === "pro" ? -1 : 20,
            is_active: true,
          };
          mutateSub(newSub);
          mutateUsage();
          toast.success(`${planLabel[targetPlan]} 플랜으로 업그레이드되었습니다!`);
        } catch {
          toast.error("결제 검증에 실패했습니다. 고객센터에 문의해 주세요.");
        } finally {
          setLoadingPlan(null);
        }
      }
    );
  }

  function handleChangePlan(plan: PlanInfo) {
    const targetPlan = plan.name as PlanName;
    const targetIdx = PLAN_ORDER.indexOf(targetPlan);

    if (targetIdx < currentIdx) {
      // 다운그레이드 (무료 플랜만 가능)
      handleDowngradeToFree();
    } else {
      // 업그레이드 → 결제 필요
      handlePaidUpgrade(targetPlan as "standard" | "pro");
    }
  }

  function getPlanButton(plan: PlanInfo) {
    const targetIdx = PLAN_ORDER.indexOf(plan.name as PlanName);
    const isCurrent = sub?.plan === plan.name;

    if (isCurrent) {
      return (
        <Button className="w-full mt-4" disabled variant="secondary">
          현재 플랜
        </Button>
      );
    }

    const isUpgrade = targetIdx > currentIdx;
    const isLoading = loadingPlan === plan.name;

    return (
      <Button
        className="w-full mt-4 gap-2"
        variant={isUpgrade ? "default" : "outline"}
        disabled={isLoading || loadingPlan !== null}
        onClick={() => handleChangePlan(plan)}
      >
        {isLoading ? (
          "처리 중..."
        ) : isUpgrade ? (
          <>
            <ArrowUp className="h-4 w-4" />
            업그레이드 {formatPrice(PLAN_PRICES[plan.name] ?? 0)}
          </>
        ) : (
          <>
            <ArrowDown className="h-4 w-4" />
            다운그레이드
          </>
        )}
      </Button>
    );
  }

  return (
    <>
      {/* 아임포트 SDK 로드 */}
      <Script
        src="https://cdn.iamport.kr/v1/iamport.js"
        onReady={() => setSdkReady(true)}
      />

      <div className="flex flex-col h-full">
        <Header title="구독 관리" />
        <div className="flex-1 p-6 space-y-8">

          {/* 현재 사용량 */}
          {usage && (
            <Card className="max-w-md">
              <CardHeader>
                <CardTitle className="text-base">이번 달 사용량</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">
                    플랜:{" "}
                    <span className="font-semibold">{planLabel[usage.plan] ?? usage.plan}</span>
                  </span>
                  {sub && (
                    <Badge variant={sub.is_active ? "default" : "destructive"}>
                      {sub.is_active ? "활성" : "비활성"}
                    </Badge>
                  )}
                </div>
                <div className="flex items-end justify-between">
                  <span className="text-2xl font-bold">{usage.used}회</span>
                  <span className="text-sm text-gray-400">
                    {usage.limit === -1 ? "무제한" : `/ ${usage.limit}회`}
                  </span>
                </div>
                {usage.limit !== -1 && <Progress value={percent} className="h-2" />}
                {usage.remaining !== null && (
                  <p className="text-xs text-gray-400">{usage.remaining}회 남음</p>
                )}
              </CardContent>
            </Card>
          )}

          {/* 플랜 비교 */}
          <div>
            <h2 className="text-sm font-semibold text-gray-500 mb-4">플랜 비교</h2>
            <div className="grid gap-4 md:grid-cols-3 max-w-4xl">
              {plans?.map((plan) => {
                const isCurrent = sub?.plan === plan.name;
                return (
                  <Card
                    key={plan.name}
                    className={`relative ${planColors[plan.name] ?? "border-gray-200"} ${
                      isCurrent ? "ring-2 ring-blue-500" : ""
                    }`}
                  >
                    {isCurrent && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                        <Badge className="text-xs">현재 플랜</Badge>
                      </div>
                    )}
                    <CardHeader className="pb-2">
                      <CardTitle className="text-lg">
                        {planLabel[plan.name] ?? plan.name}
                      </CardTitle>
                      <p className="text-2xl font-bold mt-1">{formatPrice(plan.price_krw)}</p>
                    </CardHeader>
                    <CardContent className="flex flex-col">
                      <p className="text-sm text-gray-500 mb-4">{plan.description}</p>
                      <ul className="space-y-2 flex-1">
                        {(planFeatures[plan.name] ?? []).map((feature) => (
                          <li key={feature} className="flex items-center gap-2 text-sm">
                            <Check className="h-4 w-4 text-green-500 shrink-0" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                      {getPlanButton(plan)}
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* 결제 안내 */}
            <p className="mt-4 text-xs text-gray-400 max-w-xl">
              * 유료 플랜 결제는 아임포트(PortOne)를 통해 처리됩니다.
              결제 후 즉시 플랜이 변경됩니다. 다운그레이드 시 환불은 고객센터로 문의하세요.
            </p>
          </div>

        </div>
      </div>
    </>
  );
}
