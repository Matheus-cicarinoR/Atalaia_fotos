import { getAdminSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Images, HardDrive, Users, ArrowRight } from "lucide-react";

export default async function TenantDashboardPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getAdminSession();
  if (!session) return null;

  const [tenant, galleriesCount, usersCount, storageAgg, recentGalleries] =
    await Promise.all([
      prisma.tenant.findUnique({ where: { id: session.tenantId } }),
      prisma.gallery.count({ where: { tenantId: session.tenantId } }),
      prisma.user.count({ where: { tenantId: session.tenantId, active: true } }),
      prisma.photo.aggregate({
        where: { tenantId: session.tenantId },
        _sum: { sizeBytes: true },
      }),
      prisma.gallery.findMany({
        where: { tenantId: session.tenantId },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          _count: { select: { photos: true } },
        },
      }),
    ]);

  if (!tenant) return null;

  const usedMb = ((storageAgg._sum.sizeBytes || 0) / (1024 * 1024)).toFixed(1);

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-[#1C1714]">
            Olá, {session.name}
          </h1>
          <p className="text-sm text-[#6B645C] mt-1">
            Resumo do estúdio <strong>{tenant.name}</strong>
          </p>
        </div>
        <Link
          href="/admin"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium transition-colors"
        >
          Gerenciar Galerias
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-sm text-[#6B645C]">
            <span>Galerias Ativas</span>
            <Images className="w-4 h-4 text-[#4F46E5]" />
          </div>
          <div className="text-2xl font-semibold text-[#1C1714] mt-2 tabular-nums">
            {galleriesCount} / {tenant.maxGalleries}
          </div>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-sm text-[#6B645C]">
            <span>Armazenamento</span>
            <HardDrive className="w-4 h-4 text-[#4F46E5]" />
          </div>
          <div className="text-2xl font-semibold text-[#1C1714] mt-2 tabular-nums">
            {usedMb} / {tenant.maxStorageMb} MB
          </div>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5">
          <div className="flex items-center justify-between text-sm text-[#6B645C]">
            <span>Equipe</span>
            <Users className="w-4 h-4 text-[#4F46E5]" />
          </div>
          <div className="text-2xl font-semibold text-[#1C1714] mt-2 tabular-nums">
            {usersCount} / {tenant.maxUsers}
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E8E4DC] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E8E4DC] flex items-center justify-between">
          <h2 className="font-semibold text-[#1C1714]">Galerias Recentes</h2>
          <Link
            href="/admin"
            className="text-xs font-medium text-[#4F46E5] hover:underline"
          >
            Ver todas
          </Link>
        </div>
        <div className="divide-y divide-[#E8E4DC]">
          {recentGalleries.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#6B645C]">
              Nenhuma galeria criada ainda.
            </div>
          ) : (
            recentGalleries.map((g: { id: string; slug: string; title: string; clientName: string; status: string; _count: { photos: number } }) => (
              <div
                key={g.id}
                className="px-5 py-3.5 flex items-center justify-between hover:bg-[#F5F2EB] transition-colors"
              >
                <div>
                  <div className="font-medium text-sm text-[#1C1714]">
                    {g.title}
                  </div>
                  <div className="text-xs text-[#6B645C]">
                    Cliente: {g.clientName} · {g._count.photos} fotos
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Link
                    href={`/g/${slug}/${g.slug}`}
                    target="_blank"
                    className="text-xs font-medium text-[#6B645C] hover:text-[#1C1714]"
                  >
                    Link do Cliente
                  </Link>
                  <Link
                    href={`/admin/galleries/${g.id}`}
                    className="px-3 py-1.5 rounded-lg border border-[#E8E4DC] bg-white text-xs font-medium text-[#1C1714]"
                  >
                    Abrir
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
