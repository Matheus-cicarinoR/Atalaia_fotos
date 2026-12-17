"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, ExternalLink, Pencil, X } from "lucide-react";

interface TenantItem {
  id: string;
  name: string;
  slug: string;
  customDomain: string | null;
  status: "ACTIVE" | "TRIAL" | "SUSPENDED";
  planName: string;
  basePrice: number;
  includedUsers: number;
  pricePerExtraUser: number;
  maxUsers: number;
  maxGalleries: number;
  maxStorageMb: number;
  hidePoweredBy: boolean;
  usedStorageMb: number;
  _count: {
    users: number;
    galleries: number;
    photos: number;
  };
}

export default function MasterTenantsPage() {
  const router = useRouter();
  const [tenants, setTenants] = useState<TenantItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<TenantItem | null>(null);

  const [form, setForm] = useState({
    name: "",
    slug: "",
    customDomain: "",
    status: "ACTIVE" as "ACTIVE" | "TRIAL" | "SUSPENDED",
    planName: "Essencial",
    basePrice: 97,
    includedUsers: 2,
    pricePerExtraUser: 29,
    maxUsers: 5,
    maxGalleries: 50,
    maxStorageMb: 10240,
    hidePoweredBy: false,
    adminName: "",
    adminEmail: "",
    adminPassword: "",
  });

  async function loadTenants() {
    const res = await fetch("/api/master/tenants");
    if (res.status === 401) {
      router.push("/master/login");
      return;
    }
    const data = await res.json();
    setTenants(Array.isArray(data) ? data : data.tenants ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadTenants();
  }, []);

  function openCreate() {
    setEditing(null);
    setForm({
      name: "",
      slug: "",
      customDomain: "",
      status: "ACTIVE",
      planName: "Essencial",
      basePrice: 97,
      includedUsers: 2,
      pricePerExtraUser: 29,
      maxUsers: 5,
      maxGalleries: 50,
      maxStorageMb: 10240,
      hidePoweredBy: false,
      adminName: "",
      adminEmail: "",
      adminPassword: "",
    });
    setShowModal(true);
  }

  function openEdit(t: TenantItem) {
    setEditing(t);
    setForm({
      name: t.name,
      slug: t.slug,
      customDomain: t.customDomain || "",
      status: t.status,
      planName: t.planName,
      basePrice: t.basePrice,
      includedUsers: t.includedUsers,
      pricePerExtraUser: t.pricePerExtraUser,
      maxUsers: t.maxUsers,
      maxGalleries: t.maxGalleries,
      maxStorageMb: t.maxStorageMb,
      hidePoweredBy: t.hidePoweredBy,
      adminName: "",
      adminEmail: "",
      adminPassword: "",
    });
    setShowModal(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const url = editing
      ? `/api/master/tenants/${editing.id}`
      : "/api/master/tenants";
    const method = editing ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (res.ok) {
      setShowModal(false);
      loadTenants();
    }
  }

  async function handleImpersonate(tenantId: string) {
    const res = await fetch(`/api/master/tenants/${tenantId}/impersonate`, {
      method: "POST",
    });
    if (res.ok) {
      const data = await res.json();
      router.push(data.redirectTo);
    }
  }

  const statusBadge = (status: TenantItem["status"]) => {
    if (status === "ACTIVE") {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#F0FDF4] text-[#15803D]">
          Ativo
        </span>
      );
    }
    if (status === "TRIAL") {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FFFBEB] text-[#B45309]">
          Trial
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#FEF2F2] text-[#B91C1C]">
        Suspenso
      </span>
    );
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#1C1714]">Estúdios</h1>
          <p className="text-sm text-[#6B645C] mt-1">
            Gerencie contas, limites de armazenamento, whitelabel e acesse painéis.
          </p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium transition-colors"
        >
          <Plus className="w-4 h-4" />
          Novo Estúdio
        </button>
      </div>

      <div className="bg-white border border-[#E8E4DC] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#FAF8F4] border-b border-[#E8E4DC] text-[#6B645C]">
              <tr>
                <th className="py-3 px-4 font-medium">Estúdio</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Plano / Mensalidade</th>
                <th className="py-3 px-4 font-medium">Uso</th>
                <th className="py-3 px-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DC]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#6B645C]">
                    Carregando estúdios...
                  </td>
                </tr>
              ) : tenants.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-[#6B645C]">
                    Nenhum estúdio cadastrado.
                  </td>
                </tr>
              ) : (
                tenants.map((t) => (
                  <tr key={t.id} className="hover:bg-[#F5F2EB] transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#1C1714]">{t.name}</div>
                      <div className="text-xs text-[#6B645C]">
                        /{t.slug}
                        {t.customDomain ? ` · ${t.customDomain}` : ""}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">{statusBadge(t.status)}</td>
                    <td className="py-3.5 px-4 tabular-nums">
                      <div className="font-medium text-[#1C1714]">{t.planName}</div>
                      <div className="text-xs text-[#6B645C]">
                        R$ {Number(t.basePrice || 0).toFixed(2).replace(".", ",")} ({t.includedUsers} usuários)
                      </div>
                    </td>
                    <td className="py-3.5 px-4 tabular-nums text-xs text-[#6B645C]">
                      <div>{t._count.galleries} / {t.maxGalleries} galerias</div>
                      <div>{t.usedStorageMb} / {t.maxStorageMb} MB</div>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => openEdit(t)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E8E4DC] bg-white hover:bg-[#FAF8F4] text-[#1C1714] text-xs font-medium"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Editar
                      </button>
                      <button
                        onClick={() => handleImpersonate(t.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-medium"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Acessar Painel
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8E4DC] rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-semibold text-[#1C1714]">
                {editing ? `Editar ${editing.name}` : "Novo Estúdio"}
              </h2>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg hover:bg-[#F5F2EB] text-[#6B645C]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#6B645C] mb-1">
                    Nome do Estúdio
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E4DC] text-sm text-[#1C1714]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B645C] mb-1">
                    Slug (URL)
                  </label>
                  <input
                    required
                    value={form.slug}
                    onChange={(e) => setForm({ ...form, slug: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E4DC] text-sm text-[#1C1714]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B645C] mb-1">
                    Domínio Personalizado (opcional)
                  </label>
                  <input
                    value={form.customDomain}
                    onChange={(e) => setForm({ ...form, customDomain: e.target.value })}
                    placeholder="fotos.meuestudio.com.br"
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E4DC] text-sm text-[#1C1714]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B645C] mb-1">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        status: e.target.value as "ACTIVE" | "TRIAL" | "SUSPENDED",
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E4DC] text-sm text-[#1C1714] bg-white"
                  >
                    <option value="ACTIVE">Ativo</option>
                    <option value="TRIAL">Trial</option>
                    <option value="SUSPENDED">Suspenso</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-2 border-t border-[#E8E4DC]">
                <div>
                  <label className="block text-xs font-medium text-[#6B645C] mb-1">
                    Valor Base (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={form.basePrice}
                    onChange={(e) => setForm({ ...form, basePrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E4DC] bg-white text-[#1C1714] placeholder:text-[#8C847A] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B645C] mb-1">
                    Usuários Inclusos
                  </label>
                  <input
                    type="number"
                    value={form.includedUsers}
                    onChange={(e) =>
                      setForm({ ...form, includedUsers: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E4DC] bg-white text-[#1C1714] placeholder:text-[#8C847A] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B645C] mb-1">
                    Max Galerias
                  </label>
                  <input
                    type="number"
                    value={form.maxGalleries}
                    onChange={(e) =>
                      setForm({ ...form, maxGalleries: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E4DC] bg-white text-[#1C1714] placeholder:text-[#8C847A] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6B645C] mb-1">
                    Max Storage (MB)
                  </label>
                  <input
                    type="number"
                    value={form.maxStorageMb}
                    onChange={(e) =>
                      setForm({ ...form, maxStorageMb: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#E8E4DC] bg-white text-[#1C1714] placeholder:text-[#8C847A] text-sm tabular-nums"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-[#1C1714] pt-2">
                <input
                  type="checkbox"
                  checked={form.hidePoweredBy}
                  onChange={(e) => setForm({ ...form, hidePoweredBy: e.target.checked })}
                  className="rounded border-[#E8E4DC]"
                />
                Ocultar &ldquo;Powered by Atalaia&rdquo; (Whitelabel Completo)
              </label>

              {!editing && (
                <div className="pt-3 border-t border-[#E8E4DC] space-y-3">
                  <div className="text-xs font-semibold text-[#1C1714] uppercase tracking-wider">
                    Administrador Inicial do Estúdio
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <input
                      placeholder="Nome do Admin"
                      value={form.adminName}
                      onChange={(e) => setForm({ ...form, adminName: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E8E4DC] bg-white text-[#1C1714] placeholder:text-[#8C847A] text-sm"
                    />
                    <input
                      type="email"
                      placeholder="E-mail do Admin"
                      value={form.adminEmail}
                      onChange={(e) => setForm({ ...form, adminEmail: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E8E4DC] bg-white text-[#1C1714] placeholder:text-[#8C847A] text-sm"
                    />
                    <input
                      type="password"
                      placeholder="Senha inicial"
                      value={form.adminPassword}
                      onChange={(e) => setForm({ ...form, adminPassword: e.target.value })}
                      className="px-3 py-2 rounded-lg border border-[#E8E4DC] bg-white text-[#1C1714] placeholder:text-[#8C847A] text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 border-t border-[#E8E4DC]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#E8E4DC] text-sm font-medium text-[#1C1714]"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium"
                >
                  Salvar Estúdio
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
