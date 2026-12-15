"use client";

import { usePathname, useRouter } from "next/navigation";
import {
  HiOutlineViewGrid,
  HiOutlineOfficeBuilding,
  HiOutlineReceiptTax,
  HiOutlineShieldCheck,
} from "react-icons/hi";
import { EcmeShell } from "@/components/template/EcmeShell";

export default function MasterLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === "/master/login") {
    return <>{children}</>;
  }

  async function handleLogout() {
    await fetch("/api/master/auth/logout", { method: "POST" });
    router.push("/master/login");
  }

  return (
    <EcmeShell
      brandTitle="Atalaia Master"
      brandSubtitle="Controle SaaS"
      brandIcon={<HiOutlineShieldCheck className="text-xl" />}
      navItems={[
        {
          href: "/master",
          label: "Dashboard",
          icon: <HiOutlineViewGrid />,
          exact: true,
        },
        {
          href: "/master/tenants",
          label: "Estúdios",
          icon: <HiOutlineOfficeBuilding />,
        },
        {
          href: "/master/faturamento",
          label: "Faturamento",
          icon: <HiOutlineReceiptTax />,
        },
      ]}
      onLogout={handleLogout}
    >
      {children}
    </EcmeShell>
  );
}
