"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Save, Upload } from "lucide-react";

export default function StudioSettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  const [studioName, setStudioName] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [watermarkType, setWatermarkType] = useState<"text" | "image">("text");
  const [watermarkText, setWatermarkText] = useState("PROVA - NÃO COPIAR");
  const [watermarkPosition, setWatermarkPosition] = useState<"center" | "diagonal">("diagonal");
  const [watermarkOpacity, setWatermarkOpacity] = useState(0.35);
  const [watermarkImageUrl, setWatermarkImageUrl] = useState<string | null>(null);
  const [watermarkFile, setWatermarkFile] = useState<File | null>(null);

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => {
        if (res.status === 401) {
          router.push("/admin/login");
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (data) {
          setStudioName(data.studioName || "");
          setWhatsapp(data.whatsapp || "");
          setWatermarkType(data.watermarkType || "text");
          setWatermarkText(data.watermarkText || "PROVA - NÃO COPIAR");
          setWatermarkPosition(data.watermarkPosition || "diagonal");
          setWatermarkOpacity(data.watermarkOpacity ?? 0.35);
          setWatermarkImageUrl(data.watermarkImageUrl || null);
        }
        setLoading(false);
      });
  }, [router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage("");

    try {
      const formData = new FormData();
      formData.append("studioName", studioName);
      formData.append("whatsapp", whatsapp);
      formData.append("watermarkType", watermarkType);
      formData.append("watermarkText", watermarkText);
      formData.append("watermarkPosition", watermarkPosition);
      formData.append("watermarkOpacity", String(watermarkOpacity));
      if (watermarkFile) {
        formData.append("watermarkImage", watermarkFile);
      }

      const res = await fetch("/api/settings", {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        const updated = await res.json();
        setWatermarkImageUrl(updated.watermarkImageUrl || null);
        setWatermarkFile(null);
        setMessage("Configurações salvas com sucesso!");
      } else {
        setMessage("Erro ao salvar configurações.");
      }
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center text-neutral-500">
        Carregando configurações...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50">
      <header className="bg-white border-b border-neutral-200 px-6 py-4">
        <div className="max-w-3xl mx-auto flex items-center gap-4">
          <Link
            href="/admin"
            className="p-2 rounded-lg hover:bg-neutral-100 text-neutral-600 transition"
          >
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-lg font-semibold text-neutral-900">
              Configurações do Estúdio
            </h1>
            <p className="text-xs text-neutral-500">
              Marca d&apos;água automática e dados de contato padrão
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto p-6">
        <form
          onSubmit={handleSave}
          className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-6 shadow-sm"
        >
          {message && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
              {message}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Nome do Estúdio
              </label>
              <input
                type="text"
                value={studioName}
                onChange={(e) => setStudioName(e.target.value)}
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-neutral-900"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                WhatsApp Padrão (com DDD)
              </label>
              <input
                type="text"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
                placeholder="5511999999999"
                className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:border-neutral-900"
              />
            </div>
          </div>

          <hr className="border-neutral-200" />

          <div className="space-y-4">
            <h2 className="text-base font-semibold text-neutral-900">
              Marca d&apos;Água Automática
            </h2>

            <div className="flex gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="watermarkType"
                  checked={watermarkType === "text"}
                  onChange={() => setWatermarkType("text")}
                />
                Texto
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="radio"
                  name="watermarkType"
                  checked={watermarkType === "image"}
                  onChange={() => setWatermarkType("image")}
                />
                Imagem PNG (Logo)
              </label>
            </div>

            {watermarkType === "text" ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    Texto da Marca d&apos;Água
                  </label>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">
                    Posição
                  </label>
                  <select
                    value={watermarkPosition}
                    onChange={(e) =>
                      setWatermarkPosition(e.target.value as "center" | "diagonal")
                    }
                    className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
                  >
                    <option value="diagonal">Padrão Diagonal Repetido</option>
                    <option value="center">Centralizada</option>
                  </select>
                </div>
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  Arquivo PNG Transparente
                </label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 px-4 py-2 bg-neutral-100 hover:bg-neutral-200 rounded-lg text-sm font-medium cursor-pointer transition">
                    <Upload className="w-4 h-4" />
                    {watermarkFile ? watermarkFile.name : "Selecionar PNG"}
                    <input
                      type="file"
                      accept="image/png"
                      className="hidden"
                      onChange={(e) => setWatermarkFile(e.target.files?.[0] || null)}
                    />
                  </label>
                  {watermarkImageUrl && (
                    <span className="text-xs text-emerald-600">
                      Logo atual configurada
                    </span>
                  )}
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">
                Opacidade ({Math.round(watermarkOpacity * 100)}%)
              </label>
              <input
                type="range"
                min="0.1"
                max="0.9"
                step="0.05"
                value={watermarkOpacity}
                onChange={(e) => setWatermarkOpacity(parseFloat(e.target.value))}
                className="w-full max-w-xs"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-5 py-2.5 bg-neutral-900 text-white rounded-lg text-sm font-medium hover:bg-neutral-800 transition disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              {saving ? "Salvando..." : "Salvar Configurações"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
