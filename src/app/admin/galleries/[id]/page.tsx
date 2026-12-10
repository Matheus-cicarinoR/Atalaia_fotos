"use client";

import { useEffect, useState, useRef, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  UploadCloud,
  Copy,
  Check,
  Trash2,
  ExternalLink,
  MessageSquare,
  Sparkles,
} from "lucide-react";

interface Photo {
  id: string;
  originalFilename: string;
  storageKey: string;
  thumbnailKey: string;
  selected: boolean;
  clientComment: string | null;
}

interface GalleryDetail {
  id: string;
  slug: string;
  title: string;
  clientName: string;
  accessPin: string;
  packageLimit: number;
  extraPhotoPrice: number;
  studioWhatsapp: string;
  status: "AGUARDANDO" | "EM_SELECAO" | "FINALIZADA";
  expiresAt: string | null;
  photos: Photo[];
}

export default function AdminGalleryDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [gallery, setGallery] = useState<GalleryDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"all" | "selected">("all");
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadTotal, setUploadTotal] = useState(0);
  const [copiedLr, setCopiedLr] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  async function loadGallery() {
    const res = await fetch(`/api/galleries/${id}`);
    if (res.status === 401) {
      router.push("/admin/login");
      return;
    }
    if (res.ok) {
      setGallery(await res.json());
    }
    setLoading(false);
  }

  useEffect(() => {
    loadGallery();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function handleFilesUpload(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setUploading(true);
    setUploadProgress(0);
    setUploadTotal(files.length);

    const batchSize = 5;
    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize);
      const formData = new FormData();
      batch.forEach((f) => formData.append("files", f));

      await fetch(`/api/galleries/${id}/photos`, {
        method: "POST",
        body: formData,
      });

      setUploadProgress(Math.min(i + batch.length, files.length));
    }

    setUploading(false);
    await loadGallery();
  }

  async function handleDeletePhoto(photoId: string) {
    const res = await fetch(`/api/galleries/${id}/photos`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoId }),
    });
    if (res.ok && gallery) {
      setGallery({
        ...gallery,
        photos: gallery.photos.filter((p) => p.id !== photoId),
      });
    }
  }

  async function handleStatusChange(newStatus: GalleryDetail["status"]) {
    const res = await fetch(`/api/galleries/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    if (res.ok && gallery) {
      setGallery({ ...gallery, status: newStatus });
    }
  }

  function copyLightroomNames() {
    if (!gallery) return;
    const selected = gallery.photos.filter((p) => p.selected);
    const names = selected
      .map((p) => p.originalFilename.replace(/\.[^/.]+$/, ""))
      .join(", ");
    navigator.clipboard.writeText(names);
    setCopiedLr(true);
    setTimeout(() => setCopiedLr(false), 2500);
  }

  function copyClientLink() {
    if (!gallery) return;
    navigator.clipboard.writeText(`${window.location.origin}/galeria/${gallery.slug}`);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  }

  if (loading || !gallery) {
    return (
      <div className="min-h-screen flex items-center justify-center text-neutral-500">
        Carregando galeria...
      </div>
    );
  }

  const selectedPhotos = gallery.photos.filter((p) => p.selected);
  const extraCount = Math.max(0, selectedPhotos.length - gallery.packageLimit);
  const extraValue = extraCount * gallery.extraPhotoPrice;
  const displayedPhotos = tab === "selected" ? selectedPhotos : gallery.photos;

  return (
    <div className="min-h-screen bg-neutral-50 pb-16">
      <header className="bg-white border-b border-neutral-200 px-6 py-4 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/admin"
              className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-600 transition"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="text-lg font-semibold text-neutral-900">
                {gallery.title}
              </h1>
              <p className="text-xs text-neutral-500">
                Cliente: {gallery.clientName} • PIN: <span className="font-mono font-semibold">{gallery.accessPin}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={gallery.status}
              onChange={(e) =>
                handleStatusChange(e.target.value as GalleryDetail["status"])
              }
              className="px-3 py-1.5 text-xs font-medium border border-neutral-300 rounded-lg bg-white"
            >
              <option value="AGUARDANDO">Status: Aguardando</option>
              <option value="EM_SELECAO">Status: Em Seleção</option>
              <option value="FINALIZADA">Status: Finalizada</option>
            </select>

            <button
              onClick={copyClientLink}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-neutral-100 hover:bg-neutral-200 text-neutral-800 rounded-lg transition cursor-pointer"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedLink ? "Link Copiado!" : "Copiar Link"}
            </button>

            <Link
              href={`/galeria/${gallery.slug}`}
              target="_blank"
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Ver como Cliente
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        {/* Resumo Financeiro & Lightroom */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white border border-neutral-200 rounded-xl p-4">
            <span className="text-xs text-neutral-500">Total de Fotos</span>
            <p className="text-2xl font-bold text-neutral-900 mt-1">
              {gallery.photos.length}
            </p>
          </div>
          <div className="bg-white border border-neutral-200 rounded-xl p-4">
            <span className="text-xs text-neutral-500">Selecionadas / Pacote</span>
            <p className="text-2xl font-bold text-neutral-900 mt-1">
              {selectedPhotos.length} <span className="text-sm font-normal text-neutral-400">/ {gallery.packageLimit}</span>
            </p>
          </div>
          <div className="bg-white border border-neutral-200 rounded-xl p-4">
            <span className="text-xs text-neutral-500">Fotos Extras</span>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              {extraCount}{" "}
              <span className="text-sm font-medium">
                (+ R$ {extraValue.toFixed(2)})
              </span>
            </p>
          </div>
          <div className="bg-white border border-neutral-200 rounded-xl p-4 flex items-center justify-center">
            <button
              onClick={copyLightroomNames}
              disabled={selectedPhotos.length === 0}
              className="w-full h-full flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-neutral-200 disabled:text-neutral-400 text-white text-sm font-medium rounded-lg transition cursor-pointer"
            >
              {copiedLr ? (
                <>
                  <Check className="w-4 h-4" />
                  Copiado para Lightroom!
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Copiar nomes para Lightroom
                </>
              )}
            </button>
          </div>
        </div>

        {/* Área de Upload Drag & Drop */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            handleFilesUpload(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition ${
            dragOver
              ? "border-neutral-900 bg-neutral-100"
              : "border-neutral-300 bg-white hover:border-neutral-400"
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFilesUpload(e.target.files)}
          />
          <UploadCloud className="w-10 h-10 text-neutral-400 mx-auto mb-2" />
          <p className="text-sm font-medium text-neutral-800">
            Arraste suas fotos aqui ou clique para selecionar
          </p>
          <p className="text-xs text-neutral-500 mt-1">
            As fotos serão convertidas para WebP com marca d&apos;água automática, preservando os nomes originais.
          </p>

          {uploading && (
            <div className="mt-4 max-w-md mx-auto">
              <div className="flex justify-between text-xs text-neutral-600 mb-1">
                <span>Processando e enviando...</span>
                <span>
                  {uploadProgress} / {uploadTotal}
                </span>
              </div>
              <div className="w-full h-2 bg-neutral-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-neutral-900 transition-all duration-300"
                  style={{
                    width: `${uploadTotal > 0 ? (uploadProgress / uploadTotal) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Abas */}
        <div className="flex items-center gap-2 border-b border-neutral-200">
          <button
            onClick={() => setTab("all")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
              tab === "all"
                ? "border-neutral-900 text-neutral-900"
                : "border-transparent text-neutral-500 hover:text-neutral-800"
            }`}
          >
            Todas as Fotos ({gallery.photos.length})
          </button>
          <button
            onClick={() => setTab("selected")}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition cursor-pointer ${
              tab === "selected"
                ? "border-neutral-900 text-neutral-900"
                : "border-transparent text-neutral-500 hover:text-neutral-800"
            }`}
          >
            Selecionadas pelo Cliente ({selectedPhotos.length})
          </button>
        </div>

        {/* Grade de Fotos */}
        {displayedPhotos.length === 0 ? (
          <div className="text-center py-12 text-neutral-500 text-sm">
            Nenhuma foto nesta visualização.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {displayedPhotos.map((photo) => (
              <div
                key={photo.id}
                className={`group relative bg-white rounded-xl overflow-hidden border transition ${
                  photo.selected
                    ? "border-emerald-500 ring-2 ring-emerald-500/20"
                    : "border-neutral-200"
                }`}
              >
                <div className="aspect-square bg-neutral-100 relative overflow-hidden">
                  <img
                    src={`/api/files/${photo.thumbnailKey}`}
                    alt={photo.originalFilename}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                  {photo.selected && (
                    <span className="absolute top-2 left-2 bg-emerald-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                      Selecionada
                    </span>
                  )}
                  <button
                    onClick={() => handleDeletePhoto(photo.id)}
                    className="absolute top-2 right-2 p-1.5 bg-black/60 text-white rounded-lg opacity-0 group-hover:opacity-100 transition hover:bg-red-600 cursor-pointer"
                    title="Excluir foto"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-2.5">
                  <p
                    className="text-xs font-mono text-neutral-700 truncate"
                    title={photo.originalFilename}
                  >
                    {photo.originalFilename}
                  </p>
                  {photo.clientComment && (
                    <div className="mt-1.5 flex items-start gap-1 text-[11px] text-amber-700 bg-amber-50 p-1.5 rounded-md">
                      <MessageSquare className="w-3 h-3 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{photo.clientComment}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
