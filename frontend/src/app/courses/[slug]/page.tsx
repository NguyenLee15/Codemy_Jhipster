"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  Star, 
  User, 
  CheckCircle, 
  Play, 
  Lock, 
  ChevronDown, 
  ChevronUp,
  AlertCircle, 
  Clock, 
  BookOpen, 
  ChevronRight, 
  Sparkles, 
  Zap,
  Award,
  Smartphone,
  MessageCircle,
  FileCode,
  ShieldCheck,
  Share2,
  Heart,
  X,
  Flame,
  ShoppingCart
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { formatVND, formatDuration } from "@/lib/utils";
import { toast } from "sonner";

interface Lesson {
  id: number;
  title: string;
  durationSeconds: number;
  freePreview?: boolean;
  isFreePreview?: boolean;
  videoUrl?: string;
}

interface Section {
  id: number;
  title: string;
  orderIndex: number;
  lessons: Lesson[];
}

interface Review {
  id: number;
  userName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const LEVEL_MAP: Record<string, { label: string; badgeClass: string }> = {
  BEGINNER: { label: "Cơ bản cho người mới", badgeClass: "bg-emerald-500/20 text-emerald-300 border-emerald-400/30" },
  INTERMEDIATE: { label: "Trung cấp & Thực chiến", badgeClass: "bg-blue-500/20 text-blue-300 border-blue-400/30" },
  ADVANCED: { label: "Nâng cao & Kiến trúc", badgeClass: "bg-purple-500/20 text-purple-300 border-purple-400/30" },
  ALL_LEVELS: { label: "Mọi cấp độ", badgeClass: "bg-slate-500/20 text-slate-300 border-slate-400/30" },
};

function getYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  if (match && match[1]) {
    return `https://www.youtube-nocookie.com/embed/${match[1]}?autoplay=1&enablejsapi=1&rel=0`;
  }
  return null;
}

const DEFAULT_YOUTUBE_PREVIEW = "https://www.youtube.com/watch?v=wm5gMKuwSYk";
const DEFAULT_FALLBACK_MP4 = "https://vjs.zencdn.net/v/oceans.mp4";

export default function CourseDetailPage() {
  const params = useParams();
  const slug = params.slug as string;
  const router = useRouter();
  const { user } = useAuth();
  const { addItem, isInCart } = useCart();

  const [course, setCourse] = useState<any>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [enrollError, setEnrollError] = useState<string | null>(null);
  const [openSections, setOpenSections] = useState<Record<number, boolean>>({});
  const [previewModal, setPreviewModal] = useState<{
    isOpen: boolean;
    videoUrl: string;
    title: string;
  } | null>(null);

  // Countdown Timer cho khuyến mãi Flash Sale
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    isExpired: boolean;
  } | null>(null);

  useEffect(() => {
    if (!course?.promotionEndAt) {
      setTimeLeft(null);
      return;
    }

    const updateCountdown = () => {
      const targetTime = new Date(course.promotionEndAt).getTime();
      const now = Date.now();
      const diff = targetTime - now;

      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true });
        return false;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);

      setTimeLeft({ days, hours, minutes, seconds, isExpired: false });
      return true;
    };

    if (!updateCountdown()) return;
    const timer = setInterval(() => {
      if (!updateCountdown()) {
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [course?.promotionEndAt]);

  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function loadData() {
      try {
        let c: any = null;
        if (/^\d+$/.test(slug)) {
          const res = await api.get(`/services/course/api/courses/${slug}`, { signal: controller.signal });
          c = res.data;
        } else {
          const res = await api.get(`/services/course/api/courses/slug/${encodeURIComponent(slug)}`, { signal: controller.signal });
          c = res.data;
        }
        if (!c) {
          throw new Error("Course not found");
        }
        if (!cancelled) {
          setCourse(c);
        }

        if (c.id) {
          const [secResult, revResult] = await Promise.allSettled([
            api.get(`/services/course/api/courses/${c.id}/sections?page=0&size=100`, { signal: controller.signal }),
            api.get(`/services/course/api/courses/${c.id}/reviews?page=0&size=50`, { signal: controller.signal }),
          ]);

          if (!cancelled && secResult.status === "fulfilled") {
            const rawSections = Array.isArray(secResult.value.data)
              ? secResult.value.data
              : (secResult.value.data?.content || []);
            const secs = await Promise.all(
              rawSections.map(async (sec: any) => {
                const lessonRes = await api
                  .get(`/services/course/api/sections/${sec.id}/lessons?page=0&size=100`, { signal: controller.signal })
                  .catch(() => ({ data: [] }));
                const lessons = Array.isArray(lessonRes.data) ? lessonRes.data : (lessonRes.data?.content || []);
                return { ...sec, lessons };
              })
            );
            if (!cancelled) {
              setSections(secs);
              if (secs.length > 0) {
                setOpenSections({ [secs[0].id]: true });
              }
            }
          }

          if (!cancelled && revResult.status === "fulfilled") {
            setReviews(Array.isArray(revResult.value.data) ? revResult.value.data : (revResult.value.data?.content || []));
          }
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error("Lỗi tải chi tiết khóa học:", err);
          toast.error(getErrorMessage(err, "Không tìm thấy khóa học này"));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    loadData();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [slug]);

  useEffect(() => {
    if (!course?.id || !user) {
      setIsEnrolled(false);
      return;
    }
    let cancelled = false;
    api.get("/services/course/api/enrollments/my?page=0&size=100")
      .then((res) => {
        if (cancelled) return;
        const enrolledList = Array.isArray(res.data) ? res.data : (res.data?.content || []);
        setIsEnrolled(enrolledList.some((e: any) => e.courseId === course.id));
      })
      .catch(() => {
        if (!cancelled) setIsEnrolled(false);
      });
    return () => {
      cancelled = true;
    };
  }, [course?.id, user]);

  const toggleSection = (id: number) => {
    setOpenSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const expandAllSections = () => {
    const allOpen: Record<number, boolean> = {};
    sections.forEach(s => {
      allOpen[s.id] = true;
    });
    setOpenSections(allOpen);
  };

  const collapseAllSections = () => {
    setOpenSections({});
  };

  const isLessonPreviewable = (lesson: Lesson) => {
    return Boolean(lesson.freePreview ?? lesson.isFreePreview);
  };

  const resolveWorkingUrl = (url?: string) => {
    if (
      !url ||
      url.includes("BigBuckBunny.mp4") ||
      url.includes("commondatastorage.googleapis.com") ||
      url.includes("demo-video")
    ) {
      return DEFAULT_YOUTUBE_PREVIEW;
    }
    return url;
  };

  const handleOpenPreview = (specificLesson?: Lesson) => {
    if (specificLesson && specificLesson.videoUrl) {
      setPreviewModal({
        isOpen: true,
        videoUrl: resolveWorkingUrl(specificLesson.videoUrl),
        title: specificLesson.title || "Xem trước bài học",
      });
      return;
    }

    // 1. Tìm bài học được đánh dấu học thử (freePreview)
    const preview = sections
      .flatMap(s => s.lessons || [])
      .find(l => isLessonPreviewable(l) && l.videoUrl);

    if (preview && preview.videoUrl) {
      setPreviewModal({
        isOpen: true,
        videoUrl: resolveWorkingUrl(preview.videoUrl),
        title: preview.title || "Video học thử khóa học",
      });
      return;
    }

    // 2. Fallback: Nếu không có bài nào gắn cờ freePreview, tìm bài học đầu tiên có video
    const firstWithVideo = sections
      .flatMap(s => s.lessons || [])
      .find(l => l.videoUrl);

    if (firstWithVideo && firstWithVideo.videoUrl) {
      setPreviewModal({
        isOpen: true,
        videoUrl: resolveWorkingUrl(firstWithVideo.videoUrl),
        title: firstWithVideo.title || "Video giới thiệu khóa học",
      });
      return;
    }

    // 3. Fallback mặc định phát video YouTube demo lập trình Full HD
    setPreviewModal({
      isOpen: true,
      videoUrl: DEFAULT_YOUTUBE_PREVIEW,
      title: course?.title || "Video giới thiệu khóa học",
    });
  };


  const handleEnrollOrBuy = async () => {
    if (!user) {
      toast.info("Vui lòng đăng nhập để đăng ký khóa học");
      router.push(`/login?redirect=/courses/${slug}`);
      return;
    }

    if (isEnrolled) {
      router.push(`/learning/${course.slug}`);
      return;
    }

    setPurchasing(true);
    setEnrollError(null);
    try {
      const orderRes = await api.post("/services/course/api/orders", {
        courseIds: [course.id]
      });
      const order = orderRes.data;
      router.push(`/checkout/${order.orderCode}`);
    } catch (err: any) {
      console.error("Lỗi tạo đơn hàng:", err);
      const msg = getErrorMessage(err);
      setEnrollError(msg);
      toast.error(msg);
    } finally {
      setPurchasing(false);
    }
  };

  const handleShare = () => {
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href);
      toast.success("Đã sao chép liên kết khóa học vào bộ nhớ tạm!");
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8 animate-pulse">
        <div className="h-56 rounded-3xl bg-slate-200" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 space-y-4">
            <div className="h-40 rounded-3xl bg-slate-200" />
            <div className="h-64 rounded-3xl bg-slate-200" />
          </div>
          <div className="lg:col-span-4 h-80 rounded-3xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-28 text-center space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Không tìm thấy khóa học</h2>
        <Link href="/courses" className="text-xs font-bold text-indigo-600 hover:underline">
          &larr; Quay lại danh sách khóa học
        </Link>
      </div>
    );
  }

  const totalLessons = sections.reduce((acc, s) => acc + (s.lessons?.length || 0), 0);
  const levelInfo = LEVEL_MAP[course.level] || {
    label: course.level,
    badgeClass: "bg-slate-500/20 text-slate-300 border-slate-400/30",
  };
  const isFree = course.price === 0;

  return (
    <div className="min-h-screen bg-slate-50/60 pb-12">
      
      {/* 1. Cinema Hero Header */}
      <section className="bg-slate-950 text-white pt-6 pb-10 lg:pb-12 border-b border-slate-800 relative overflow-hidden">
        {/* Glow ambient background effects */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          
          {/* Breadcrumb */}
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-400 mb-6">
            <Link href="/" className="hover:text-white transition-colors">Trang chủ</Link>
            <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <Link href="/courses" className="hover:text-white transition-colors">Khóa học</Link>
            {course.categoryName && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                <span className="text-slate-300">{course.categoryName}</span>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span className="text-blue-400 font-semibold">{course.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            
            {/* Left 8 cols: Course Headline & Meta */}
            <div className="lg:col-span-8 space-y-5">
              
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold tracking-wide ${levelInfo.badgeClass}`}>
                  {levelInfo.label}
                </span>
                {course.categoryName && (
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-slate-300 border border-slate-800 text-xs font-medium">
                    {course.categoryName}
                  </span>
                )}
                <span className="text-slate-500">·</span>
                <span className="text-slate-300 flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-blue-400" /> {totalLessons} bài học
                </span>
                <span className="text-slate-500">·</span>
                <span className="text-slate-300 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> {formatDuration(course.totalDurationSeconds)}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black tracking-tight leading-tight text-white">
                {course.title}
              </h1>

              {course.subtitle && (
                <p className="text-slate-300 text-sm sm:text-base leading-relaxed max-w-3xl font-normal">
                  {course.subtitle}
                </p>
              )}

              {/* Social Proof & Instructor */}
              <div className="flex flex-wrap items-center gap-6 pt-3 text-xs text-slate-300 border-t border-slate-800/80">
                <div className="flex items-center gap-1.5 text-amber-400 font-bold">
                  <Star className="w-4 h-4 fill-amber-400" />
                  <span className="tabular-nums text-sm">
                    {(course.totalReviews || 0) > 0 && course.averageRating != null
                      ? Number(course.averageRating).toFixed(1)
                      : "Mới"}
                  </span>
                  <span className="text-slate-400 font-normal">
                    {(course.totalReviews || 0) > 0
                      ? `(${course.totalReviews} học viên đánh giá)`
                      : "(Chưa có đánh giá)"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-300">
                  <User className="w-4 h-4 text-blue-400" />
                  <span>Giảng viên: <strong className="text-white font-semibold">{course.instructorName || "Codemy Senior Instructor"}</strong></span>
                </div>
                <div className="flex items-center gap-1.5 text-slate-400">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>Cam kết chất lượng thực chiến</span>
                </div>
              </div>

            </div>

            {/* Right 4 cols: Placeholder space in Hero for Desktop (Card floats over from body) */}
            <div className="hidden lg:block lg:col-span-4" />

          </div>
        </div>
      </section>

      {/* 2. Main Content & Floating Sticky Sidebar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          
          {/* LEFT COLUMN: 8 Columns of Detailed Content */}
          <div className="lg:col-span-8 space-y-8">
            
            {/* What you will learn Section */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-emerald-500" />
                Bạn sẽ học được gì trong khóa học này?
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs text-slate-700">
                {[
                  "Nắm vững kiến thức cốt lõi và tư duy lập trình chuyên sâu",
                  "Xây dựng dự án thực chiến chuẩn mô hình kiến trúc doanh nghiệp",
                  "Cơ chế bảo mật xác thực người dùng tối ưu hóa hiệu năng",
                  "Tổ chức mã nguồn theo Clean Architecture, dễ dàng mở rộng và bảo trì",
                  "Kỹ thuật tối ưu hóa truy vấn cơ sở dữ liệu và xử lý tải cao",
                  "Quy trình triển khai tự động hóa CI/CD và đóng gói container sản phẩm"
                ].map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 py-2 px-1">
                    <CheckCircle className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span className="leading-relaxed font-medium">{item}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Curriculum Accordion */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                    Giáo trình đào tạo chi tiết
                  </h2>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {sections.length} chương · {totalLessons} bài học · Tổng thời lượng {formatDuration(course.totalDurationSeconds)}
                  </p>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    onClick={expandAllSections}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-600 transition-colors"
                  >
                    Mở rộng tất cả
                  </button>
                  <button
                    onClick={collapseAllSections}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 font-semibold text-slate-600 transition-colors"
                  >
                    Thu gọn
                  </button>
                </div>
              </div>

              <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
                {sections.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 italic text-center">Giáo trình bài học đang được cập nhật.</p>
                ) : (
                  sections.map((section, idx) => {
                    const isOpen = !!openSections[section.id];
                    return (
                      <div key={section.id} className="py-1">
                        <button
                          onClick={() => toggleSection(section.id)}
                          className="w-full flex items-center justify-between py-3.5 px-2 sm:px-3 hover:bg-slate-50 rounded-xl text-left transition-colors font-medium text-xs sm:text-sm text-slate-800"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 pr-2">
                            <span className="font-bold text-blue-600 shrink-0">Chương {idx + 1}:</span>
                            <span className="truncate font-semibold text-slate-900">{section.title}</span>
                          </div>
                          <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
                            <span>{section.lessons?.length || 0} bài</span>
                            {isOpen ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
                          </div>
                        </button>

                        {isOpen && (
                          <div className="divide-y divide-slate-50 pl-3 sm:pl-5 pr-1 py-1 space-y-0.5">
                            {section.lessons?.map((lesson) => {
                              const canPreview = isLessonPreviewable(lesson);
                              const canAccess = canPreview || isEnrolled;

                              return (
                                <div
                                  key={lesson.id}
                                  className="py-2.5 px-3 flex items-center justify-between text-xs hover:bg-slate-50/80 rounded-lg transition-colors"
                                >
                                  <div className="flex items-center gap-3 min-w-0 pr-3">
                                    {canAccess ? (
                                      <button
                                        type="button"
                                        onClick={() => {
                                          if (canPreview) handleOpenPreview(lesson);
                                          else if (isEnrolled) router.push(`/learning/${course.slug}`);
                                        }}
                                        className="p-1 rounded-full text-blue-600 hover:bg-blue-50 transition-colors"
                                        title={canPreview ? "Xem video học thử" : "Vào học"}
                                      >
                                        <Play className="w-3.5 h-3.5 fill-blue-600" />
                                      </button>
                                    ) : (
                                      <Lock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                    )}
                                    <span className="font-medium text-slate-700 truncate">{lesson.title}</span>
                                    {canPreview && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenPreview(lesson)}
                                        className="px-2.5 py-0.5 text-xs bg-emerald-50 text-emerald-700 rounded-full font-bold border border-emerald-200/60 shrink-0 hover:bg-emerald-100 transition-colors cursor-pointer"
                                      >
                                        Học thử
                                      </button>
                                    )}
                                  </div>
                                  <span className="text-slate-500 font-mono text-xs shrink-0 tabular-nums">
                                    {formatDuration(lesson.durationSeconds)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Course Requirements */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <FileCode className="w-5 h-5 text-blue-600" />
                Yêu cầu khi tham gia khóa học
              </h2>
              <ul className="space-y-2.5 text-xs text-slate-600">
                <li className="flex items-center gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                  <span>Máy tính (Windows, macOS hoặc Linux) có kết nối mạng Internet ổn định.</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                  <span>Kiến thức cơ bản về lập trình (hoặc tinh thần học hỏi từ đầu, khóa học có lộ trình từ dễ đến nâng cao).</span>
                </li>
                <li className="flex items-center gap-2.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 shrink-0" />
                  <span>Ý thức chủ động thực hành code trực tiếp sau mỗi bài giảng video.</span>
                </li>
              </ul>
            </div>

            {/* Description Card */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-blue-600" />
                Mô tả chi tiết khóa học
              </h2>
              <div className="text-xs sm:text-sm text-slate-600 leading-relaxed whitespace-pre-line">
                {course.description || "Nội dung khóa học đang được cập nhật chi tiết."}
              </div>
            </div>

            {/* Instructor Profile Card */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-4">
              <h2 className="text-lg font-bold text-slate-900 tracking-tight">Thông tin giảng viên</h2>
              <div className="flex flex-col sm:flex-row items-start gap-5 pt-1">
                <div className="w-16 h-16 rounded-2xl bg-blue-100 text-blue-700 font-black text-xl flex items-center justify-center shrink-0 shadow-inner">
                  {course.instructorName ? course.instructorName.charAt(0).toUpperCase() : "C"}
                </div>
                <div className="space-y-2 text-xs">
                  <h3 className="text-base font-bold text-slate-900">{course.instructorName || "Codemy Senior Instructor"}</h3>
                  <p className="text-blue-600 font-semibold">Chuyên gia Kỹ thuật Phần mềm & Đào tạo Công nghệ</p>
                  <p className="text-slate-600 leading-relaxed text-xs sm:text-sm max-w-[60ch]">
                    Hơn 8 năm kinh nghiệm thực chiến phát triển các hệ thống chịu tải cao, microservices và ứng dụng web quy mô lớn. Cam kết đồng hành và giải đáp mọi khúc mắc kỹ thuật của học viên trong suốt quá trình theo học.
                  </p>
                  <div className="flex items-center gap-4 pt-1 text-slate-500 font-medium">
                    <span className="flex items-center gap-1 text-amber-500 font-bold">
                      <Star className="w-3.5 h-3.5 fill-amber-400" /> 4.9 Đánh giá
                    </span>
                    <span>·</span>
                    <span>10.000+ Học viên</span>
                    <span>·</span>
                    <span>5 Khóa học</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Reviews Section */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm space-y-6">
              <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 tracking-tight">Đánh giá từ học viên</h2>
                  <div className="flex items-center gap-2 text-amber-500 font-bold text-xs mt-1">
                    <Star className="w-4 h-4 fill-amber-400" />
                    <span className="tabular-nums text-slate-900 text-sm">{Number(course.averageRating || 5.0).toFixed(1)} / 5.0</span>
                    <span className="text-slate-400 font-normal">({reviews.length} đánh giá thực tế)</span>
                  </div>
                </div>
              </div>

              {reviews.length > 0 ? (
                <div className="divide-y divide-slate-100">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="py-4 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-slate-100 text-slate-600 font-bold flex items-center justify-center text-xs">
                            {rev.userName ? rev.userName.charAt(0).toUpperCase() : "U"}
                          </div>
                          <div>
                            <span className="font-bold text-slate-900 block">{rev.userName}</span>
                            <span className="text-xs text-emerald-600 font-semibold">Đã mua khóa học</span>
                          </div>
                        </div>
                        <div className="flex items-center text-amber-400">
                          {Array.from({ length: 5 }).map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3.5 h-3.5 ${i < rev.rating ? "fill-amber-400" : "text-slate-200"}`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed pl-9">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 py-4 italic text-center">
                  Chưa có đánh giá nào cho khóa học này. Hãy là người đầu tiên trải nghiệm!
                </p>
              )}
            </div>

          </div>

          {/* RIGHT COLUMN: 4 Columns Floating Sticky Purchase Sidebar */}
          <div className="lg:col-span-4 lg:-mt-48 relative z-20">
            <div className="sticky top-24 space-y-5">
              
              {/* Main Card */}
              <div className="bg-white text-slate-900 p-6 rounded-3xl border border-slate-200 shadow-xl space-y-5">
                
                {/* Thumbnail Preview with Play button */}
                <div 
                  onClick={() => handleOpenPreview()}
                  className="aspect-video rounded-2xl overflow-hidden bg-slate-900 relative group cursor-pointer"
                  title="Nhấn để xem trước khóa học"
                >
                  <img
                    src={course.thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800"}
                    alt={course.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-slate-950/30 group-hover:bg-slate-950/50 transition-colors flex items-center justify-center">
                    <div className="w-14 h-14 rounded-full bg-white/95 text-blue-600 flex items-center justify-center shadow-md">
                      <Play className="w-6 h-6 fill-blue-600 ml-0.5" />
                    </div>
                  </div>
                  <div className="absolute bottom-2.5 left-2.5 bg-slate-950/80 backdrop-blur-xs text-white text-xs font-semibold px-2.5 py-1 rounded-lg flex items-center gap-1.5">
                    <Play className="w-3 h-3 fill-white" />
                    <span>Xem trước khóa học</span>
                  </div>
                </div>

                {/* Price Display */}
                {(() => {
                  const hasActivePromo = Boolean(course.salePrice && course.salePrice < course.price && !timeLeft?.isExpired);
                  return (
                    <div className="space-y-1">
                      <span className="text-xs uppercase tracking-wider text-slate-500 font-semibold block">Học phí trọn gói</span>
                      <div className="flex items-baseline gap-3">
                        <span className={`text-3xl font-black tracking-tight tabular-nums ${isFree ? "text-emerald-600" : "text-slate-950"}`}>
                          {isFree
                            ? "Miễn phí"
                            : hasActivePromo
                            ? formatVND(course.salePrice)
                            : formatVND(course.price)}
                        </span>
                        {hasActivePromo && (
                          <span className="text-sm text-slate-400 line-through tabular-nums">
                            {formatVND(course.price)}
                          </span>
                        )}
                        {hasActivePromo && course.discountPercent && Number(course.discountPercent) > 0 && (
                          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
                            -{course.discountPercent}%
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })()}

                {/* Flash Sale Countdown Timer Box */}
                {course.salePrice && course.salePrice < course.price && timeLeft && !timeLeft.isExpired && (
                  <div className="bg-gradient-to-br from-rose-50 via-amber-50/70 to-orange-50 border border-rose-200/90 rounded-2xl p-3.5 space-y-2.5 shadow-xs">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 font-bold text-rose-600">
                        <Flame className="w-4 h-4 fill-rose-500 text-rose-500 inline-block" />
                        <span className="uppercase tracking-wider text-xs">Ưu đãi kết thúc sau</span>
                      </div>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-rose-600 text-white">
                        GIẢM {course.discountPercent}%
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 text-center">
                      <div className="bg-white/90 backdrop-blur-xs rounded-xl py-1.5 border border-rose-100">
                        <span className="block font-black text-rose-700 text-base tabular-nums">
                          {String(timeLeft.days).padStart(2, "0")}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 uppercase">Ngày</span>
                      </div>
                      <div className="bg-white/90 backdrop-blur-xs rounded-xl py-1.5 border border-rose-100">
                        <span className="block font-black text-rose-700 text-base tabular-nums">
                          {String(timeLeft.hours).padStart(2, "0")}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 uppercase">Giờ</span>
                      </div>
                      <div className="bg-white/90 backdrop-blur-xs rounded-xl py-1.5 border border-rose-100">
                        <span className="block font-black text-rose-700 text-base tabular-nums">
                          {String(timeLeft.minutes).padStart(2, "0")}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 uppercase">Phút</span>
                      </div>
                      <div className="bg-white/90 backdrop-blur-xs rounded-xl py-1.5 border border-rose-100">
                        <span className="block font-black text-rose-700 text-base tabular-nums">
                          {String(timeLeft.seconds).padStart(2, "0")}
                        </span>
                        <span className="text-[10px] font-semibold text-slate-500 uppercase">Giây</span>
                      </div>
                    </div>
                  </div>
                )}

                {enrollError && (
                  <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <span>{enrollError}</span>
                  </div>
                )}

                {/* CTA Action Button */}
                {isEnrolled ? (
                  <button
                    onClick={() => router.push(`/learning/${course.slug}`)}
                    className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] text-white font-bold rounded-xl shadow-md shadow-emerald-600/20 transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    <Play className="w-4 h-4 fill-white" />
                    <span>Bạn đã sở hữu - Vào học ngay</span>
                  </button>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      onClick={handleEnrollOrBuy}
                      disabled={purchasing}
                      className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 active:scale-[0.98] text-white font-bold rounded-xl shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 text-sm"
                    >
                      <Zap className="w-4 h-4 fill-white text-white" />
                      <span>{purchasing ? "Đang xử lý đơn..." : isFree ? "Đăng ký học miễn phí" : "Đăng ký học ngay (VietQR)"}</span>
                    </button>
                    {!isFree && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isInCart(course.id)) {
                            router.push("/cart");
                          } else {
                            addItem({
                              id: course.id,
                              title: course.title,
                              slug: course.slug,
                              price: course.price,
                              salePrice: course.salePrice,
                              thumbnailUrl: course.thumbnailUrl,
                              instructorName: course.instructorName,
                            });
                          }
                        }}
                        className="w-full py-3 px-4 bg-white hover:bg-slate-50 text-slate-800 font-bold rounded-xl border border-slate-200 transition-all flex items-center justify-center gap-2 text-xs"
                      >
                        <ShoppingCart className="w-4 h-4 text-indigo-600" />
                        <span>{isInCart(course.id) ? "Xem trong giỏ hàng" : "Thêm vào giỏ hàng"}</span>
                      </button>
                    )}
                  </div>
                )}

                <div className="text-center">
                  <span className="text-xs text-slate-500">Cam kết hoàn tiền trong 7 ngày nếu không hài lòng</span>
                </div>

                {/* Course Inclusions List */}
                <div className="pt-4 border-t border-slate-100 space-y-3 text-xs text-slate-700 font-medium">
                  <h3 className="font-bold text-slate-900 text-xs uppercase tracking-wider">Khóa học này bao gồm:</h3>
                  
                  <div className="flex items-center gap-3 text-slate-600">
                    <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>{formatDuration(course.totalDurationSeconds)} video bài giảng chi tiết</span>
                  </div>

                  <div className="flex items-center gap-3 text-slate-600">
                    <BookOpen className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>{totalLessons} bài học chuyên sâu ({sections.length} chương)</span>
                  </div>

                  <div className="flex items-center gap-3 text-slate-600">
                    <Smartphone className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Truy cập học tập trọn đời trên máy tính & di động</span>
                  </div>

                  <div className="flex items-center gap-3 text-slate-600">
                    <MessageCircle className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Tham gia nhóm thảo luận, hỏi đáp trực tiếp cùng giảng viên</span>
                  </div>

                  <div className="flex items-center gap-3 text-slate-600">
                    <Award className="w-4 h-4 text-blue-600 shrink-0" />
                    <span>Cấp chứng nhận hoàn thành khóa học Codemy</span>
                  </div>
                </div>

                {/* Secondary Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <button
                    onClick={handleShare}
                    className="flex items-center gap-1.5 hover:text-blue-600 transition-colors font-medium"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>Chia sẻ khóa học</span>
                  </button>
                  <button
                    onClick={() => toast.info("Đã lưu khóa học vào danh sách yêu thích!")}
                    className="flex items-center gap-1.5 hover:text-rose-600 transition-colors font-medium"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span>Yêu thích</span>
                  </button>
                </div>

              </div>

              {/* Trust & Guarantee Box */}
              <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-100 flex items-start gap-3 text-xs text-blue-950">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-bold text-blue-900 text-xs">Thanh toán an toàn qua VietQR</h3>
                  <p className="text-xs text-blue-700 mt-0.5 leading-relaxed">
                    Kích hoạt khóa học tự động 24/7 tức thì ngay khi chuyển khoản thành công qua PayOS.
                  </p>
                </div>
              </div>

            </div>
          </div>

        </div>
      </div>

      {/* Preview Video Modal (If student clicks preview) */}
      {previewModal?.isOpen && (
        <div 
          onClick={() => setPreviewModal(null)}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200"
        >
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-slate-900 text-white rounded-3xl overflow-hidden max-w-3xl w-full shadow-xl border border-slate-800 space-y-4 p-4 sm:p-6 animate-in zoom-in-95 duration-200"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 min-w-0 pr-3">
                <div className="w-7 h-7 rounded-lg bg-blue-600/20 text-blue-400 flex items-center justify-center shrink-0">
                  <Play className="w-4 h-4 fill-blue-400" />
                </div>
                <div>
                  <span className="text-xs text-blue-400 font-bold uppercase tracking-wider block">Xem trước bài học</span>
                  <h3 className="font-bold text-sm text-white truncate">{previewModal.title}</h3>
                </div>
              </div>
              <button
                onClick={() => setPreviewModal(null)}
                className="p-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
                title="Đóng video"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black shadow-inner">
              {(() => {
                const ytEmbed = getYouTubeEmbedUrl(previewModal.videoUrl);
                if (ytEmbed) {
                  return (
                    <iframe
                      src={ytEmbed}
                      title="Preview Video"
                      className="w-full h-full border-0"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                    />
                  );
                }

                return (
                  <video 
                    src={previewModal.videoUrl} 
                    controls 
                    autoPlay 
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.src.includes("oceans.mp4")) {
                        target.src = DEFAULT_FALLBACK_MP4;
                        target.load();
                        target.play().catch(() => {});
                      }
                    }}
                    className="w-full h-full object-contain" 
                  />
                );
              })()}
            </div>

            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="text-slate-400">Đăng ký khóa học để mở khóa toàn bộ bài giảng còn lại.</span>
              <button
                onClick={() => setPreviewModal(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-semibold transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sticky Mobile CTA Bar */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 flex items-center justify-between gap-3 shadow-lg">
        <div className="min-w-0">
          <p className="text-[11px] text-slate-500 truncate">{course.title}</p>
          <p className="text-base font-black text-indigo-600 tabular-nums">
            {isFree ? "Miễn phí" : formatVND(course.salePrice != null && course.salePrice < course.price ? course.salePrice : course.price)}
          </p>
        </div>
        {isEnrolled ? (
          <button
            type="button"
            onClick={() => router.push(`/learning/${course.slug}`)}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
          >
            Vào học ngay
          </button>
        ) : (
          <button
            type="button"
            disabled={purchasing}
            onClick={handleEnrollOrBuy}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white text-xs font-bold shrink-0"
          >
            {purchasing ? "Đang xử lý..." : isFree ? "Đăng ký miễn phí" : "Đăng ký ngay"}
          </button>
        )}
      </div>

    </div>
  );
}

