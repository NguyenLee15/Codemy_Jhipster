"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Ẩn Header và Footer của sinh viên ở trang login, phòng học video và toàn bộ phân hệ Admin
  const isAuthPage = pathname === "/login" || pathname === "/register";
  const isLearningPage = pathname?.startsWith("/learning/");
  const isAdminPage = pathname?.startsWith("/admin");

  const hideHeaderFooter = isAuthPage || isLearningPage || isAdminPage;

  return (
    <>
      {!hideHeaderFooter && <Navbar />}
      <main className="flex-1 flex flex-col">{children}</main>
      {!hideHeaderFooter && <Footer />}
    </>
  );
}
