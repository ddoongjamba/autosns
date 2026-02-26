import type { Metadata } from "next";
import { Header } from "@/components/layout/Header";
import { AccountList } from "@/components/accounts/AccountList";

export const metadata: Metadata = { title: "계정 관리" };

export default function AccountsPage() {
  return (
    <div className="flex flex-col h-full">
      <Header title="Instagram 계정 관리" />
      <div className="flex-1 p-6">
        <AccountList />
      </div>
    </div>
  );
}
