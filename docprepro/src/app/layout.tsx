import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { ProjectProvider } from "@/hooks/useActiveProject";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "DocPrePro",
  description: "Ferramenta de documentário: pré, produção e pós",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#0e0e0e] text-[#e5e2e1] min-h-screen`}
      >
        <ProjectProvider>
          <Sidebar />
          <div className="ml-64 pt-16 h-screen overflow-hidden">
            {children}
          </div>
        </ProjectProvider>
      </body>
    </html>
  );
}
