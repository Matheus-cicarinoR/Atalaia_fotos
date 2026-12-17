"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  HiOutlineMenuAlt2,
  HiOutlineMoon,
  HiOutlineSun,
  HiOutlineLogout,
} from "react-icons/hi";
import { useThemeStore } from "@/store/themeStore";
import Drawer from "@/components/ui/Drawer";
import Button from "@/components/ui/Button";

export interface EcmeNavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
  exact?: boolean;
}

interface EcmeShellProps {
  brandTitle: string;
  brandSubtitle?: string;
  brandIcon: React.ReactNode;
  navItems: EcmeNavItem[];
  onLogout: () => void;
  topBanner?: React.ReactNode;
  children: React.ReactNode;
}

export function EcmeShell({
  brandTitle,
  brandSubtitle,
  brandIcon,
  navItems,
  onLogout,
  topBanner,
  children,
}: EcmeShellProps) {
  const pathname = usePathname();
  const { mode, toggleMode, sideNavCollapse, toggleSideNavCollapse } =
    useThemeStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderNav = (collapsed: boolean, onItemClick?: () => void) => (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="h-16 px-4 flex items-center gap-3 border-b border-gray-200 dark:border-gray-700">
          <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center shrink-0">
            {brandIcon}
          </div>
          {!collapsed && (
            <div className="min-w-0">
              <div className="font-semibold text-sm text-gray-900 dark:text-gray-100 truncate">
                {brandTitle}
              </div>
              {brandSubtitle && (
                <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
                  {brandSubtitle}
                </div>
              )}
            </div>
          )}
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const active = item.exact
              ? pathname === item.href
              : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onItemClick}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? "bg-primary-subtle text-primary"
                    : "text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800"
                }`}
              >
                <span className="text-lg shrink-0">{item.icon}</span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-gray-200 dark:border-gray-700">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/40 dark:hover:text-red-400 transition-colors"
        >
          <HiOutlineLogout className="text-lg shrink-0" />
          {!collapsed && <span>Sair</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
      {topBanner}
      <div className="flex flex-1 min-h-0">
        {/* Desktop Sidebar */}
        <aside
          className={`hidden lg:flex flex-col bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transition-all duration-200 shrink-0 ${
            sideNavCollapse ? "w-20" : "w-64"
          }`}
        >
          {renderNav(sideNavCollapse)}
        </aside>

        {/* Mobile Drawer */}
        <Drawer
          isOpen={mobileOpen}
          onClose={() => setMobileOpen(false)}
          onRequestClose={() => setMobileOpen(false)}
          placement="left"
          width={260}
          bodyClass="p-0"
        >
          {renderNav(false, () => setMobileOpen(false))}
        </Drawer>

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 md:px-6 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Button
                variant="plain"
                size="sm"
                className="lg:hidden"
                icon={<HiOutlineMenuAlt2 className="text-xl" />}
                onClick={() => setMobileOpen(true)}
              />
              <Button
                variant="plain"
                size="sm"
                className="hidden lg:inline-flex"
                icon={<HiOutlineMenuAlt2 className="text-xl" />}
                onClick={toggleSideNavCollapse}
              />
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="plain"
                size="sm"
                icon={
                  mode === "dark" ? (
                    <HiOutlineSun className="text-xl" />
                  ) : (
                    <HiOutlineMoon className="text-xl" />
                  )
                }
                onClick={toggleMode}
                aria-label="Alternar tema"
              />
            </div>
          </header>

          <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-auto">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
