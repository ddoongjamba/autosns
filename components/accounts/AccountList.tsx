"use client";

import { useState } from "react";
import useSWR from "swr";
import { toast } from "sonner";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Trash2, Instagram } from "lucide-react";
import { listAccounts, deleteAccount } from "@/lib/api";
import { LinkAccountModal } from "./LinkAccountModal";
import { IGAccount } from "@/types";

export function AccountList() {
  const { data, isLoading, mutate } = useSWR<IGAccount[]>("accounts", listAccounts);

  const [pendingDelete, setPendingDelete] = useState<IGAccount | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleConfirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    try {
      await deleteAccount(pendingDelete.id);
      mutate((prev) => prev?.filter((a) => a.id !== pendingDelete.id));
      toast.success(`@${pendingDelete.username} 계정 연결이 해제되었습니다.`);
    } catch {
      toast.error("계정 연결 해제에 실패했습니다.");
    } finally {
      setDeleting(false);
      setPendingDelete(null);
    }
  }

  function handleLinked(account: IGAccount) {
    mutate((prev) => [...(prev ?? []), account]);
  }

  return (
    <>
      <div className="space-y-4">
        <div className="flex justify-end">
          <LinkAccountModal onLinked={handleLinked} />
        </div>

        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="h-16 animate-pulse rounded-lg bg-gray-100" />
            ))}
          </div>
        ) : !data || data.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-gray-400">
              <Instagram className="mx-auto mb-3 h-10 w-10 opacity-30" />
              <p>연결된 Instagram 계정이 없습니다.</p>
              <p className="text-sm mt-1">위 버튼을 눌러 계정을 연결하세요.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {data.map((account) => (
              <Card key={account.id}>
                <CardContent className="flex items-center justify-between py-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 to-pink-500">
                      <Instagram className="h-5 w-5 text-white" />
                    </div>
                    <div>
                      <p className="font-medium">@{account.username}</p>
                      <p className="text-xs text-gray-400">
                        {new Date(account.created_at).toLocaleDateString("ko-KR")} 연결
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="text-red-400 hover:text-red-600"
                    onClick={() => setPendingDelete(account)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={!!pendingDelete}
        title="계정 연결 해제"
        description={
          pendingDelete
            ? `@${pendingDelete.username} 계정을 연결 해제하시겠습니까? 이 계정으로 예약된 포스팅도 취소됩니다.`
            : ""
        }
        confirmLabel="연결 해제"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </>
  );
}
