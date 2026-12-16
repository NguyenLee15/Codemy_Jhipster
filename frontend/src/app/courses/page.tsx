"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  Layers, 
  RotateCcw, 
  ChevronRight, 
  SlidersHorizontal,
  X
} from "lucide-react";
import { api } from "@/lib/api";
import { Course, CourseCard } from "@/components/course/CourseCard";

interface CategoryTree {
  id: number;
  name: string;
  slug: string;
  children?: CategoryTree[];
}

function CoursesContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialQuery = searchParams.get("q") || "";
  const initialCategory = searchParams.get("category") || "";

  const [courses, setCourses] = useState<Course[]>([]);
  const [categories, setCategories] = useState<CategoryTree[]>([]);
  const [keyword, setKeyword] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialCategory || null);
  const [selectedLevel, setSelectedLevel] = useState("ALL");
  const [priceFilter, setPriceFilter] = useState<"ALL" | "FREE" | "PAID">("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "PRICE_ASC" | "PRICE_DESC" | "RATING">("NEWEST");
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  // Sync category param from URL
  useEffect(() => {
    const cat = searchParams.get("category");
    setSelectedCategory(cat || null);
  }, [searchParams]);

  useEffect(() => {
    setKeyword(searchParams.get("q") || "");
  }, [searchParams]);

  // Fetch Category Tree
  useEffect(() => {
    async function fetchCategories() {
      try {
        const res = await api.get("/services/course/api/categories?page=0&size=100");
        if (Array.isArray(res.data)) {
          // Deduplicate categories and children by ID
          const cleanCategories = res.data.map((cat: CategoryTree) => ({
            ...cat,
            children: cat.children 
              ? Array.from(new Map(cat.children.map(c => [c.id, c])).values())
              : []
          }));
          setCategories(cleanCategories);
        }
      } catch (err) {
        console.error("Lỗi tải danh mục:", err);
      }
    }
    fetchCategories();
  }, []);

  // Fetch Courses
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function fetchCourses() {
      setLoading(true);
      try {
        const url = "/services/course/api/courses?page=0&size=50";
        const res = await api.get(url, { signal: controller.signal });
        const list: Course[] = Array.isArray(res.data) ? res.data : (res.data?.content || []);
        
        let filtered = list;
        if (selectedCategory) {
          const matchedCat = categories.find(
            (cat) => cat.slug === selectedCategory || String(cat.id) === selectedCategory
          );
          filtered = filtered.filter(
            (c: any) =>
              c.categorySlug === selectedCategory ||
              c.category?.slug === selectedCategory ||
              String(c.categoryId) === selectedCategory ||
              (matchedCat && (Number(c.categoryId) === Number(matchedCat.id) || Number(c.category?.id) === Number(matchedCat.id)))
          );
        }
        if (keyword.trim()) {
          const q = keyword.trim().toLowerCase();
          filtered = filtered.filter((c) => (c.title || "").toLowerCase().includes(q));
        }

        // Level Filter
        if (selectedLevel !== "ALL") {
          filtered = filtered.filter((c) => c.level === selectedLevel);
        }

        // Price Filter
        if (priceFilter === "FREE") {
          filtered = filtered.filter((c) => c.price === 0);
        } else if (priceFilter === "PAID") {
          filtered = filtered.filter((c) => c.price > 0);
        }

        // Sorting
        filtered = [...filtered].sort((a, b) => {
          if (sortBy === "PRICE_ASC") return a.price - b.price;
          if (sortBy === "PRICE_DESC") return b.price - a.price;
          if (sortBy === "RATING") return (b.averageRating || 0) - (a.averageRating || 0);
          return b.id - a.id; // NEWEST
        });

        if (!cancelled) {
          setCourses(filtered);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Lỗi tìm kiếm khóa học:", err);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    fetchCourses();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [keyword, selectedLevel, selectedCategory, priceFilter, sortBy, categories]);

  const resetFilters = () => {
    setKeyword("");
    setSelectedCategory(null);
    setSelectedLevel("ALL");
    setPriceFilter("ALL");
    setSortBy("NEWEST");
    router.push("/courses");
  };

  const hasActiveFilters = Boolean(
    keyword || selectedCategory !== null || selectedLevel !== "ALL" || priceFilter !== "ALL" || sortBy !== "NEWEST"
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12 space-y-8">
      {/* Page Title & Breadcrumb */}
      <div className="space-y-2 border-b border-slate-200/80 pb-6">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <span>Trang chủ</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-indigo-600 font-bold">Tất cả khóa học</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-slate-950 tracking-tight">
              Thư viện Khóa học Lập trình
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Lộ trình từ nền tảng đến kiến trúc doanh nghiệp, tối ưu SQL và Cloud Production.
            </p>
          </div>

          <button
            onClick={() => setMobileFilterOpen(!mobileFilterOpen)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl shadow-xs self-start"
          >
            <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
            <span>Bộ lọc</span>
          </button>
        </div>
      </div>

      {/* Main Layout: 3 cols Sidebar + 9 cols Courses Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Sidebar Filter (Desktop) */}
        <aside className={`lg:col-span-3 space-y-6 ${mobileFilterOpen ? "block" : "hidden lg:block"}`}>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-6 shadow-sm sticky top-24">
            
            {/* Filter Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5">
                <SlidersHorizontal className="w-3.5 h-3.5 text-indigo-600" />
                Bộ lọc tìm kiếm
              </span>
              {hasActiveFilters && (
                <button
                  onClick={resetFilters}
                  className="text-[11px] text-rose-600 hover:underline font-semibold flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  Đặt lại
                </button>
              )}
            </div>

            {/* Categories Filter */}
            <div className="space-y-2.5">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wide block">
                Danh mục đào tạo
              </label>
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory(null);
                    router.push("/courses");
                  }}
                  className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between ${
                    selectedCategory === null 
                      ? "bg-indigo-50 text-indigo-700 font-bold" 
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span>Tất cả danh mục</span>
                </button>

                {categories.map((cat) => (
                  <div key={cat.id} className="space-y-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat.slug);
                        router.push(`/courses?category=${encodeURIComponent(cat.slug)}`);
                      }}
                      className={`w-full text-left px-3 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between ${
                        selectedCategory === cat.slug
                          ? "bg-indigo-50 text-indigo-700 font-bold" 
                          : "text-slate-700 font-semibold hover:bg-slate-50"
                      }`}
                    >
                      <span>{cat.name}</span>
                    </button>

                    {/* Subcategories */}
                    {cat.children && cat.children.length > 0 && (
                      <div className="pl-4 space-y-0.5">
                        {cat.children.map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setSelectedCategory(sub.slug);
                              router.push(`/courses?category=${encodeURIComponent(sub.slug)}`);
                            }}
                            className={`w-full text-left px-2.5 py-1 rounded-md text-[11px] transition-colors block truncate ${
                              selectedCategory === sub.slug
                                ? "bg-indigo-100/70 text-indigo-700 font-bold" 
                                : "text-slate-500 hover:text-slate-900 hover:bg-slate-50"
                            }`}
                          >
                            {sub.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Level Filter */}
            <div className="space-y-2.5 pt-4 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wide block">
                Cấp độ kiến thức
              </label>
              <div className="space-y-1">
                {[
                  { id: "ALL", label: "Tất cả cấp độ" },
                  { id: "BEGINNER", label: "Cơ bản cho người mới" },
                  { id: "INTERMEDIATE", label: "Trung cấp & Thực chiến" },
                  { id: "ADVANCED", label: "Nâng cao & Kiến trúc" },
                ].map((lvl) => (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setSelectedLevel(lvl.id)}
                    className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                      selectedLevel === lvl.id 
                        ? "bg-indigo-50 text-indigo-700 font-bold" 
                        : "text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {lvl.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Filter */}
            <div className="space-y-2.5 pt-4 border-t border-slate-100">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wide block">
                Mức học phí
              </label>
              <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl text-[11px] font-semibold text-center">
                <button
                  type="button"
                  onClick={() => setPriceFilter("ALL")}
                  className={`py-1.5 rounded-lg transition-all ${
                    priceFilter === "ALL" ? "bg-white text-slate-950 shadow-xs font-bold" : "text-slate-600"
                  }`}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => setPriceFilter("FREE")}
                  className={`py-1.5 rounded-lg transition-all ${
                    priceFilter === "FREE" ? "bg-white text-slate-950 shadow-xs font-bold" : "text-slate-600"
                  }`}
                >
                  Miễn phí
                </button>
                <button
                  type="button"
                  onClick={() => setPriceFilter("PAID")}
                  className={`py-1.5 rounded-lg transition-all ${
                    priceFilter === "PAID" ? "bg-white text-slate-950 shadow-xs font-bold" : "text-slate-600"
                  }`}
                >
                  Có phí
                </button>
              </div>
            </div>

          </div>
        </aside>

        {/* Right Main Area: Top Toolbar + Course Grid */}
        <main className="lg:col-span-9 space-y-6">
          
          {/* Top Filter Status & Sort Toolbar */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 min-h-[32px]">
              {keyword ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Từ khóa: &ldquo;{keyword}&rdquo;
                  <button
                    onClick={() => setKeyword("")}
                    className="text-indigo-500 hover:text-indigo-800 p-0.5"
                    aria-label="Xóa từ khóa"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ) : (
                <span className="text-xs text-slate-500 font-medium">
                  Hiển thị danh sách khóa học
                </span>
              )}
            </div>

            {/* Sort Select */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                aria-label="Sắp xếp danh sách khóa học"
                className="text-xs font-semibold text-slate-800 bg-slate-50 border border-slate-200/80 rounded-xl px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              >
                <option value="NEWEST">Mới nhất</option>
                <option value="RATING">Đánh giá cao nhất</option>
                <option value="PRICE_ASC">Học phí: Thấp đến cao</option>
                <option value="PRICE_DESC">Học phí: Cao đến thấp</option>
              </select>
            </div>
          </div>

          {/* Results Count & Section Heading */}
          <div className="flex items-center justify-between text-xs text-slate-500 px-1">
            <h2 className="text-sm font-bold text-slate-900">
              Danh sách khóa học ({courses.length})
            </h2>
            {hasActiveFilters && (
              <span className="text-xs text-blue-600 font-semibold bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                Đang áp dụng bộ lọc
              </span>
            )}
          </div>

          {/* Course Grid */}
          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200/80 animate-pulse space-y-4">
                  <div className="aspect-video bg-slate-100 rounded-xl" />
                  <div className="h-4 bg-slate-100 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                  <div className="h-6 bg-slate-100 rounded w-1/3 pt-4" />
                </div>
              ))}
            </div>
          ) : courses.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {courses.map((course) => (
                <CourseCard key={course.id} course={course} />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-3xl border border-slate-200/80 space-y-4 p-8">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto">
                <Layers className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h3 className="text-base font-bold text-slate-900">Không tìm thấy khóa học phù hợp</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Hãy thử tìm kiếm với từ khóa khác hoặc xóa bớt các tiêu chí lọc danh mục / cấp độ.
                </p>
              </div>
              <button
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-600 hover:text-white transition-all active:scale-[0.97]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Đặt lại toàn bộ bộ lọc</span>
              </button>
            </div>
          )}

        </main>
      </div>
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-xs text-slate-400">Đang tải danh mục khóa học...</div>}>
      <CoursesContent />
    </Suspense>
  );
}
