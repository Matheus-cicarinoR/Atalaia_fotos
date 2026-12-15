"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, ShieldAlert } from "lucide-react";

export function ImpersonationBanner({ tenantName }: { tenantName: string }) {
  const router = useRouter();

  async function handleReturnToMaster() {
    const res = await fetch("/api/master/impersonate/exit", { method: "POST" });
    if (res.ok) {
      const data = await res.json();
      router.push(data.redirectTo || "/master/tenants");
      router.refresh();
    }
  }

  return (
    <div className="sticky top-0 z-50 w-full bg-[#1C1714] text-white px-4 py-2.5 flex items-center justify-between text-sm border-b border-[#3A322D]">
      <div className="flex items-center gap-2">
        <ShieldAlert className="w-4 h-4 text-[#FBBF24]" />
        <span>
          Modo Impersonation Master — Acessando como <strong>{tenantName}</strong>
        </span>
      </div>
      <button
        onClick={handleReturnToMaster}
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium transition-colors"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Voltar ao Master
      </button>
    </div>
  );
}
