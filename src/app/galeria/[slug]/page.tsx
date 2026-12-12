"use client";

import { useEffect, useState, use, useRef, useCallback } from "react";
import {
  Check,
  Heart,
  Lock,
  ChevronLeft,
  ChevronRight,
  X,
  MessageSquare,
  Send,
  CheckCircle2,
  Download,
} from "lucide-react";

interface ClientPhoto {
  id: string;
  originalFilename: string;
  storageKey: string;
  thumbnailKey: string;
  width: number;
  height: number;
  selected: boolean;
  clientComment: string | null;
}

interface EditedClientPhoto {
  id: string;
  originalFilename: string;
  storageKey: string;
  thumbnailKey: string;
}

interface ClientGallery {
  id: string;
  slug: string;
  title: string;
  clientName: string;
  packageLimit: number;
  extraPhotoPrice: number;
  status: "AGUARDANDO" | "EM_SELECAO" | "FINALIZADA" | "ENTREGUE";
  coverPhotoUrl: string | null;
  expiresAt: string | null;
}

export default function ClientGalleryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const [loading, setLoading] = useState(true);
  const [authenticated, setAuthenticated] = useState(false);
  const [studioName, setStudioName] = useState("Estúdio Fotográfico");
  const [studioWhatsapp, setStudioWhatsapp] = useState("");
  const [gallery, setGallery] = useState<ClientGallery | null>(null);
  const [photos, setPhotos] = useState<ClientPhoto[]>([]);
  const [editedPhotos, setEditedPhotos] = useState<EditedClientPhoto[]>([]);

  // Login PIN
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [submittingPin, setSubmittingPin] = useState(false);

  // Lightbox
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [commentDraft, setCommentDraft] = useState("");
  const touchStartX = useRef<number | null>(null);

  // Finalização
  const [showFinalizeModal, setShowFinalizeModal] = useState(false);
  const [finalizing, setFinalizing] = useState(false);

  const loadGallery = useCallback(async () => {
    const res = await fetch(`/api/client/${slug}/gallery`);
    if (res.ok) {
      const data = await res.json();
      setAuthenticated(data.authenticated);
      setGallery(data.gallery);
      if (data.authenticated) {
        setStudioName(data.studioName || "Estúdio Fotográfico");
        setStudioWhatsapp(data.studioWhatsapp || "");
        setPhotos(data.photos || []);
        setEditedPhotos(data.editedPhotos || []);
      }
    }
    setLoading(false);
  }, [slug]);

  useEffect(() => {
    loadGallery();
  }, [loadGallery]);

  async function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    setPinError("");
    setSubmittingPin(true);
    try {
      const res = await fetch(`/api/client/${slug}/auth`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPinError(data.error || "PIN incorreto.");
        return;
      }
      await loadGallery();
    } finally {
      setSubmittingPin(false);
    }
  }

  async function toggleSelect(photo: ClientPhoto) {
    if (!gallery || gallery.status === "FINALIZADA") return;
    const nextSelected = !photo.selected;

    // Atualização otimista
    setPhotos((prev) =>
      prev.map((p) => (p.id === photo.id ? { ...p, selected: nextSelected } : p))
    );

    const res = await fetch(`/api/client/${slug}/select`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoId: photo.id, selected: nextSelected }),
    });

    if (!res.ok) {
      // Reverte em caso de erro
      setPhotos((prev) =>
        prev.map((p) => (p.id === photo.id ? { ...p, selected: !nextSelected } : p))
      );
    }
  }

  async function saveComment(photoId: string, comment: string) {
    if (!gallery || gallery.status === "FINALIZADA") return;
    setPhotos((prev) =>
      prev.map((p) => (p.id === photoId ? { ...p, clientComment: comment } : p))
    );
    await fetch(`/api/client/${slug}/select`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ photoId, clientComment: comment }),
    });
  }

  async function handleFinalize() {
    setFinalizing(true);
    try {
      const res = await fetch(`/api/client/${slug}/finalize`, {
        method: "POST",
      });
      if (res.ok && gallery) {
        setGallery({ ...gallery, status: "FINALIZADA" });
        setShowFinalizeModal(false);
      }
    } finally {
      setFinalizing(false);
    }
  }

  // Navegação por teclado no Lightbox
  useEffect(() => {
    if (lightboxIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev !== null && prev < photos.length - 1 ? prev + 1 : prev
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, photos.length]);

  useEffect(() => {
    if (lightboxIndex !== null && photos[lightboxIndex]) {
      setCommentDraft(photos[lightboxIndex].clientComment || "");
    }
  }, [lightboxIndex, photos]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-neutral-400">
        Carregando galeria...
      </div>
    );
  }

  if (!gallery) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-neutral-950 text-white p-4">
        <div className="text-center">
          <h1 className="text-xl font-semibold">Galeria não encontrada</h1>
          <p className="text-sm text-neutral-400 mt-1">
            Verifique o link enviado pelo estúdio.
          </p>
        </div>
      </div>
    );
  }

  // Tela de Acesso (PIN)
  if (!authenticated) {
    return (
      <div className="min-h-screen relative flex items-center justify-center bg-neutral-950 p-4 overflow-hidden">
        {gallery.coverPhotoUrl && (
          <img
            src={gallery.coverPhotoUrl}
            alt={gallery.title}
            className="absolute inset-0 w-full h-full object-cover opacity-30 blur-xs scale-105"
            draggable={false}
          />
        )}
        <div className="relative z-10 w-full max-w-sm bg-neutral-900/90 backdrop-blur-md border border-white/10 rounded-2xl p-8 text-center shadow-2xl">
          <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center mx-auto mb-4 text-white">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-semibold text-white">{gallery.title}</h1>
          <p className="text-sm text-neutral-300 mt-1 mb-6">
            Olá, {gallery.clientName}. Digite a senha para acessar suas fotos.
          </p>

          <form onSubmit={handlePinSubmit} className="space-y-4">
            {pinError && (
              <div className="p-2.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-200 text-xs">
                {pinError}
              </div>
            )}
            <input
              type="password"
              required
              value={pin}
              onChange={(e) => setPin(e.target.value)}
              placeholder="Digite a senha / PIN"
              className="w-full px-4 py-3 bg-neutral-800 border border-neutral-700 rounded-xl text-white text-center tracking-widest focus:outline-none focus:border-white"
            />
            <button
              type="submit"
              disabled={submittingPin}
              className="w-full py-3 bg-white text-neutral-950 font-semibold rounded-xl text-sm hover:bg-neutral-200 transition disabled:opacity-50 cursor-pointer"
            >
              {submittingPin ? "Verificando..." : "Acessar Galeria"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const selectedPhotos = photos.filter((p) => p.selected);
  const selectedCount = selectedPhotos.length;
  const extraCount = Math.max(0, selectedCount - gallery.packageLimit);
  const extraValue = extraCount * gallery.extraPhotoPrice;
  const isFinalized = gallery.status === "FINALIZADA";

  const whatsappText = encodeURIComponent(
    `Olá! Finalizei minha seleção de fotos do ensaio *${gallery.title}* (${gallery.clientName}).\n\n` +
      `📸 Selecionadas: ${selectedCount} fotos (Pacote: ${gallery.packageLimit})\n` +
      (extraCount > 0
        ? `➕ Extras: ${extraCount} fotos (+ R$ ${extraValue.toFixed(2)})\n`
        : "") +
      `\nAguardo os próximos passos!`
  );
  const cleanWhatsapp = studioWhatsapp.replace(/\D/g, "");
  const whatsappUrl = cleanWhatsapp
    ? `https://wa.me/${cleanWhatsapp}?text=${whatsappText}`
    : `https://wa.me/?text=${whatsappText}`;

  const activePhoto = lightboxIndex !== null ? photos[lightboxIndex] : null;

  return (
    <div
      className="min-h-screen bg-neutral-950 text-white select-none"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Sticky Header */}
      <header className="sticky top-0 z-30 bg-neutral-950/90 backdrop-blur-md border-b border-white/10 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-neutral-400">
              {studioName}
            </p>
            <h1 className="text-sm sm:text-base font-semibold text-white">
              {gallery.title}
            </h1>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <div className="flex items-center gap-2 bg-neutral-900 border border-white/10 px-3 py-1.5 rounded-full text-xs sm:text-sm">
              <span>
                Selecionadas:{" "}
                <strong className="text-white">
                  {selectedCount} / {gallery.packageLimit}
                </strong>{" "}
                <span className="hidden sm:inline text-neutral-400">do pacote</span>
              </span>
              {extraCount > 0 && (
                <span className="ml-1 px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold text-xs">
                  Extras: {extraCount} (+ R$ {extraValue.toFixed(2)})
                </span>
              )}
            </div>

            {isFinalized ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold rounded-full transition"
              >
                <Send className="w-3.5 h-3.5" />
                Enviar no WhatsApp
              </a>
            ) : (
              <button
                onClick={() => setShowFinalizeModal(true)}
                disabled={selectedCount === 0}
                className="flex items-center gap-1.5 px-4 py-2 bg-white text-neutral-950 hover:bg-neutral-200 disabled:opacity-40 text-xs sm:text-sm font-semibold rounded-full transition cursor-pointer"
              >
                <CheckCircle2 className="w-4 h-4" />
                Finalizar Seleção
              </button>
            )}
          </div>
        </div>
      </header>

      {isFinalized && (
        <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-4 py-2.5 text-center text-xs sm:text-sm text-emerald-300">
          Seleção finalizada! Caso precise alterar algo, entre em contato com o estúdio.
        </div>
      )}

      {/* Grade Responsiva */}
      <main className="max-w-7xl mx-auto p-3 sm:p-6 space-y-8">
        {editedPhotos.length > 0 && (
          <section className="bg-emerald-950/30 border border-emerald-500/30 rounded-2xl p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-emerald-300">
                  Fotos Editadas Prontas ({editedPhotos.length})
                </h2>
                <p className="text-xs text-neutral-400">
                  Clique em baixar em cada foto para salvar em qualidade original.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {editedPhotos.map((photo) => (
                <div
                  key={photo.id}
                  className="bg-neutral-900 border border-neutral-800 rounded-xl overflow-hidden flex flex-col"
                >
                  <div className="aspect-square bg-neutral-950">
                    <img
                      src={`/api/files/${photo.thumbnailKey}`}
                      alt={photo.originalFilename}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                  </div>
                  <div className="p-2 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono text-neutral-400 truncate">
                      {photo.originalFilename}
                    </span>
                    <a
                      href={`/api/files/${photo.storageKey}`}
                      download={photo.originalFilename}
                      className="flex items-center gap-1 px-2.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-medium rounded-lg shrink-0 transition"
                    >
                      <Download className="w-3 h-3" />
                      Baixar
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5 sm:gap-4">
          {photos.map((photo, index) => (
            <div
              key={photo.id}
              className={`group relative rounded-xl overflow-hidden bg-neutral-900 border transition ${
                photo.selected
                  ? "border-emerald-500 ring-2 ring-emerald-500/40"
                  : "border-white/5 hover:border-white/20"
              }`}
            >
              <div
                onClick={() => setLightboxIndex(index)}
                className="aspect-square cursor-pointer overflow-hidden"
              >
                <img
                  src={`/api/files/${photo.thumbnailKey}`}
                  alt={photo.originalFilename}
                  loading="lazy"
                  draggable={false}
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
              </div>

              {/* Botão de Selecionar */}
              <button
                onClick={() => toggleSelect(photo)}
                disabled={isFinalized}
                className={`absolute top-2 right-2 w-9 h-9 rounded-full flex items-center justify-center transition shadow-lg cursor-pointer ${
                  photo.selected
                    ? "bg-emerald-500 text-white"
                    : "bg-black/60 text-white/80 hover:bg-black/80"
                } ${isFinalized ? "opacity-75 cursor-default" : ""}`}
                title={photo.selected ? "Desmarcar foto" : "Selecionar foto"}
              >
                {photo.selected ? (
                  <Check className="w-4 h-4 stroke-[3]" />
                ) : (
                  <Heart className="w-4 h-4" />
                )}
              </button>

              {photo.clientComment && (
                <div className="absolute bottom-2 left-2 bg-black/70 text-amber-300 p-1.5 rounded-full">
                  <MessageSquare className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          ))}
        </div>
      </main>

      {/* Lightbox Tela Cheia */}
      {activePhoto && lightboxIndex !== null && (
        <div
          className="fixed inset-0 z-50 bg-black/95 flex flex-col justify-between"
          onTouchStart={(e) => {
            touchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (touchStartX.current === null) return;
            const diff = touchStartX.current - e.changedTouches[0].clientX;
            if (diff > 50 && lightboxIndex < photos.length - 1) {
              setLightboxIndex(lightboxIndex + 1);
            } else if (diff < -50 && lightboxIndex > 0) {
              setLightboxIndex(lightboxIndex - 1);
            }
            touchStartX.current = null;
          }}
        >
          {/* Topo Lightbox */}
          <div className="flex items-center justify-between px-4 py-3 bg-black/50">
            <span className="text-xs sm:text-sm text-neutral-300 font-mono">
              {lightboxIndex + 1} / {photos.length} • {activePhoto.originalFilename}
            </span>
            <button
              onClick={() => setLightboxIndex(null)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Imagem Central */}
          <div className="relative flex-1 flex items-center justify-center p-2 sm:p-6 overflow-hidden">
            {lightboxIndex > 0 && (
              <button
                onClick={() => setLightboxIndex(lightboxIndex - 1)}
                className="hidden sm:flex absolute left-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer z-10"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}

            <img
              src={`/api/files/${activePhoto.storageKey}`}
              alt={activePhoto.originalFilename}
              draggable={false}
              className="max-h-[72vh] max-w-full object-contain rounded-lg"
            />

            {lightboxIndex < photos.length - 1 && (
              <button
                onClick={() => setLightboxIndex(lightboxIndex + 1)}
                className="hidden sm:flex absolute right-4 p-3 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer z-10"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>

          {/* Barra Inferior: Selecionar + Comentário */}
          <div className="bg-neutral-900/95 border-t border-white/10 px-4 py-3">
            <div className="max-w-3xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                onClick={() => toggleSelect(activePhoto)}
                disabled={isFinalized}
                className={`flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition cursor-pointer ${
                  activePhoto.selected
                    ? "bg-emerald-600 text-white"
                    : "bg-white text-neutral-950 hover:bg-neutral-200"
                } ${isFinalized ? "opacity-60 cursor-default" : ""}`}
              >
                {activePhoto.selected ? (
                  <>
                    <Check className="w-4 h-4" />
                    Foto Selecionada
                  </>
                ) : (
                  <>
                    <Heart className="w-4 h-4" />
                    Selecionar Foto
                  </>
                )}
              </button>

              <div className="flex-1 flex items-center gap-2">
                <input
                  type="text"
                  disabled={isFinalized}
                  value={commentDraft}
                  onChange={(e) => setCommentDraft(e.target.value)}
                  onBlur={() => saveComment(activePhoto.id, commentDraft)}
                  placeholder="Comentário opcional (ex: fazer em P&B, tratar detalhe)..."
                  className="w-full px-3.5 py-2.5 bg-neutral-800 border border-neutral-700 rounded-xl text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-white disabled:opacity-60"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal de Confirmação de Finalização */}
      {showFinalizeModal && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-white/10 rounded-2xl max-w-md w-full p-6 text-white shadow-2xl">
            <h2 className="text-lg font-semibold">Finalizar Seleção?</h2>
            <p className="text-sm text-neutral-400 mt-1">
              Após confirmar, a galeria será bloqueada para novas alterações.
            </p>

            <div className="my-5 p-4 rounded-xl bg-neutral-800/80 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-neutral-400">Fotos selecionadas:</span>
                <span className="font-semibold">{selectedCount}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-neutral-400">Inclusas no pacote:</span>
                <span>{gallery.packageLimit}</span>
              </div>
              {extraCount > 0 && (
                <div className="flex justify-between text-amber-300 pt-2 border-t border-white/10 font-semibold">
                  <span>Fotos extras ({extraCount}):</span>
                  <span>+ R$ {extraValue.toFixed(2)}</span>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowFinalizeModal(false)}
                className="px-4 py-2 text-sm text-neutral-300 hover:bg-white/10 rounded-lg cursor-pointer"
              >
                Voltar
              </button>
              <button
                onClick={handleFinalize}
                disabled={finalizing}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold rounded-lg transition disabled:opacity-50 cursor-pointer"
              >
                {finalizing ? "Finalizando..." : "Confirmar Finalização"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
