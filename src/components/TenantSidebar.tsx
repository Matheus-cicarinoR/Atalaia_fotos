"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Images,
  Settings,
  LogOut,
  Camera,
} from "lucide-react";

export function TenantSidebar({
  slug,
  tenantName,
  planName,
  userRole,
}: {
  slug: string;
  tenantName: string;
  planName: string;
  userRole: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  const navItems = [
    { href: `/app/${slug}`, label: "Dashboard", icon: LayoutDashboard },
    { href: `/admin`, label: "Galerias & Fotos", icon: Images },
    { href: `/admin/settings`, label: "Personalização", icon: Settings },
  ];

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
  }

  return (
    <aside className="w-64 bg-white border-r border-[#E8E4DC] flex flex-col justify-between shrink-0">
      <div>
        <div className="p-5 border-b border-[#E8E4DC] flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-[#4F46E5] flex items-center justify-center text-white">
            <Camera className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-semibold text-sm text-[#1C1714] truncate">
              {tenantName}
            </div>
            <div className="text-xs text-[#6B645C]">
              Plano {planName} · {userRole}
            </div>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? "bg-[#EEF2FF] text-[#4F46E5]"
                    : "text-[#1C1714] hover:bg-[#F5F2EB]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-[#E8E4DC]">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#1C1714] hover:bg-[#FEF2F2] hover:text-[#B91C1C] transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sair
        </button>
      </div>
    </aside>
  );
}
