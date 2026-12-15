import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/components/template/ThemeProvider";

export const metadata: Metadata = {
  title: "Estúdio PhotoSelect — Seleção de Fotos",
  description: "Sistema profissional de seleção de fotos para estúdios fotográficos.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen bg-gray-100 dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
