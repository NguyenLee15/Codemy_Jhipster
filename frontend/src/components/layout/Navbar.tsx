"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { api } from "@/lib/api";
import { 
  Search, 
  LogOut, 
  Layers, 
  PlayCircle,
  Menu,
  X,
  User as UserIcon,
  ShoppingBag,
  ShieldAlert,
  ChevronDown,
  ArrowRight,
  Code2,
  ShoppingCart
} from "lucide-react";

interface CategoryTree {
  id: number;
  name: string;
  slug: string;
  children?: CategoryTree[];
}

export function Navbar() {
  const { user, logout } = useAuth();
  const { items: cartItems } = useCart();
  const router = useRouter();
  const pathname = usePathname();
  const [keyword, setKeyword] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [categories, setCategories] = useState<CategoryTree[]>([]);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const dropdownRef = useRef<HTMLDivElement | null>(null);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);

  const isAdmin = user?.role === "ADMIN" || user?.role === "ROLE_ADMIN";

  // Fetch Category Tree
  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await api.get("/services/course/api/categories?page=0&size=100");
        if (Array.isArray(res.data)) {
          const cleanCategories = res.data.map((cat: CategoryTree) => ({
            ...cat,
            children: cat.children 
              ? Array.from(new Map(cat.children.map(c => [c.id, c])).values())
              : []
          }));
          setCategories(cleanCategories);
        }
      } catch {
        // Fallback default categories if offline
        setCategories([
          {
            id: 1,
            name: "Lập trình Backend",
            slug: "lap-trinh-backend",
            children: [
              { id: 3, name: "Java & Spring Framework", slug: "java-spring" },
              { id: 4, name: "Cơ sở dữ liệu & Tối ưu SQL", slug: "co-so-du-lieu-sql" },
            ],
          },
          {
            id: 2,
            name: "Lập trình Frontend",
            slug: "lap-trinh-frontend",
            children: [
              { id: 5, name: "React & Next.js", slug: "react-nextjs" },
            ],
          },
        ]);
      }
    }
    fetchCategories();
  }, []);

  // Keyboard shortcut Ctrl+K / Cmd+K to focus search
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Click outside listener
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setUserDropdownOpen(false);
      }
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(event.target as Node)) {
        setCategoryMenuOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close menus on route change
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
    setCategoryMenuOpen(false);
  }, [pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (keyword.trim()) {
      router.push(`/courses?q=${encodeURIComponent(keyword.trim())}`);
    }
  };

  return (
    <header className="sticky top-0 z-50 bg-white/85 backdrop-blur-md border-b border-slate-200/70 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3 sm:gap-4">
          
          {/* Logo & Category Mega Dropdown */}
          <div className="flex items-center gap-4 lg:gap-6">
            <Link href="/" className="flex items-center gap-2.5 group shrink-0">
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md shadow-blue-600/20 group-hover:scale-105 transition-transform duration-300">
                <Code2 className="w-5 h-5 text-white" />
              </div>
              <div className="flex flex-col">
                <span className="text-lg font-black tracking-tight text-slate-950 leading-none">
                  Codemy<span className="text-blue-600">.</span>
                </span>
                <span className="text-xs text-slate-400 font-medium tracking-wider uppercase mt-0.5">
                  E-Learning
                </span>
              </div>
            </Link>

            {/* Category Dropdown Button */}
            <div className="relative hidden md:block" ref={categoryMenuRef}>
              <button
                type="button"
                aria-expanded={categoryMenuOpen}
                aria-haspopup="menu"
                onClick={() => setCategoryMenuOpen(!categoryMenuOpen)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  categoryMenuOpen 
                    ? "bg-slate-900 text-white" 
                    : "text-slate-700 hover:text-slate-950 hover:bg-slate-100/80"
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-blue-500" />
                <span>Danh mục</span>
                <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-200 ${categoryMenuOpen ? "rotate-180" : ""}`} />
              </button>

              {/* Category Dropdown Menu */}
              {categoryMenuOpen && (
                <div className="absolute left-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200/80 p-2 z-50 transition-all duration-150">
                  <div className="px-3 py-2 border-b border-slate-100 mb-1 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">Lộ trình học tập</span>
                    <Link 
                      href="/courses" 
                      className="text-xs text-blue-600 hover:underline font-semibold"
                      onClick={() => setCategoryMenuOpen(false)}
                    >
                      Xem tất cả
                    </Link>
                  </div>

                  <div className="space-y-1">
                    {categories.map((cat) => (
                      <div key={cat.id} className="p-2 rounded-xl hover:bg-slate-50 transition-colors">
                        <Link
                          href={`/courses?category=${encodeURIComponent(cat.slug)}`}
                          onClick={() => setCategoryMenuOpen(false)}
                          className="flex items-center justify-between text-xs font-bold text-slate-900 hover:text-blue-600"
                        >
                          <span>{cat.name}</span>
                          <ArrowRight className="w-3 h-3 text-slate-400" />
                        </Link>
                        {cat.children && cat.children.length > 0 && (
                          <div className="mt-1.5 pl-2 flex flex-wrap gap-1">
                            {cat.children.map((child) => (
                              <Link
                                key={child.id}
                                href={`/courses?category=${encodeURIComponent(child.slug)}`}
                                onClick={() => setCategoryMenuOpen(false)}
                                className="text-xs text-slate-500 hover:text-blue-600 hover:bg-blue-50/80 px-2 py-0.5 rounded-md transition-colors"
                              >
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Explore Link */}
            <Link 
              href="/courses"
              className={`hidden lg:inline-flex items-center text-xs font-semibold transition-colors ${
                pathname === "/courses" ? "text-blue-600" : "text-slate-600 hover:text-slate-950"
              }`}
            >
              Tất cả khóa học
            </Link>
          </div>

          {/* Search Bar with Ctrl+K shortcut */}
          <form onSubmit={handleSearch} className="hidden sm:flex flex-1 max-w-sm lg:max-w-md relative items-center">
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Tìm kiếm khóa học, kỹ năng..."
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              className="w-full pl-9 pr-14 py-2 text-xs bg-slate-100/80 border border-slate-200/80 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400 text-slate-800"
            />
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <kbd className="hidden lg:inline-flex items-center px-2 py-0.5 text-xs font-mono font-medium text-slate-600 bg-white border border-slate-300 rounded-md absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none shadow-2xs">
              Ctrl K
            </kbd>
          </form>

          {/* Right Navigation / User Session */}
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/cart"
              aria-label={`Giỏ hàng (${cartItems.length} khóa học)`}
              className="relative p-2 rounded-xl text-slate-600 hover:text-indigo-600 hover:bg-slate-100/80 transition-colors"
            >
              <ShoppingCart className="w-4 h-4" />
              {cartItems.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {cartItems.length}
                </span>
              )}
            </Link>
            {user ? (
              <div className="flex items-center gap-2">
                <Link
                  href="/my-courses"
                  className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${
                    pathname === "/my-courses" 
                      ? "bg-blue-50 text-blue-600" 
                      : "text-slate-700 hover:bg-slate-100/80"
                  }`}
                >
                  <PlayCircle className="w-3.5 h-3.5 text-blue-500" />
                  <span>Khóa học của tôi</span>
                </Link>

                {/* User Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    aria-expanded={userDropdownOpen}
                    aria-haspopup="menu"
                    className="flex items-center gap-2 p-1 rounded-xl hover:bg-slate-100/80 transition-colors border border-transparent hover:border-slate-200/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 active:scale-[0.98]"
                    aria-label="User menu"
                  >
                    <div className="w-8 h-8 rounded-full bg-slate-900 text-slate-100 ring-1 ring-slate-800 font-bold flex items-center justify-center text-xs shadow-sm">
                      {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
                    </div>
                    <div className="hidden lg:block text-left text-xs max-w-xs">
                      <p className="font-bold text-slate-800 leading-tight whitespace-nowrap">{user.fullName}</p>
                      <p className="text-slate-500 text-xs uppercase font-semibold">{user.role}</p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>

                  {userDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200/80 py-2 z-50 text-xs transition-all duration-150">
                      <div className="px-4 py-2.5 border-b border-slate-100 mb-1">
                        <p className="font-bold text-slate-900 truncate text-sm">{user.fullName}</p>
                        <p className="text-slate-500 truncate text-xs">{user.email}</p>
                        <span className="inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                          {user.role === "ADMIN" ? "Quản trị viên" : "Học viên"}
                        </span>
                      </div>

                      {isAdmin && (
                        <Link
                          href="/admin"
                          onClick={() => setUserDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-blue-600 font-bold hover:bg-blue-50/80 transition-colors"
                        >
                          <ShieldAlert className="w-4 h-4" />
                          <span>Trang Quản trị (Admin)</span>
                        </Link>
                      )}

                      <Link
                        href="/my-courses"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
                      >
                        <PlayCircle className="w-4 h-4 text-slate-500" />
                        <span>Khóa học của tôi</span>
                      </Link>

                      <Link
                        href="/orders"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
                      >
                        <ShoppingBag className="w-4 h-4 text-slate-500" />
                        <span>Lịch sử đơn hàng</span>
                      </Link>

                      <Link
                        href="/profile"
                        onClick={() => setUserDropdownOpen(false)}
                        className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50 transition-colors font-medium"
                      >
                        <UserIcon className="w-4 h-4 text-slate-500" />
                        <span>Cài đặt tài khoản</span>
                      </Link>

                      <div className="border-t border-slate-100 my-1 pt-1">
                        <button
                          onClick={() => {
                            setUserDropdownOpen(false);
                            logout();
                          }}
                          className="w-full flex items-center gap-2.5 px-4 py-2 text-rose-600 hover:bg-rose-50 transition-colors font-semibold"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Đăng xuất</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-slate-950 transition-colors"
                >
                  Đăng nhập
                </Link>
                <Link
                  href="/login?tab=register"
                  className="px-3.5 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm shadow-blue-600/20 transition-all active:scale-[0.97]"
                >
                  Đăng ký
                </Link>
              </div>
            )}

            {/* Mobile menu hamburger */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-600 hover:bg-slate-100 rounded-xl"
              aria-label="Open mobile menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-slate-100 space-y-3">
            <form onSubmit={handleSearch} className="relative">
              <input
                type="text"
                placeholder="Tìm khóa học..."
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            </form>
            <div className="flex flex-col gap-1 pt-2 text-xs font-medium">
              <Link 
                href="/courses" 
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-xl"
              >
                <Layers className="w-4 h-4 text-blue-500" /> Tất cả khóa học
              </Link>
              {user && (
                <>
                  {isAdmin && (
                    <Link 
                      href="/admin" 
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2 px-3 py-2 text-blue-600 font-bold hover:bg-blue-50 rounded-xl"
                    >
                      <ShieldAlert className="w-4 h-4" /> Quản trị hệ thống
                    </Link>
                  )}
                  <Link 
                    href="/my-courses" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-xl"
                  >
                    <PlayCircle className="w-4 h-4 text-slate-400" /> Khóa học của tôi
                  </Link>
                  <Link 
                    href="/orders" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-xl"
                  >
                    <ShoppingBag className="w-4 h-4 text-slate-400" /> Lịch sử đơn hàng
                  </Link>
                  <Link 
                    href="/profile" 
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 text-slate-700 hover:bg-slate-50 rounded-xl"
                  >
                    <UserIcon className="w-4 h-4 text-slate-400" /> Cài đặt tài khoản
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
