"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, Images, HardDrive, DollarSign } from "lucide-react";

interface MasterStats {
  totalTenants: number;
  activeTenants: number;
  trialTenants: number;
  suspendedTenants: number;
  totalGalleries: number;
  totalStorageMb: number;
  estimatedMrr: number;
}

export default function MasterDashboardPage() {
  const router = useRouter();
  const [stats, setStats] = useState<MasterStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/master/stats")
      .then((res) => {
        if (res.status === 401) {
          router.push("/master/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) setStats(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-8 w-48 bg-[#EFECE6] rounded animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-white border border-[#E8E4DC] rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const storageDisplay =
    (stats?.totalStorageMb || 0) >= 1024
      ? `${((stats?.totalStorageMb || 0) / 1024).toFixed(2)} GB`
      : `${(stats?.totalStorageMb || 0).toFixed(1)} MB`;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#1C1714]">
          Visão Geral da Plataforma
        </h1>
        <p className="text-sm text-[#6B645C] mt-1">
          Métricas em tempo real de estúdios, galerias, armazenamento e receita.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-[#6B645C] text-sm">
            <span>Total de Estúdios</span>
            <Building2 className="w-4 h-4 text-[#4F46E5]" />
          </div>
          <div className="text-2xl font-semibold text-[#1C1714] mt-2 tabular-nums">
            {stats?.totalTenants ?? 0}
          </div>
          <div className="flex items-center gap-2 mt-2 text-xs">
            <span className="px-2 py-0.5 rounded bg-[#F0FDF4] text-[#15803D] font-medium tabular-nums">
              {stats?.activeTenants ?? 0} Ativos
            </span>
            <span className="px-2 py-0.5 rounded bg-[#FFFBEB] text-[#B45309] font-medium tabular-nums">
              {stats?.trialTenants ?? 0} Trial
            </span>
            <span className="px-2 py-0.5 rounded bg-[#FEF2F2] text-[#B91C1C] font-medium tabular-nums">
              {stats?.suspendedTenants ?? 0} Suspensos
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-[#6B645C] text-sm">
            <span>Total de Galerias</span>
            <Images className="w-4 h-4 text-[#4F46E5]" />
          </div>
          <div className="text-2xl font-semibold text-[#1C1714] mt-2 tabular-nums">
            {stats?.totalGalleries ?? 0}
          </div>
          <p className="text-xs text-[#6B645C] mt-2">
            Ensaios publicados na plataforma
          </p>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-[#6B645C] text-sm">
            <span>Armazenamento</span>
            <HardDrive className="w-4 h-4 text-[#4F46E5]" />
          </div>
          <div className="text-2xl font-semibold text-[#1C1714] mt-2 tabular-nums">
            {storageDisplay}
          </div>
          <p className="text-xs text-[#6B645C] mt-2">
            Total consumido por todos os tenants
          </p>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-[#6B645C] text-sm">
            <span>MRR Estimado</span>
            <DollarSign className="w-4 h-4 text-[#15803D]" />
          </div>
          <div className="text-2xl font-semibold text-[#1C1714] mt-2 tabular-nums">
            R$ {(stats?.estimatedMrr ?? 0).toFixed(2).replace(".", ",")}
          </div>
          <p className="text-xs text-[#6B645C] mt-2">
            Baseado nos estúdios ativos
          </p>
        </div>
      </div>
    </div>
  );
}
