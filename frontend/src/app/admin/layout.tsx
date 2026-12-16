"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { 
  LayoutDashboard, 
  BookOpen, 
  ShoppingBag, 
  Users, 
  Layers, 
  ArrowLeft,
  ShieldAlert,
  ShieldCheck,
  Tag,
  GraduationCap,
  Menu,
  X
} from "lucide-react";
import { useAuth } from "@/lib/auth-context";

function ForbiddenView() {
  const [countdown, setCountdown] = React.useState(5);
  const router = useRouter();

  React.useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  React.useEffect(() => {
    if (countdown === 0) {
      router.push("/");
    }
  }, [countdown, router]);

  return (
    <div className="min-h-[75vh] w-full flex flex-col items-center justify-center px-4 py-16 text-center bg-slate-50">
      <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center mb-4">
        <ShieldAlert className="w-10 h-10 sm:w-12 sm:h-12" />
      </div>
      <span className="text-xs font-bold tracking-widest text-amber-800 uppercase">LỖI 403</span>
      <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
        Bạn không có quyền truy cập trang này
      </h1>
      <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-md mx-auto leading-relaxed">
        Khu vực quản trị chỉ dành cho tài khoản có quyền <strong className="text-slate-900 font-bold">ROLE_ADMIN</strong>. Tài khoản hiện tại của bạn là học viên.
      </p>
      <p className="mt-2 text-xs sm:text-sm text-slate-500">
        Tự động chuyển về trang chủ sau <strong className="text-slate-900 font-bold tabular-nums">{countdown}</strong> giây…
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/"
          className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-200 transition-[background-color,color,transform] active:scale-[0.98]"
        >
          Về trang chủ ngay
        </Link>
        <Link
          href="/login?redirect=/admin"
          className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm shadow-sm transition-[background-color,color,transform] active:scale-[0.98]"
        >
          Đăng nhập tài khoản khác
        </Link>
      </div>
    </div>
  );
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isAdmin = user?.role === "ADMIN" || user?.role === "ROLE_ADMIN";

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!isLoading && !user) {
      const target = pathname || "/admin";
      router.push(`/login?redirect=${encodeURIComponent(target)}`);
    }
  }, [user, isLoading, router, pathname]);

  if (isLoading || !user) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-500">Đang xác thực quyền Quản trị viên...</p>
      </div>
    );
  }

  if (!isAdmin) {
    return <ForbiddenView />;
  }

  const navItems = [
    { label: "Tổng quan", href: "/admin", icon: LayoutDashboard },
    { label: "Quản lý Khóa học", href: "/admin/courses", icon: BookOpen },
    { label: "Quản lý Đơn hàng", href: "/admin/orders", icon: ShoppingBag },
    { label: "Khuyến mãi & Giảm giá", href: "/admin/promotions", icon: Tag },
    { label: "Quản lý Học viên", href: "/admin/users", icon: Users },
    { label: "Quản lý Ghi danh", href: "/admin/enrollments", icon: GraduationCap },
    { label: "Quản lý Danh mục", href: "/admin/categories", icon: Layers },
    { label: "Nhật ký Bảo mật", href: "/admin/audits", icon: ShieldCheck },
  ];


  return (
    <div className="min-h-screen bg-slate-100 flex flex-col md:flex-row">
      {/* Mobile Top Bar */}
      <div className="md:hidden bg-slate-900 text-white px-4 py-3 flex items-center justify-between border-b border-slate-800 sticky top-0 z-30">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <span className="font-bold text-sm">Codemy Admin</span>
        </div>
        <button
          type="button"
          aria-label={mobileMenuOpen ? "Đóng menu quản trị" : "Mở menu quản trị"}
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`${mobileMenuOpen ? "flex" : "hidden"} md:flex w-full md:w-64 md:sticky md:top-0 md:h-screen bg-slate-900 text-slate-300 flex-col justify-between flex-shrink-0`}>
        <div>
          <div className="p-6 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-white text-sm">Codemy Admin</h3>
                <p className="text-xs text-indigo-300">Control Center</p>
              </div>
            </div>
          </div>

          <nav className="p-4 space-y-1 text-xs" aria-label="Quản trị">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = item.href === "/admin"
                ? pathname === "/admin"
                : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl font-semibold transition-colors ${
                    isActive
                      ? "bg-indigo-600 text-white"
                      : "text-slate-400 hover:text-white hover:bg-slate-800"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="flex items-center gap-3 px-2 py-1">
            <div className="w-9 h-9 rounded-full bg-indigo-900 border border-indigo-700/60 text-indigo-200 font-bold flex items-center justify-center text-xs shrink-0">
              {user?.fullName ? user.fullName.charAt(0).toUpperCase() : (user?.email ? user.email.charAt(0).toUpperCase() : "A")}
            </div>
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="break-words text-xs font-bold leading-4 text-white">
                {user?.fullName || "Quản Trị Codemy"}
              </span>
              <span className="text-xs font-medium text-indigo-300">Quản trị viên</span>
            </div>
          </div>

          <Link
            href="/"
            className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Về trang chủ website</span>
          </Link>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-6 sm:p-10 overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
}
