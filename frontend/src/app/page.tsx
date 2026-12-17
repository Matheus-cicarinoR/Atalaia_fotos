import Link from "next/link";
import { Camera, Check, Shield, Sparkles, ArrowRight } from "lucide-react";

const plans = [
  {
    name: "Essencial",
    price: "97",
    description: "Para fotógrafos independentes que buscam entrega profissional.",
    features: [
      "Até 50 galerias ativas",
      "10 GB de armazenamento",
      "2 usuários inclusos",
      "Marca d'água personalizada",
      "Venda de fotos extras",
    ],
    highlighted: false,
  },
  {
    name: "Estúdio Pro",
    price: "147",
    description: "Para estúdios em crescimento com equipe e domínio próprio.",
    features: [
      "Até 200 galerias ativas",
      "50 GB de armazenamento",
      "5 usuários inclusos",
      "Domínio personalizado (Whitelabel)",
      "Ocultar 'Powered by Atalaia'",
    ],
    highlighted: true,
  },
  {
    name: "Enterprise",
    price: "297",
    description: "Para grandes operações fotográficas e redes de estúdios.",
    features: [
      "Galerias ilimitadas",
      "250 GB de armazenamento",
      "15 usuários inclusos",
      "RBAC completo por função",
      "Suporte prioritário",
    ],
    highlighted: false,
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1C1714]">
      <header className="border-b border-[#E8E4DC] bg-white">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#4F46E5] flex items-center justify-center text-white">
              <Camera className="w-4 h-4" />
            </div>
            <span className="font-semibold text-base tracking-tight">
              Atalaia Fotos
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/admin/login"
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#1C1714] hover:bg-[#F5F2EB] transition-colors"
            >
              Entrar no Estúdio
            </Link>
            <Link
              href="/master/login"
              className="px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium transition-colors"
            >
              Painel Master
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="max-w-4xl mx-auto px-6 py-20 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#E8E4DC] text-xs font-medium text-[#6B645C]">
            <Sparkles className="w-3.5 h-3.5 text-[#4F46E5]" />
            Plataforma Whitelabel para Estúdios Fotográficos
          </div>

          <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-[#1C1714] leading-tight">
            Seleção de fotos elegante, rápida e com a marca do seu estúdio.
          </h1>

          <p className="text-lg text-[#6B645C] max-w-2xl mx-auto">
            Entregue galerias protegidas por PIN, receba seleções com cálculo
            automático de fotos extras e gerencie sua equipe em um só lugar.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
            <Link
              href="/admin/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white font-medium text-sm transition-colors"
            >
              Acessar Meu Estúdio
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              href="/master/login"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-white border border-[#E8E4DC] hover:bg-[#F5F2EB] text-[#1C1714] font-medium text-sm transition-colors"
            >
              <Shield className="w-4 h-4 text-[#6B645C]" />
              Administração Master
            </Link>
          </div>
        </section>

        <section className="max-w-6xl mx-auto px-6 pb-24">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <div
                key={plan.name}
                className={`bg-white rounded-xl p-7 border flex flex-col justify-between ${
                  plan.highlighted
                    ? "border-[#4F46E5] ring-1 ring-[#4F46E5]"
                    : "border-[#E8E4DC]"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-[#1C1714]">
                      {plan.name}
                    </h2>
                    {plan.highlighted && (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-[#EEF2FF] text-[#4F46E5]">
                        Mais Popular
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#6B645C] mt-2">
                    {plan.description}
                  </p>
                  <div className="mt-6 flex items-baseline gap-1">
                    <span className="text-sm text-[#6B645C]">R$</span>
                    <span className="text-4xl font-semibold text-[#1C1714] tabular-nums">
                      {plan.price}
                    </span>
                    <span className="text-sm text-[#6B645C]">/mês</span>
                  </div>

                  <ul className="mt-6 space-y-3">
                    {plan.features.map((feat) => (
                      <li
                        key={feat}
                        className="flex items-center gap-2.5 text-sm text-[#1C1714]"
                      >
                        <Check className="w-4 h-4 text-[#15803D] shrink-0" />
                        {feat}
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/admin/login"
                  className={`mt-8 w-full py-2.5 px-4 rounded-lg text-center text-sm font-medium transition-colors ${
                    plan.highlighted
                      ? "bg-[#4F46E5] hover:bg-[#4338CA] text-white"
                      : "bg-[#FAF8F4] hover:bg-[#F5F2EB] text-[#1C1714] border border-[#E8E4DC]"
                  }`}
                >
                  Começar Agora
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
