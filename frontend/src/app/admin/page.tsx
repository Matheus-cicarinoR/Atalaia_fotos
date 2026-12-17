"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Camera,
  Plus,
  Settings,
  LogOut,
  Copy,
  Check,
  ExternalLink,
  Trash2,
  Images,
} from "lucide-react";

interface GalleryItem {
  id: string;
  slug: string;
  title: string;
  clientName: string;
  accessPin: string;
  packageLimit: number;
  extraPhotoPrice: number;
  status: "AGUARDANDO" | "EM_SELECAO" | "FINALIZADA";
  totalPhotos: number;
  selectedCount: number;
  extraCount: number;
  extraValue: number;
  expiresAt: string | null;
  createdAt: string;
}

const STATUS_BADGE: Record<
  GalleryItem["status"],
  { label: string; className: string }
> = {
  AGUARDANDO: {
    label: "Aguardando",
    className: "bg-amber-100 text-amber-800 border-amber-200",
  },
  EM_SELECAO: {
    label: "Em Seleção",
    className: "bg-blue-100 text-blue-800 border-blue-200",
  },
  FINALIZADA: {
    label: "Finalizada",
    className: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
};

export default function AdminDashboardPage() {
  const router = useRouter();
  const [galleries, setGalleries] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  // Form nova galeria
  const [title, setTitle] = useState("");
  const [clientName, setClientName] = useState("");
  const [accessPin, setAccessPin] = useState("");
  const [packageLimit, setPackageLimit] = useState(20);
  const [extraPhotoPrice, setExtraPhotoPrice] = useState(15);
  const [studioWhatsapp, setStudioWhatsapp] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [creating, setCreating] = useState(false);

  async function loadGalleries() {
    const res = await fetch("/api/galleries");
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    if (res.ok) {
      const data = await res.json();
      setGalleries(Array.isArray(data) ? data : data.galleries ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadGalleries();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch("/api/galleries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          clientName,
          accessPin,
          packageLimit,
          extraPhotoPrice,
          studioWhatsapp,
          expiresAt: expiresAt || null,
        }),
      });
      if (res.ok) {
        const created = await res.json();
        setShowCreateModal(false);
        setTitle("");
        setClientName("");
        setAccessPin("");
        router.push(`/admin/galleries/${created.id}`);
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Tem certeza que deseja excluir esta galeria e todas as fotos?")) {
      return;
    }
    const res = await fetch(`/api/galleries/${id}`, { method: "DELETE" });
    if (res.ok) {
      setGalleries((prev) => prev.filter((g) => g.id !== id));
    }
  }

  function copyClientLink(slug: string) {
    const url = `${window.location.origin}/galeria/${slug}`;
    navigator.clipboard.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(null), 2000);
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="bg-white border-b border-neutral-200 px-6 py-4 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-neutral-900 text-white flex items-center justify-center">
              <Camera className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-semibold text-neutral-900">
                Painel do Fotógrafo
              </h1>
              <p className="text-xs text-neutral-500">
                Gestão de galerias e seleções
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/admin/settings"
              className="flex items-center gap-2 px-3 py-2 text-sm text-neutral-700 hover:bg-neutral-100 rounded-lg transition"
            >
              <Settings className="w-4 h-4" />
              <span className="hidden sm:inline">Configurações</span>
            </Link>
            <button
              onClick={() => setShowCreateModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-neutral-900 text-white text-sm font-medium rounded-lg hover:bg-neutral-800 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Nova Galeria
            </button>
            <button
              onClick={handleLogout}
              title="Sair"
              className="p-2 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6">
        {loading ? (
          <div className="text-center py-20 text-neutral-500">
            Carregando galerias...
          </div>
        ) : galleries.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-2xl p-12 text-center">
            <Images className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
            <h2 className="text-lg font-medium text-neutral-900">
              Nenhuma galeria criada ainda
            </h2>
            <p className="text-sm text-neutral-500 mt-1 mb-6">
              Crie sua primeira galeria para enviar as fotos ao cliente.
            </p>
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-neutral-900 text-white text-sm font-medium rounded-lg hover:bg-neutral-800 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Criar Primeira Galeria
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {galleries.map((g) => {
              const badge = STATUS_BADGE[g.status];
              return (
                <div
                  key={g.id}
                  className="bg-white border border-neutral-200 rounded-2xl p-5 flex flex-col justify-between shadow-sm hover:shadow-md transition"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <span
                        className={`text-xs font-medium px-2.5 py-1 rounded-full border ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                      <span className="text-xs text-neutral-400 font-mono">
                        PIN: {g.accessPin}
                      </span>
                    </div>

                    <Link
                      href={`/admin/galleries/${g.id}`}
                      className="block group"
                    >
                      <h3 className="text-base font-semibold text-neutral-900 group-hover:underline">
                        {g.title}
                      </h3>
                      <p className="text-sm text-neutral-500">{g.clientName}</p>
                    </Link>

                    <div className="mt-4 pt-4 border-t border-neutral-100 grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <span className="text-xs text-neutral-400 block">
                          Selecionadas
                        </span>
                        <span className="font-semibold text-neutral-900">
                          {g.selectedCount} / {g.packageLimit}
                        </span>
                        <span className="text-xs text-neutral-400 ml-1">
                          ({g.totalPhotos} fotos)
                        </span>
                      </div>
                      <div>
                        <span className="text-xs text-neutral-400 block">
                          Fotos Extras
                        </span>
                        <span
                          className={`font-semibold ${
                            g.extraCount > 0 ? "text-emerald-600" : "text-neutral-700"
                          }`}
                        >
                          {g.extraCount} (+ R$ {g.extraValue.toFixed(2)})
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-neutral-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => copyClientLink(g.slug)}
                        className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-neutral-700 bg-neutral-100 hover:bg-neutral-200 rounded-lg transition cursor-pointer"
                      >
                        {copiedSlug === g.slug ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Link Cliente
                          </>
                        )}
                      </button>
                      <Link
                        href={`/galeria/${g.slug}`}
                        target="_blank"
                        className="p-1.5 text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition"
                        title="Abrir galeria do cliente"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                    </div>

                    <div className="flex items-center gap-1">
                      <Link
                        href={`/admin/galleries/${g.id}`}
                        className="px-3 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition"
                      >
                        Gerenciar
                      </Link>
                      <button
                        onClick={() => handleDelete(g.id)}
                        className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                        title="Excluir galeria"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {showCreateModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-neutral-900 mb-4">
              Nova Galeria de Seleção
            </h2>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Título do Ensaio *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Ensaio Gestante Ana"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Nome do Cliente *
                  </label>
                  <input
                    type="text"
                    required
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    placeholder="Ana Silva"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Senha / PIN *
                  </label>
                  <input
                    type="text"
                    required
                    value={accessPin}
                    onChange={(e) => setAccessPin(e.target.value)}
                    placeholder="1234"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Fotos no Pacote
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={packageLimit}
                    onChange={(e) => setPackageLimit(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Valor Foto Extra (R$)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={extraPhotoPrice}
                    onChange={(e) => setExtraPhotoPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    WhatsApp do Estúdio (opcional)
                  </label>
                  <input
                    type="text"
                    value={studioWhatsapp}
                    onChange={(e) => setStudioWhatsapp(e.target.value)}
                    placeholder="5511999999999"
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-neutral-700 mb-1">
                    Data de Expiração (opcional)
                  </label>
                  <input
                    type="date"
                    value={expiresAt}
                    onChange={(e) => setExpiresAt(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-sm text-neutral-600 hover:bg-neutral-100 rounded-lg cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 bg-neutral-900 text-white text-sm font-medium rounded-lg hover:bg-neutral-800 disabled:opacity-50 cursor-pointer"
                >
                  {creating ? "Criando..." : "Criar Galeria"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
