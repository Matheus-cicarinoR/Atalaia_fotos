"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HiOutlineShieldCheck } from "react-icons/hi";
import { Input, Button, Alert } from "@/components/ui";

export default function MasterLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/master/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const data = await res.json();
        setError(data.error || "Credenciais inválidas.");
        setLoading(false);
        return;
      }

      router.push("/master");
      router.refresh();
    } catch {
      setError("Erro de conexão.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-primary text-white flex items-center justify-center">
            <HiOutlineShieldCheck className="text-xl" />
          </div>
          <div>
            <h1 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
              Atalaia Master
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Administração Global da Plataforma
            </p>
          </div>
        </div>

        {error && (
          <Alert showIcon type="danger" className="mb-4">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              E-mail Super Admin
            </label>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="master@atalaia.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5">
              Senha
            </label>
            <Input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <Button
            type="submit"
            variant="solid"
            loading={loading}
            block
          >
            {loading ? "Entrando..." : "Acessar Painel Master"}
          </Button>
        </form>
      </div>
    </div>
  );
}
