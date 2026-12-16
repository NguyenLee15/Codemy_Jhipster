"use client";

import React, { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  Layers, 
  RotateCcw, 
  ChevronRight, 
  SlidersHorizontal,
  X,
  AlertCircle,
  Search
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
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
  const [totalItems, setTotalItems] = useState(0);
  const [page, setPage] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryTree[]>([]);
  const [keyword, setKeyword] = useState(initialQuery);
  const [debouncedKeyword, setDebouncedKeyword] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(initialCategory || null);
  const [selectedLevel, setSelectedLevel] = useState("ALL");
  const [priceFilter, setPriceFilter] = useState<"ALL" | "FREE" | "PAID">("ALL");
  const [sortBy, setSortBy] = useState<"NEWEST" | "PRICE_ASC" | "PRICE_DESC" | "RATING">("NEWEST");
  const [loading, setLoading] = useState(true);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  const pageSize = 12;

  // Sync category and query params from URL
  useEffect(() => {
    const cat = searchParams.get("category");
    const q = searchParams.get("q") || "";
    setSelectedCategory(cat || null);
    setKeyword(q);
    setDebouncedKeyword(q);
    setPage(0);
  }, [searchParams]);

  // Debounce keyword input (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedKeyword(keyword);
    }, 300);
    return () => clearTimeout(timer);
  }, [keyword]);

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

  const fetchCourses = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const sortParam =
        sortBy === "PRICE_ASC"
          ? "price,asc"
          : sortBy === "PRICE_DESC"
          ? "price,desc"
          : sortBy === "RATING"
          ? "averageRating,desc"
          : "id,desc";
      const params = new URLSearchParams({
        page: String(page),
        size: String(pageSize),
        sort: sortParam,
      });
      if (debouncedKeyword.trim()) {
        params.set("keyword", debouncedKeyword.trim());
      }
      if (selectedCategory) {
        if (/^\d+$/.test(selectedCategory)) {
          params.set("categoryId", selectedCategory);
        } else {
          params.set("categorySlug", selectedCategory);
        }
      }
      if (selectedLevel !== "ALL") {
        params.set("level", selectedLevel);
      }
      if (priceFilter === "FREE") {
        params.set("free", "true");
      } else if (priceFilter === "PAID") {
        params.set("free", "false");
      }

      const res = await api.get(`/services/course/api/courses?${params.toString()}`, { signal });
      const list: Course[] = Array.isArray(res.data) ? res.data : (res.data?.content || []);
      setCourses(list);
      const rawTotal = res.headers?.["x-total-count"];
      const parsedTotal = rawTotal != null && rawTotal !== "" ? Number(rawTotal) : NaN;
      setTotalItems(Number.isFinite(parsedTotal) ? parsedTotal : list.length);
    } catch (err: any) {
      if (err?.name !== "CanceledError" && err?.code !== "ERR_CANCELED") {
        setError(getErrorMessage(err, "Không thể tải danh sách khóa học."));
      }
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [page, sortBy, debouncedKeyword, selectedCategory, selectedLevel, priceFilter]);

  useEffect(() => {
    const controller = new AbortController();
    void fetchCourses(controller.signal);
    return () => {
      controller.abort();
    };
  }, [fetchCourses]);

  const resetFilters = () => {
    setKeyword("");
    setSelectedCategory(null);
    setSelectedLevel("ALL");
    setPriceFilter("ALL");
    setSortBy("NEWEST");
    setPage(0);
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
              Lộ trình học bài bản từ cơ bản đến thực hành dự án thực tế, giúp bạn tự tin ứng tuyển.
            </p>
          </div>

          <button
            type="button"
            aria-expanded={mobileFilterOpen}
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
                    onClick={() => {
                      setSelectedLevel(lvl.id);
                      setPage(0);
                    }}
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
                  onClick={() => {
                    setPriceFilter("ALL");
                    setPage(0);
                  }}
                  className={`py-1.5 rounded-lg transition-all ${
                    priceFilter === "ALL" ? "bg-white text-slate-950 shadow-sm font-bold" : "text-slate-600"
                  }`}
                >
                  Tất cả
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPriceFilter("FREE");
                    setPage(0);
                  }}
                  className={`py-1.5 rounded-lg transition-all ${
                    priceFilter === "FREE" ? "bg-white text-slate-950 shadow-sm font-bold" : "text-slate-600"
                  }`}
                >
                  Miễn phí
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPriceFilter("PAID");
                    setPage(0);
                  }}
                  className={`py-1.5 rounded-lg transition-all ${
                    priceFilter === "PAID" ? "bg-white text-slate-950 shadow-sm font-bold" : "text-slate-600"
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
          <div className="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Tìm kiếm khóa học"
                placeholder="Tìm kiếm khóa học theo tên hoặc nội dung..."
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  setPage(0);
                }}
                className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 border border-slate-200/80 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => {
                    setKeyword("");
                    setPage(0);
                  }}
                  className="text-slate-400 hover:text-slate-700 p-0.5 absolute right-2.5 top-1/2 -translate-y-1/2"
                  aria-label="Xóa từ khóa"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Sort Select */}
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-xs text-slate-500 font-medium whitespace-nowrap">Sắp xếp:</span>
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as any);
                  setPage(0);
                }}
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
              Danh sách khóa học ({totalItems || courses.length})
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
          ) : error ? (
            <div role="alert" className="text-center py-16 bg-white rounded-3xl border border-rose-200 space-y-3 p-8">
              <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
              <p className="text-sm font-semibold text-rose-700">{error}</p>
              <button
                type="button"
                onClick={() => void fetchCourses()}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
              >
                Thử lại
              </button>
            </div>
          ) : courses.length > 0 ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {courses.map((course) => (
                  <CourseCard key={course.id} course={course} />
                ))}
              </div>
              {totalItems > pageSize && (
                <div className="flex items-center justify-between pt-2 text-xs text-slate-600">
                  <span>
                    Trang {page + 1} / {Math.max(1, Math.ceil(totalItems / pageSize))} ({totalItems} khóa học)
                  </span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                    >
                      Trước
                    </button>
                    <button
                      type="button"
                      disabled={(page + 1) * pageSize >= totalItems}
                      onClick={() => setPage((p) => p + 1)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40"
                    >
                      Sau
                    </button>
                  </div>
                </div>
              )}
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
