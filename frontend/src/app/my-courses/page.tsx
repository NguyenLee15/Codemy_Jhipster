"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  PlayCircle, 
  ArrowRight, 
  Award, 
  ChevronRight,
  AlertCircle,
  Compass,
  GraduationCap
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

interface EnrolledCourse {
  id: number;
  courseId: number;
  courseTitle: string;
  courseSlug: string;
  thumbnailUrl?: string;
  progressPercent: number;
  enrolledAt: string;
}

export default function MyCoursesPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [courses, setCourses] = useState<EnrolledCourse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"ALL" | "DOING" | "DONE">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 12;

  const fetchMyCourses = useCallback(async (pageIndex = page) => {
    setLoading(true);
    setError(null);
    try {
      const enrollRes = await api.get(`/services/course/api/enrollments/my?page=${pageIndex}&size=${pageSize}`);
      const rawList = Array.isArray(enrollRes.data) ? enrollRes.data : (enrollRes.data?.content || []);
      const enriched: EnrolledCourse[] = rawList
        .filter((e: any) => e?.status !== "CANCELLED")
        .map((e: any) => ({
          ...e,
          courseTitle: e.courseTitle || `Khóa học #${e.courseId}`,
          courseSlug: e.courseSlug || String(e.courseId),
          thumbnailUrl: e.thumbnailUrl || undefined,
          progressPercent: Number.isFinite(Number(e.progressPercent)) ? Number(e.progressPercent) : 0,
        }));
      setCourses(enriched);
      const rawHeader = enrollRes.headers?.["x-total-count"];
      const headerTotal = rawHeader != null && rawHeader !== "" ? Number(rawHeader) : NaN;
      setTotalItems(Number.isFinite(headerTotal) ? headerTotal : enriched.length);
    } catch (err) {
      setError(getErrorMessage(err, "Không thể tải danh sách khóa học của bạn."));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login?redirect=/my-courses");
      return;
    }
    if (user) {
      void fetchMyCourses(page);
    }
  }, [user, isLoading, router, page, fetchMyCourses]);

  if (isLoading || loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6 animate-pulse">
        <div className="h-10 w-64 rounded-xl bg-slate-200" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden h-80">
              <div className="aspect-video bg-slate-200" />
              <div className="p-5 space-y-3">
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-200" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const completedCount = courses.filter((c) => c.progressPercent >= 100).length;
  const filteredCourses = courses.filter((c) => {
    const matchTab = tab === "DOING" ? c.progressPercent < 100 : tab === "DONE" ? c.progressPercent >= 100 : true;
    const matchSearch = searchQuery.trim()
      ? c.courseTitle.toLowerCase().includes(searchQuery.trim().toLowerCase())
      : true;
    return matchTab && matchSearch;
  });
  const continueCourse = filteredCourses.find(
    (course) => course.progressPercent > 0 && course.progressPercent < 100
  );
  const gridCourses = continueCourse
    ? filteredCourses.filter((course) => course.id !== continueCourse.id)
    : filteredCourses;
  const clampedProgress = (progress: number) =>
    Number.isFinite(progress) ? Math.min(100, Math.max(0, progress)) : 0;
  const continueCourseProgress = continueCourse
    ? clampedProgress(continueCourse.progressPercent)
    : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header & Breadcrumb */}
      <div className="space-y-2 border-b border-slate-200/80 pb-6">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Link href="/" className="hover:text-slate-900 transition-colors">Trang chủ</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-indigo-600 font-bold">Khóa học của tôi</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
              Khóa học đã đăng ký
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              {courses.length} khóa học đã mua · {completedCount} đã hoàn thành
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-indigo-600 bg-indigo-50/80 hover:bg-indigo-600 hover:text-white rounded-xl transition-all active:scale-[0.97] self-start sm:self-auto"
          >
            <Compass className="w-4 h-4" />
            <span>Khám phá thêm khóa học</span>
          </Link>
        </div>

        {/* Filter Tabs & Search */}
        {courses.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4">
            <div className="flex items-center gap-2" role="tablist">
              {[
                { id: "ALL", label: "Tất cả", count: courses.length },
                { id: "DOING", label: "Đang học", count: courses.length - completedCount },
                { id: "DONE", label: "Đã hoàn thành", count: completedCount },
              ].map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setTab(t.id as any)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                      active
                        ? "bg-indigo-50 text-indigo-700 border-indigo-600 shadow-sm font-bold"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span>{t.label}</span>
                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      active ? "bg-indigo-200/70 text-indigo-800" : "bg-slate-100 text-slate-500"
                    }`}>
                      {t.count}
                    </span>
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              aria-label="Tìm kiếm khóa học của tôi"
              placeholder="Tìm nhanh khóa học..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-64 px-3.5 py-1.5 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
        )}
      </div>

      {error ? (
        <div role="alert" className="text-center py-16 bg-white rounded-3xl border border-rose-200 p-8 space-y-4 max-w-md mx-auto shadow-sm">
          <AlertCircle className="w-10 h-10 text-rose-500 mx-auto" />
          <p className="text-sm font-semibold text-rose-700">{error}</p>
          <button
            type="button"
            onClick={() => void fetchMyCourses(page)}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold"
          >
            Thử lại
          </button>
        </div>
      ) : filteredCourses.length > 0 ? (
        <div className="space-y-6">
        {continueCourse && (
          <section className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-sm sm:flex">
            <Link
              href={`/learning/${continueCourse.courseSlug}`}
              className="group relative block aspect-video bg-slate-100 sm:aspect-auto sm:w-2/5 sm:shrink-0"
              aria-label={`Tiếp tục học ${continueCourse.courseTitle}`}
            >
              <img
                src={continueCourse.thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800"}
                alt={continueCourse.courseTitle}
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
              />
              <div className="absolute inset-0 flex items-center justify-center bg-slate-950/20 transition-colors group-hover:bg-slate-950/40">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white/90 text-indigo-600 shadow-lg">
                  <PlayCircle className="h-6 w-6 fill-indigo-600 text-white" />
                </div>
              </div>
            </Link>
            <div className="flex min-w-0 flex-1 flex-col justify-center gap-5 p-5 sm:p-8">
              <div className="space-y-2">
                <p className="text-sm font-semibold text-indigo-600">Tiếp tục học</p>
                <h2 className="text-xl font-bold leading-snug text-slate-900 sm:text-2xl">
                  {continueCourse.courseTitle}
                </h2>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-500">Tiến độ bài học</span>
                  <span className="font-bold tabular-nums text-slate-900">
                    {Math.round(continueCourseProgress)}%
                  </span>
                </div>
                <div
                  className="h-2 w-full overflow-hidden rounded-full bg-slate-100"
                  role="progressbar"
                  aria-valuenow={Math.round(continueCourseProgress)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`Tiến độ ${continueCourse.courseTitle}`}
                >
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                    style={{ width: `${continueCourseProgress}%` }}
                  />
                </div>
              </div>
              <Link
                href={`/learning/${continueCourse.courseSlug}`}
                className="inline-flex min-h-11 items-center justify-center gap-2 self-start rounded-xl bg-indigo-600 px-5 py-3 text-xs font-bold text-white transition-colors hover:bg-indigo-700 active:scale-[0.97]"
              >
                <span>Tiếp tục học</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </section>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {gridCourses.map((item) => {
            const progress = clampedProgress(item.progressPercent);
            const isCompleted = progress >= 100;
            const isZero = progress === 0;
            const ctaText = isCompleted 
              ? "Xem lại khóa học" 
              : isZero 
                ? "Bắt đầu học" 
                : "Tiếp tục học";

            return (
              <div
                key={item.id}
                className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl hover:shadow-slate-900/5 hover:border-indigo-300/80 transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  {/* Thumbnail Aspect 16:9 */}
                  <Link 
                    href={`/learning/${item.courseSlug}`}
                    className="relative aspect-video bg-slate-100 overflow-hidden block group"
                  >
                    <img
                      src={item.thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800"}
                      alt={item.courseTitle}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-slate-950/20 group-hover:bg-slate-950/40 transition-colors flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-white/90 text-indigo-600 flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform">
                        <PlayCircle className="w-6 h-6 fill-indigo-600 text-white" />
                      </div>
                    </div>
                    {isCompleted && (
                      <div className="absolute top-3 right-3 bg-emerald-600 text-white text-[11px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 shadow-md">
                        <Award className="w-3.5 h-3.5" />
                        <span>Đã hoàn thành</span>
                      </div>
                    )}
                  </Link>

                  <div className="p-5 space-y-4">
                    <Link href={`/learning/${item.courseSlug}`}>
                      <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-2 hover:text-indigo-600 transition-colors">
                        {item.courseTitle}
                      </h3>
                    </Link>

                    {/* Progress Bar */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400 font-medium">Tiến độ bài học</span>
                        <span className="font-bold text-slate-900 tabular-nums">
                          {Math.round(progress)}%
                        </span>
                      </div>
                      <div
                        className="w-full h-2 bg-slate-100 rounded-full overflow-hidden"
                        role="progressbar"
                        aria-valuenow={Math.round(progress)}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`Tiến độ ${item.courseTitle}`}
                      >
                        <div
                          className={`h-full transition-all duration-500 rounded-full ${
                            isCompleted ? "bg-emerald-500" : "bg-indigo-600"
                          }`}
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Footer Action */}
                <div className="p-5 pt-0">
                  <Link
                    href={`/learning/${item.courseSlug}`}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 active:scale-[0.97] ${
                      isCompleted 
                        ? "bg-slate-100 text-slate-700 hover:bg-slate-200" 
                        : "bg-indigo-50/80 hover:bg-indigo-600 hover:text-white text-indigo-700"
                    }`}
                  >
                    <span>{ctaText}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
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
        <div className="text-center py-24 bg-white rounded-3xl border border-slate-200/80 p-8 space-y-4 max-w-md mx-auto shadow-sm">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <GraduationCap className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              {tab === "ALL" 
                ? "Bạn chưa đăng ký khóa học nào" 
                : tab === "DOING" 
                  ? "Không có khóa học nào đang học dở" 
                  : "Chưa có khóa học nào hoàn thành"}
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Hãy khám phá kho khóa học thực chiến của Codemy để bắt đầu tích lũy kiến thức ngay hôm nay.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-indigo-700 transition-all active:scale-[0.97]"
          >
            <span>Khám phá khóa học ngay</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

    </div>
  );
}
