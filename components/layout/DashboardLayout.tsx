"use client";

import { Sidebar } from "@/components/layout/Sidebar";
import { TopNav } from "@/components/layout/TopNav";

interface DashboardLayoutProps {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}

export function DashboardLayout({ children, title, subtitle }: DashboardLayoutProps) {
  return (
    <div
      className="flex h-screen overflow-hidden"
      style={{ background: "var(--bg)" }}
    >
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0">
        <TopNav title={title} subtitle={subtitle} />
        <main
          className="flex-1 overflow-y-auto"
          style={{ padding: "20px 24px 32px" }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
