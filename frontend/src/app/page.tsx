"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, type Variants } from "framer-motion";
import { 
  Sparkles, 
  ArrowRight, 
  GraduationCap, 
  CheckCircle2,
  Terminal,
  Layers,
  Users,
  Compass,
  AlertCircle,
  PlayCircle,
  Star
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { Course, CourseCard } from "@/components/course/CourseCard";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring", stiffness: 350, damping: 25 },
  },
};

interface CategoryItem {
  id: number;
  name: string;
  slug: string;
  description?: string;
}

export default function HomePage() {
  const { user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [myEnrollments, setMyEnrollments] = useState<any[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [totalCourses, setTotalCourses] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"ALL" | number>("ALL");

  const fetchHomeData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [coursesRes, catRes] = await Promise.all([
        api.get("/services/course/api/courses?page=0&size=6"),
        api.get("/services/course/api/categories?page=0&size=20").catch(() => ({ data: [] })),
      ]);
      const list = Array.isArray(coursesRes.data) ? coursesRes.data : (coursesRes.data?.content || []);
      setCourses(list);
      const headerTotal = Number(coursesRes.headers?.["x-total-count"]);
      setTotalCourses(Number.isFinite(headerTotal) ? headerTotal : list.length);

      const catList = Array.isArray(catRes.data) ? catRes.data : (catRes.data?.content || []);
      setCategories(catList);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách khóa học."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchHomeData();
  }, [fetchHomeData]);

  useEffect(() => {
    if (!user) {
      setMyEnrollments([]);
      return;
    }
    api.get("/services/course/api/enrollments/my?page=0&size=3")
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : (res.data?.content || []);
        setMyEnrollments(list.filter((e: any) => e?.status !== "CANCELLED"));
      })
      .catch(() => setMyEnrollments([]));
  }, [user]);

  const filteredCourses = courses.filter((c) => {
    if (activeTab === "ALL") return true;
    return Number(c.categoryId) === Number(activeTab);
  });

  return (
    <div className="space-y-10 lg:space-y-14 pb-12">
      {/* Hero Section: Senior UI Split 50/50 Layout */}
      <section className="relative overflow-hidden pt-8 pb-10 lg:pt-12 lg:pb-14 border-b border-slate-200/70 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-indigo-100/60 via-slate-50 to-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
            
            {/* Left 7 cols: Value Proposition */}
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.5, ease: "easeOut" }}
              className="lg:col-span-7 space-y-6 text-left"
            >
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200/80 text-indigo-700 text-xs font-semibold tracking-wide">
                <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                <span>Học lập trình bài bản · Làm được dự án thật</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-slate-950 tracking-tight leading-[1.12]">
                Làm chủ kỹ năng lập trình{" "}
                <span className="text-indigo-600 underline decoration-indigo-200 underline-offset-8">
                  thực tế
                </span>{" "}
                để tự tin đi làm
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl font-normal">
                Lộ trình học từ cơ bản đến nâng cao qua các dự án thực tế. Video bài giảng dễ hiểu, lưu tiến độ tự động và kích hoạt khóa học ngay lập tức qua VietQR.
              </p>

              {/* CTAs */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                <Link
                  href="/courses"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-2xl font-bold text-white bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 active:scale-[0.97] shadow-lg shadow-indigo-600/25 transition-all text-sm min-h-[48px]"
                >
                  <Compass className="w-4 h-4" />
                  <span>Khám phá khóa học</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/login?tab=register"
                  className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl font-bold text-slate-700 bg-white hover:bg-slate-50 active:scale-[0.97] border border-slate-300 shadow-sm transition-all text-sm min-h-[46px]"
                >
                  <Users className="w-4 h-4 text-slate-500" />
                  <span>Đăng ký học viên</span>
                </Link>
              </div>

              {/* Trust Indicators */}
              <div className="pt-8 border-t border-slate-200/80 grid grid-cols-3 gap-6">
                <div>
                  <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight tabular-nums">
                    {totalCourses > 0 ? `${totalCourses}+` : "Thực chiến"}
                  </p>
                  <p className="text-xs text-slate-500 font-medium mt-1">Khóa học chất lượng</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-blue-600 tracking-tight tabular-nums">100%</p>
                  <p className="text-xs text-slate-500 font-medium mt-1">Dự án doanh nghiệp</p>
                </div>
                <div>
                  <p className="text-xl sm:text-2xl font-black text-emerald-600 tracking-tight tabular-nums">Instant</p>
                  <p className="text-xs text-slate-500 font-medium mt-1">Kích hoạt VietQR</p>
                </div>
              </div>
            </motion.div>

            {/* Right 5 cols: Learner Experience Preview Card */}
            <motion.div 
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.1, ease: "easeOut" }}
              className="lg:col-span-5"
            >
              <div className="bg-white rounded-3xl p-6 sm:p-7 border border-slate-200/90 shadow-xl shadow-indigo-950/5 space-y-5 relative overflow-hidden">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <PlayCircle className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-slate-900">Trải nghiệm học tập</p>
                      <p className="text-xs text-slate-500">Học mọi lúc, lưu tiến độ tự động</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200/80">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    <span>4.9/5</span>
                  </span>
                </div>

                <div className="space-y-3 text-xs sm:text-sm text-slate-700">
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900 text-xs">Video HD ngắn gọn, đi thẳng vào trọng tâm</p>
                      <p className="text-xs text-slate-500 mt-0.5">Kèm tài liệu PDF &amp; mã nguồn mẫu từng bài.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900 text-xs">Ghi chú ngay trên dòng thời gian video</p>
                      <p className="text-xs text-slate-500 mt-0.5">Dễ dàng ôn tập lại kiến thức quan trọng.</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3 p-3 rounded-2xl bg-slate-50 border border-slate-100">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold text-slate-900 text-xs">Thanh toán VietQR &amp; vào học sau 30 giây</p>
                      <p className="text-xs text-slate-500 mt-0.5">Tự động mở khóa ngay khi chuyển khoản xong.</p>
                    </div>
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-slate-600">Tỷ lệ học viên hoàn thành khóa học</span>
                    <span className="text-indigo-600 tabular-nums font-bold">85%</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-indigo-600 to-blue-500 rounded-full w-[85%]" />
                  </div>
                </div>
              </div>
            </motion.div>

          </div>
        </div>
      </section>

      {/* Continue Learning Strip for Logged-in Users */}
      {user && myEnrollments.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-indigo-50/70 border border-indigo-200/80 rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-black text-slate-900">Tiếp tục học</h2>
              <Link href="/my-courses" className="text-xs font-bold text-indigo-600 hover:text-indigo-800">
                Xem tất cả &rarr;
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {myEnrollments.map((item) => (
                <Link
                  key={item.id}
                  href={`/learning/${item.courseSlug || item.courseId}`}
                  className="bg-white rounded-2xl p-4 border border-slate-200/80 hover:border-indigo-300 shadow-sm transition-all flex flex-col justify-between gap-3"
                >
                  <p className="text-xs font-bold text-slate-900 line-clamp-2">
                    {item.courseTitle || `Khóa học #${item.courseId}`}
                  </p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-slate-500">
                      <span>Tiến độ</span>
                      <span className="font-bold text-indigo-600 tabular-nums">{item.progressPercent ?? 0}%</span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${Math.min(100, Math.max(0, item.progressPercent ?? 0))}%` }}
                      />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Featured Courses Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 uppercase tracking-wider mb-2">
              <GraduationCap className="w-4 h-4" />
              <span>Khóa học chất lượng cao</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Sẵn sàng cho công việc lập trình viên
            </h2>
          </div>

          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100/80 p-1 rounded-xl self-start sm:self-auto" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "ALL"}
              onClick={() => setActiveTab("ALL")}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                activeTab === "ALL" 
                  ? "bg-white text-slate-950 shadow-sm" 
                  : "text-slate-600 hover:text-slate-950"
              }`}
            >
              Tất cả
            </button>
            {categories.slice(0, 4).map((cat) => (
              <button
                key={cat.id}
                type="button"
                role="tab"
                aria-selected={activeTab === cat.id}
                onClick={() => setActiveTab(cat.id)}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  activeTab === cat.id
                    ? "bg-white text-slate-950 shadow-sm"
                    : "text-slate-600 hover:text-slate-950"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-5 border border-slate-200/80 animate-pulse space-y-4">
                <div className="aspect-video bg-slate-100 rounded-xl" />
                <div className="h-4 bg-slate-100 rounded w-3/4" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
                <div className="h-6 bg-slate-100 rounded w-1/3 pt-4" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div role="alert" className="text-center py-12 bg-white rounded-2xl border border-rose-200 space-y-3">
            <AlertCircle className="w-9 h-9 text-rose-500 mx-auto" />
            <p className="text-sm font-semibold text-rose-700">{error}</p>
            <button
              type="button"
              onClick={() => void fetchHomeData()}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
            >
              Thử lại
            </button>
          </div>
        ) : filteredCourses.length > 0 ? (
          <motion.div 
            variants={containerVariants}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {filteredCourses.map((course) => (
              <motion.div key={course.id} variants={itemVariants}>
                <CourseCard course={course} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <div className="text-center py-16 bg-white rounded-2xl border border-slate-200/80 space-y-3">
            <Layers className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">Chưa có khóa học nào trong danh mục này.</p>
            <Link href="/courses" className="text-xs text-blue-600 font-bold hover:underline">
              Xem tất cả khóa học &rarr;
            </Link>
          </div>
        )}

        <div className="text-center mt-12">
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-xs text-blue-600 bg-blue-50/80 hover:bg-blue-600 hover:text-white transition-all active:scale-[0.97]"
          >
            <span>Khám phá toàn bộ {totalCourses || courses.length} khóa học</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>

      {/* Feature Pillars: Bento Grid Anatomy */}
      <section className="bg-slate-950 text-white py-10 sm:py-12 rounded-3xl max-w-7xl mx-auto px-6 sm:px-10 my-6 border border-slate-800/80">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <div className="space-y-6 text-left">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold border border-blue-500/20">
              <CheckCircle2 className="w-4 h-4 text-blue-400" />
              <span>Tiêu chuẩn công nghệ doanh nghiệp</span>
            </div>
            <h2 className="text-3xl sm:text-4xl font-black tracking-tight leading-tight">
              Học lập trình qua dự án thực tế, không lý thuyết suông
            </h2>
            <p className="text-slate-400 text-sm sm:text-base leading-relaxed font-normal">
              Mỗi bài giảng đều đi kèm dự án thực tế, mã nguồn chuẩn Clean Architecture, bảo mật phân quyền RBAC và tối ưu cơ sở dữ liệu chuyên sâu.
            </p>
            <div className="space-y-3.5 pt-2 text-sm text-slate-300">
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span>Thanh toán VietQR quét mã xác nhận tự động vào học tức thì</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-blue-400 shrink-0" />
                <span>Theo dõi tiến độ chi tiết từng bài học và lưu giây dừng video</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
                <span>Đánh giá trung thực từ học viên đã thực sự đăng ký khóa học</span>
              </div>
            </div>
          </div>

          <div className="space-y-6 lg:pl-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold">
                  <Terminal className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-white">JHipster Microservices</h3>
                  <p className="text-xs text-slate-400">Gateway + UAA + Course + Next.js</p>
                </div>
              </div>
              <span className="text-xs text-emerald-400 font-bold bg-emerald-950 px-2.5 py-1 rounded-full border border-emerald-800">
                100% Production
              </span>
            </div>

            <div className="space-y-3 text-xs text-slate-400">
              <div className="flex justify-between items-center py-1.5 border-b border-slate-800/60">
                <span>Auth &amp; Gateway</span>
                <span className="text-slate-200 font-mono">OAuth2 UAA, JWT RS256, Zuul</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-slate-800/60">
                <span>Database Engine</span>
                <span className="text-slate-200 font-mono">MySQL 8.0, Liquibase Migrations</span>
              </div>
              <div className="flex justify-between items-center py-1.5 border-b border-slate-800/60">
                <span>Payment Gateway</span>
                <span className="text-blue-400 font-mono font-bold">PayOS VietQR Realtime</span>
              </div>
              <div className="flex justify-between items-center py-1.5">
                <span>Frontend Engine</span>
                <span className="text-slate-200 font-mono">Next.js App Router, Tailwind</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Browse by Category Section (Matches Codemy.html mockup) */}
      <section className="bg-slate-50 border-t border-b border-slate-200/80 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Duyệt theo danh mục đào tạo
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Lựa chọn lộ trình chuyên sâu phù hợp với định hướng nghề nghiệp của bạn.
              </p>
            </div>
            <Link
              href="/courses"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <span>Xem tất cả danh mục</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {(categories.length > 0
              ? categories.slice(0, 4).map((c) => ({
                  id: c.id,
                  name: c.name,
                  desc: c.description || `Lộ trình chuyên sâu về ${c.name}`,
                  href: `/courses?category=${c.id}`,
                }))
              : [
                  { id: 1, name: "Lập trình Web", desc: "HTML, CSS, JS & Frontend", href: "/courses" },
                  { id: 2, name: "Backend & Java", desc: "Spring Boot, REST API & Security", href: "/courses" },
                  { id: 3, name: "Cơ sở dữ liệu", desc: "MySQL, Index & Tối ưu hóa SQL", href: "/courses" },
                  { id: 4, name: "Kiến trúc hệ thống", desc: "Microservices & Clean Architecture", href: "/courses" },
                ]
            ).map((cat) => (
              <Link
                key={cat.id}
                href={cat.href}
                className="p-5 rounded-2xl border border-slate-200/80 hover:border-blue-300 transition-all duration-200 hover:-translate-y-1 hover:shadow-md flex flex-col justify-between space-y-2 bg-white"
              >
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-bold border mb-2 bg-blue-50 text-blue-700 border-blue-200/80">
                    {cat.name}
                  </span>
                  <p className="text-xs text-slate-500 line-clamp-2">
                    {cat.desc}
                  </p>
                </div>
                <span className="text-xs font-bold text-blue-600 flex items-center gap-1 pt-1">
                  Khám phá lộ trình &rarr;
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
