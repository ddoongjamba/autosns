"use client";

import { SWRConfig } from "swr";
import { toast } from "sonner";

export function SWRProvider({ children }: { children: React.ReactNode }) {
  return (
    <SWRConfig
      value={{
        // 탭 전환 시 자동 재검증 비활성화 (불필요한 API 호출 방지)
        revalidateOnFocus: false,
        // 에러 시 자동 재시도 비활성화 (각 컴포넌트에서 개별 처리)
        shouldRetryOnError: false,
        // 동일 키 중복 요청 억제 시간: 10초
        dedupingInterval: 10_000,
        // 전역 에러 핸들러
        onError: (error) => {
          const status = error?.response?.status;
          // 401은 axios 인터셉터가 처리 (refresh → redirect)
          if (status === 401) return;
          // 404는 각 페이지에서 "찾을 수 없음" 처리
          if (status === 404) return;
          // 422는 유효성 검사 오류 — 컴포넌트 단에서 처리
          if (status === 422) return;
          // 500+ 서버 오류만 전역 토스트
          if (!status || status >= 500) {
            toast.error("서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
          }
        },
      }}
    >
      {children}
    </SWRConfig>
  );
}
