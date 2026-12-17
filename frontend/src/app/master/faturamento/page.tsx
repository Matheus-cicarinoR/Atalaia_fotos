"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Receipt, CheckCircle2, Clock, AlertTriangle } from "lucide-react";

interface InvoiceItem {
  id: string;
  competence: string;
  baseAmount: number;
  activeUsers: number;
  includedUsers: number;
  extraUsers: number;
  extraUserPrice: number;
  totalAmount: number;
  status: "PENDING" | "PAID" | "OVERDUE";
  dueDate: string;
  tenant: {
    id: string;
    name: string;
    slug: string;
    planName: string;
  };
}

export default function MasterFaturamentoPage() {
  const router = useRouter();
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [kpis, setKpis] = useState({
    totalReceived: 0,
    totalPending: 0,
    totalOverdue: 0,
  });
  const [competence, setCompetence] = useState(
    new Date().toISOString().slice(0, 7)
  );
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [generating, setGenerating] = useState(false);

  async function loadInvoices() {
    const params = new URLSearchParams();
    if (competence) params.set("competence", competence);
    if (statusFilter !== "ALL") params.set("status", statusFilter);

    const res = await fetch(`/api/master/invoices?${params.toString()}`);
    if (res.status === 401) {
      router.push("/master/login");
      return;
    }
    const data = await res.json();
    setInvoices(data.invoices || []);
    setKpis(data.kpis || { totalReceived: 0, totalPending: 0, totalOverdue: 0 });
  }

  useEffect(() => {
    loadInvoices();
  }, [competence, statusFilter]);

  async function handleGenerate() {
    setGenerating(true);
    await fetch("/api/master/invoices", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ competence }),
    });
    setGenerating(false);
    loadInvoices();
  }

  async function toggleStatus(inv: InvoiceItem) {
    const nextStatus = inv.status === "PAID" ? "PENDING" : "PAID";
    await fetch(`/api/master/invoices/${inv.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    loadInvoices();
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-[#1C1714]">
            Faturamento & Mensalidades
          </h1>
          <p className="text-sm text-[#6B645C] mt-1">
            Cálculo automático por competência com usuários extras inclusos.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <input
            type="month"
            value={competence}
            onChange={(e) => setCompetence(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E8E4DC] bg-white text-sm text-[#1C1714]"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-[#E8E4DC] bg-white text-sm text-[#1C1714]"
          >
            <option value="ALL">Todos os status</option>
            <option value="PENDING">A Receber</option>
            <option value="PAID">Pago</option>
            <option value="OVERDUE">Em Atraso</option>
          </select>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium disabled:opacity-60"
          >
            <Receipt className="w-4 h-4" />
            {generating ? "Gerando..." : "Gerar Mensalidades"}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-sm text-[#6B645C]">
            <span>Total Recebido</span>
            <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
          </div>
          <div className="text-2xl font-semibold text-[#15803D] mt-2 tabular-nums">
            R$ {kpis.totalReceived.toFixed(2).replace(".", ",")}
          </div>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-sm text-[#6B645C]">
            <span>A Receber</span>
            <Clock className="w-4 h-4 text-[#B45309]" />
          </div>
          <div className="text-2xl font-semibold text-[#B45309] mt-2 tabular-nums">
            R$ {kpis.totalPending.toFixed(2).replace(".", ",")}
          </div>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-sm text-[#6B645C]">
            <span>Em Atraso</span>
            <AlertTriangle className="w-4 h-4 text-[#B91C1C]" />
          </div>
          <div className="text-2xl font-semibold text-[#B91C1C] mt-2 tabular-nums">
            R$ {kpis.totalOverdue.toFixed(2).replace(".", ",")}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E8E4DC] rounded-xl overflow-hidden">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FAF8F4] border-b border-[#E8E4DC] text-[#6B645C]">
            <tr>
              <th className="py-3 px-4 font-medium">Estúdio</th>
              <th className="py-3 px-4 font-medium">Competência</th>
              <th className="py-3 px-4 font-medium">Usuários</th>
              <th className="py-3 px-4 font-medium">Total</th>
              <th className="py-3 px-4 font-medium">Status</th>
              <th className="py-3 px-4 font-medium text-right">Ação</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E4DC]">
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-8 text-center text-[#6B645C]">
                  Nenhuma fatura encontrada para este filtro.
                </td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-[#F5F2EB] transition-colors">
                  <td className="py-3.5 px-4 font-medium text-[#1C1714]">
                    {inv.tenant.name}
                  </td>
                  <td className="py-3.5 px-4 tabular-nums text-[#6B645C]">
                    {inv.competence}
                  </td>
                  <td className="py-3.5 px-4 tabular-nums text-[#6B645C]">
                    {inv.activeUsers} ativos ({inv.extraUsers} extras)
                  </td>
                  <td className="py-3.5 px-4 tabular-nums font-medium text-[#1C1714]">
                    R$ {inv.totalAmount.toFixed(2).replace(".", ",")}
                  </td>
                  <td className="py-3.5 px-4">
                    {inv.status === "PAID" ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F0FDF4] text-[#15803D]">
                        Pago
                      </span>
                    ) : inv.status === "OVERDUE" ? (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF2F2] text-[#B91C1C]">
                        Em Atraso
                      </span>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FFFBEB] text-[#B45309]">
                        A Receber
                      </span>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      onClick={() => toggleStatus(inv)}
                      className="px-3 py-1.5 rounded-lg border border-[#E8E4DC] bg-white hover:bg-[#FAF8F4] text-xs font-medium text-[#1C1714]"
                    >
                      {inv.status === "PAID" ? "Marcar Pendente" : "Marcar Pago"}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
