import { redirect } from "next/navigation";
import Link from "next/link";
import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ImpersonationBanner } from "@/components/ImpersonationBanner";
import { TenantSidebar } from "@/components/TenantSidebar";

export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getAdminSession();

  if (!session || session.tenantSlug !== slug) {
    redirect("/admin/login");
  }

  const tenant = await prisma.tenant.findUnique({
    where: { id: session.tenantId },
    select: {
      id: true,
      name: true,
      slug: true,
      status: true,
      logoUrl: true,
      planName: true,
    },
  });

  if (!tenant) {
    redirect("/admin/login");
  }

  if (tenant.status === "SUSPENDED" && !session.impersonatedByMaster) {
    return (
      <div className="min-h-screen bg-[#FAF8F4] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white border border-[#E8E4DC] rounded-xl p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mx-auto font-bold text-lg">
            !
          </div>
          <h1 className="text-xl font-semibold text-[#1C1714]">
            Conta Suspensa
          </h1>
          <p className="text-sm text-[#6B645C]">
            O acesso ao painel do estúdio <strong>{tenant.name}</strong> está
            temporariamente suspenso. Entre em contato com o suporte para
            regularizar sua assinatura.
          </p>
          <Link
            href="/admin/login"
            className="inline-block px-4 py-2 rounded-lg bg-[#1C1714] text-white text-sm font-medium"
          >
            Voltar ao Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#1C1714] flex flex-col">
      {session.impersonatedByMaster && (
        <ImpersonationBanner tenantName={tenant.name} />
      )}
      <div className="flex flex-1">
        <TenantSidebar
          slug={tenant.slug}
          tenantName={tenant.name}
          planName={tenant.planName}
          userRole={session.role}
        />
        <main className="flex-1 p-6 md:p-8 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
