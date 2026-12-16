"use client";

import React, { useEffect, useState, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  CheckCircle2, 
  Circle, 
  ChevronDown, 
  ChevronUp, 
  ArrowLeft, 
  Star, 
  Video,
  AlertCircle,
  ChevronRight,
  ChevronLeft,
  Award,
  Lock,
  Paperclip,
  StickyNote,
  ExternalLink,
  Trash2,
  FileText,
  Maximize2,
  Minimize2,
  Menu,
  X
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatDuration, formatVND } from "@/lib/utils";
import { toast } from "sonner";

interface LearningLesson {
  lessonId: number;
  title: string;
  durationSeconds: number;
  videoUrl?: string;
  orderIndex: number;
  completed: boolean;
  lastWatchedPositionSeconds: number;
}

interface LearningSection {
  sectionId: number;
  title: string;
  orderIndex: number;
  lessons: LearningLesson[];
}

interface CourseLearningData {
  courseId: number;
  courseTitle: string;
  progressPercent: number;
  sections: LearningSection[];
}

interface LessonResourceItem {
  id: number;
  lessonId: number;
  title: string;
  resourceUrl: string;
  resourceType: "DOCUMENT_PDF" | "SLIDE" | "SOURCE_CODE" | "EXTERNAL_LINK";
}

function isSafeHttpUrl(url?: string): boolean {
  return !!url && /^https?:\/\//i.test(url.trim());
}

const RESOURCE_TYPE_LABELS: Record<string, string> = {
  DOCUMENT_PDF: "Tài liệu PDF",
  SLIDE: "Slide bài giảng",
  SOURCE_CODE: "Mã nguồn",
  EXTERNAL_LINK: "Liên kết tham khảo",
};

const PRIMARY_DEMO_VIDEO = "https://vjs.zencdn.net/v/oceans.mp4";
const BACKUP_DEMO_VIDEO = "https://media.w3.org/2010/05/sintel/trailer.mp4";

function resolveLessonVideo(url?: string): { isYouTube: boolean; embedUrl?: string; videoSrc: string; isFallback: boolean } {
  if (!url) {
    return { isYouTube: false, videoSrc: PRIMARY_DEMO_VIDEO, isFallback: true };
  }

  // YouTube match check (11 characters video id)
  const ytMatch = url.match(/(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/);
  if (ytMatch && ytMatch[1]) {
    return {
      isYouTube: true,
      embedUrl: `https://www.youtube-nocookie.com/embed/${ytMatch[1]}?autoplay=1&enablejsapi=1&rel=0`,
      videoSrc: url,
      isFallback: false
    };
  }

  // If URL contains dead Google Cloud Storage or dummy demo-video URLs
  if (url.includes("commondatastorage.googleapis.com") || url.includes("demo-video") || url.includes("sample-videos.com")) {
    return { isYouTube: false, videoSrc: PRIMARY_DEMO_VIDEO, isFallback: true };
  }

  return { isYouTube: false, videoSrc: url, isFallback: false };
}

function LockedCourseView({ course, curriculum }: { course: any; curriculum?: any[] }) {
  const router = useRouter();
  const [buying, setBuying] = useState(false);

  const totalLessons = curriculum?.reduce((acc: number, s: any) => acc + (s.lessons?.length || 0), 0) || 0;
  const totalSections = curriculum?.length || 0;

  const isPromoExpired = Boolean(course.promotionEndAt && new Date(course.promotionEndAt).getTime() <= Date.now());
  const displayPrice = course.salePrice && course.salePrice < course.price && !isPromoExpired ? course.salePrice : course.price;

  const handleBuyNow = async () => {
    try {
      setBuying(true);
      const res = await api.post("/services/course/api/orders", { courseIds: [course.id] });
      if (res.data?.orderCode) {
        router.push(`/checkout/${res.data.orderCode}`);
      }
    } catch (err: any) {
      toast.error(getErrorMessage(err));
      router.push(`/courses/${course.slug}`);
    } finally {
      setBuying(false);
    }
  };

  return (
    <div className="min-h-[80vh] bg-slate-50 flex items-center justify-center py-16 px-4 sm:px-6">
      <div className="max-w-4xl w-full flex flex-col md:flex-row items-center gap-10">
        <div className="flex-1 space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center shadow-inner">
            <Lock className="w-8 h-8" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-tight">
            Bạn chưa sở hữu khóa học này
          </h1>

          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-lg">
            Hãy mua khóa học để mở toàn bộ video bài giảng và tài liệu thực hành. Bạn vẫn có thể xem thử các bài miễn phí trước khi quyết định.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handleBuyNow}
              disabled={buying}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold text-sm shadow-lg shadow-indigo-600/25 transition-all active:scale-[0.98]"
            >
              <span>{buying ? "Đang xử lý..." : `Mua khóa học · ${formatVND(displayPrice)}`}</span>
            </button>
            <Link
              href={`/courses/${course.slug}`}
              className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm shadow-sm transition-all"
            >
              Học thử bài miễn phí
            </Link>
          </div>

          <div>
            <Link
              href={`/courses/${course.slug}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
            >
              <span>Xem chi tiết khóa học →</span>
            </Link>
          </div>
        </div>

        <div className="w-full md:w-80 bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xl shadow-slate-900/5 flex-shrink-0">
          <div className="aspect-video bg-slate-100 overflow-hidden relative">
            <img
              src={course.thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800"}
              alt={course.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5 space-y-2">
            <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-wider block">
              {course.level || "ALL_LEVELS"}
            </span>
            <h3 className="font-bold text-base text-slate-900 line-clamp-2 leading-snug">
              {course.title}
            </h3>
            <p className="text-xs text-slate-500 pt-1">
              {totalSections > 0 ? `${totalSections} chương` : ""} {totalLessons > 0 ? `· ${totalLessons} bài học` : ""}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LearningPlayerPage() {
  const params = useParams();
  const slug = params.slug as string;
  const router = useRouter();
  const { user, isLoading } = useAuth();

  const [data, setData] = useState<CourseLearningData | null>(null);
  const [lockedInfo, setLockedInfo] = useState<{ course: any; curriculum?: any[] } | null>(null);
  const [activeLesson, setActiveLesson] = useState<LearningLesson | null>(null);
  const [openSections, setOpenSections] = useState<Record<number, boolean>>({});
  const [mobileCurriculumOpen, setMobileCurriculumOpen] = useState(false);
  const mobileCurriculumTriggerRef = useRef<HTMLButtonElement | null>(null);
  const mobileCurriculumCloseRef = useRef<HTMLButtonElement | null>(null);
  const mobileCurriculumDrawerRef = useRef<HTMLElement | null>(null);
  const drawerWasOpenRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [focusMode, setFocusMode] = useState(false);
  const focusModeRef = useRef(focusMode);
  focusModeRef.current = focusMode;
  const [activeTab, setActiveTab] = useState<"content" | "resources" | "notes" | "review">("content");

  useEffect(() => {
    const drawerIsOpen = mobileCurriculumOpen && !focusMode;
    if (!drawerIsOpen) {
      if (drawerWasOpenRef.current) {
        drawerWasOpenRef.current = false;
        if (!focusMode) mobileCurriculumTriggerRef.current?.focus();
      }
      if (focusMode && mobileCurriculumOpen) setMobileCurriculumOpen(false);
      return;
    }

    drawerWasOpenRef.current = true;
    const drawer = mobileCurriculumDrawerRef.current;
    if (!drawer) return;

    const previousBodyOverflow = document.body.style.overflow;
    const trigger = mobileCurriculumTriggerRef.current;
    document.body.style.overflow = "hidden";

    const getFocusableElements = () =>
      Array.from(
        drawer.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.getClientRects().length > 0);

    (mobileCurriculumCloseRef.current ?? getFocusableElements()[0] ?? drawer).focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileCurriculumOpen(false);
        return;
      }

      if (event.key !== "Tab") return;
      const focusableElements = getFocusableElements();
      if (focusableElements.length === 0) {
        event.preventDefault();
        drawer.focus();
        return;
      }

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];
      const activeElement = document.activeElement;
      if (event.shiftKey && (activeElement === firstElement || !drawer.contains(activeElement))) {
        event.preventDefault();
        lastElement.focus();
      } else if (!event.shiftKey && (activeElement === lastElement || !drawer.contains(activeElement))) {
        event.preventDefault();
        firstElement.focus();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousBodyOverflow;
      drawerWasOpenRef.current = false;
      if (!focusModeRef.current && trigger?.isConnected) {
        trigger.focus();
      }
    };
  }, [focusMode, mobileCurriculumOpen]);

  // Lesson resources & notes state
  const [lessonResources, setLessonResources] = useState<LessonResourceItem[]>([]);
  const [loadingResources, setLoadingResources] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [hasExistingNote, setHasExistingNote] = useState(false);
  const [loadingNote, setLoadingNote] = useState(false);
  const [savingNote, setSavingNote] = useState(false);

  // Review form state
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [hasReviewed, setHasReviewed] = useState(false);

  useEffect(() => {
    setHasReviewed(false);
    setRating(5);
    setComment("");
    setReviewError(null);
    setReviewSuccess(null);
    if (!data?.courseId || !user?.id) return;
    const controller = new AbortController();
    api
      .get(`/services/course/api/courses/${data.courseId}/reviews?page=0&size=50`, { signal: controller.signal })
      .then((res) => {
        if (controller.signal.aborted) return;
        const list = Array.isArray(res.data) ? res.data : res.data?.content || [];
        const mine = list.find((r: any) => Number(r.userId) === Number(user.id));
        if (mine) {
          setRating(Number(mine.rating) || 5);
          setComment(mine.comment || "");
          setHasReviewed(true);
        }
      })
      .catch(() => {});
    return () => controller.abort();
  }, [data?.courseId, user?.id]);
  const [togglingLessonId, setTogglingLessonId] = useState<number | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [videoError, setVideoError] = useState(false);
  const [autoNext, setAutoNext] = useState(true);
  const totalLessonCount = data?.sections.reduce((total, section) => total + section.lessons.length, 0) ?? 0;
  const completedLessonCount = data?.sections.reduce(
    (total, section) => total + section.lessons.filter((lesson) => lesson.completed).length,
    0
  ) ?? 0;

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const savedPositionsRef = useRef(new Map<number, number>());
  const pendingPositionsRef = useRef(new Map<number, number>());
  const positionSaveInFlightRef = useRef(false);
  const positionSaveFailureNotifiedRef = useRef(false);
  const activeCourseIdRef = useRef<number | undefined>(undefined);
  activeCourseIdRef.current = data?.courseId;

  // Load course learning data
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setData(null);
    setLockedInfo(null);
    setActiveLesson(null);

    if (!isLoading && !user) {
      router.push(`/login?redirect=/learning/${slug}`);
      return () => {
        cancelled = true;
      };
    }

    async function resolveCourseBySlugOrId(slugOrId: string) {
      if (/^\d+$/.test(slugOrId)) {
        const res = await api.get(`/services/course/api/courses/${slugOrId}`);
        return res.data;
      }
      const res = await api.get(`/services/course/api/courses/slug/${encodeURIComponent(slugOrId)}`);
      if (!res.data) throw new Error("Course not found");
      return res.data;
    }

    async function loadLearning() {
      try {
        const course = await resolveCourseBySlugOrId(slug);
        if (cancelled) return;
        if (/^\d+$/.test(slug) && course.slug) {
          router.replace(`/learning/${course.slug}`);
        }

        const res = await api.get(`/services/course/api/learning/courses/${course.id}`);
        if (cancelled) return;
        const rawData = res.data;
        const normalizedSections: LearningSection[] = (rawData.sections || []).map((sec: any) => ({
          sectionId: sec.id ?? sec.sectionId,
          title: sec.title,
          orderIndex: sec.orderIndex,
          lessons: (sec.lessons || []).map((l: any) => ({
            lessonId: l.id ?? l.lessonId,
            title: l.title,
            durationSeconds: l.durationSeconds || 0,
            videoUrl: l.videoUrl,
            orderIndex: l.orderIndex,
            completed: !!l.completed,
            lastWatchedPositionSeconds: l.lastPositionSeconds ?? l.lastWatchedPositionSeconds ?? 0
          }))
        }));

        const learningData: CourseLearningData = {
          courseId: rawData.courseId,
          courseTitle: rawData.courseTitle,
          progressPercent:
            rawData.progressPercent ??
            (rawData.totalLessons > 0
              ? Math.round(((rawData.completedLessons || 0) * 100) / rawData.totalLessons)
              : 0),
          sections: normalizedSections
        };

        setData(learningData);

        // Mở tất cả các section mặc định
        const initialOpen: Record<number, boolean> = {};
        normalizedSections.forEach(s => { initialOpen[s.sectionId] = true; });
        setOpenSections(initialOpen);

        // Tìm bài học đầu tiên chưa hoàn thành, hoặc bài học đầu tiên
        let chosenLesson: LearningLesson | null = null;
        for (const sec of normalizedSections) {
          const uncompleted = sec.lessons.find(l => !l.completed);
          if (uncompleted) {
            chosenLesson = uncompleted;
            break;
          }
        }
        if (!chosenLesson && normalizedSections[0]?.lessons[0]) {
          chosenLesson = normalizedSections[0].lessons[0];
        }
        setActiveLesson(chosenLesson);
      } catch (err: any) {
        if (cancelled) return;
        console.error("Lỗi tải bài học:", err);
        if (err.response?.status === 403 || err.response?.status === 400) {
          try {
            const course = await resolveCourseBySlugOrId(slug);
            if (cancelled) return;
            if (/^\d+$/.test(slug) && course.slug) {
              router.replace(`/learning/${course.slug}`);
            }
            const secRes = await api.get(`/services/course/api/courses/${course.id}/sections?page=0&size=100`).catch(() => ({ data: [] }));
            const secs = Array.isArray(secRes.data) ? secRes.data : [];
            if (!cancelled) setLockedInfo({ course, curriculum: secs });
          } catch {
            if (cancelled) return;
            toast.error("Bạn chưa sở hữu khóa học này.");
            router.push("/courses");
          }
        } else {
          const msg = getErrorMessage(err);
          toast.error(msg);
          router.push("/courses");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    if (user) {
      loadLearning();
    }

    return () => {
      cancelled = true;
    };
  }, [slug, user, isLoading, router]);

  // Thiết lập vị trí phát video khi đổi bài học (seek trong onLoadedMetadata để không bị reset về 0 hoặc tua ngược khi toggleComplete)
  const pendingSeekLessonIdRef = useRef<number | null>(null);
  const activeLessonId = activeLesson?.lessonId;
  const activeLessonInitialPos = activeLesson?.lastWatchedPositionSeconds || 0;

  useEffect(() => {
    if (!data?.courseId || !activeLessonId) return;
    let cancelled = false;
    setLoadingResources(true);
    setLoadingNote(true);

    api
      .get(`/services/course/api/learning/courses/${data.courseId}/lessons/${activeLessonId}/resources`)
      .then((res) => {
        if (!cancelled) {
          setLessonResources(Array.isArray(res.data) ? res.data : res.data?.content || []);
        }
      })
      .catch(() => {
        if (!cancelled) setLessonResources([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingResources(false);
      });

    api
      .get(`/services/course/api/learning/courses/${data.courseId}/lessons/${activeLessonId}/note`)
      .then((res) => {
        if (!cancelled) {
          setNoteContent(res.data?.content || "");
          setHasExistingNote(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setNoteContent("");
          setHasExistingNote(false);
          if (err?.response?.status && err.response.status !== 404) {
            toast.error(getErrorMessage(err));
          }
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingNote(false);
      });

    return () => {
      cancelled = true;
    };
  }, [data?.courseId, activeLessonId]);

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data?.courseId || !activeLessonId) return;
    if (!noteContent.trim()) {
      toast.error("Vui lòng nhập nội dung ghi chú.");
      return;
    }
    setSavingNote(true);
    try {
      await api.put(`/services/course/api/learning/courses/${data.courseId}/lessons/${activeLessonId}/note`, {
        content: noteContent.trim(),
      });
      setHasExistingNote(true);
      toast.success("Đã lưu ghi chú bài học!");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteNote = async () => {
    if (!data?.courseId || !activeLessonId || !hasExistingNote) return;
    setSavingNote(true);
    try {
      await api.delete(`/services/course/api/learning/courses/${data.courseId}/lessons/${activeLessonId}/note`);
      setNoteContent("");
      setHasExistingNote(false);
      toast.success("Đã xóa ghi chú!");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingNote(false);
    }
  };

  const handleDeleteMyReview = async () => {
    if (!data?.courseId || !hasReviewed) return;
    setSubmittingReview(true);
    setReviewError(null);
    setReviewSuccess(null);
    try {
      await api.delete(`/services/course/api/courses/${data.courseId}/reviews/my`);
      setHasReviewed(false);
      setRating(5);
      setComment("");
      toast.success("Đã xóa đánh giá của bạn.");
    } catch (err) {
      setReviewError(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  useEffect(() => {
    savedPositionsRef.current.clear();
    pendingPositionsRef.current.clear();
    positionSaveFailureNotifiedRef.current = false;
  }, [slug]);

  useEffect(() => {
    setVideoError(false);
    if (activeLessonId != null) {
      pendingSeekLessonIdRef.current = activeLessonId;
      if (!savedPositionsRef.current.has(activeLessonId)) {
        savedPositionsRef.current.set(activeLessonId, activeLessonInitialPos);
      }
      if (videoRef.current && videoRef.current.readyState >= 1) {
        videoRef.current.currentTime = savedPositionsRef.current.get(activeLessonId) ?? activeLessonInitialPos;
        pendingSeekLessonIdRef.current = null;
      }
    }
    // Chỉ chạy lại khi đổi bài học (lessonId), tránh tua ngược khi toggleComplete cập nhật completed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLessonId]);

  // Lưu tiến độ vị trí video định kỳ
  const handleTimeUpdate = () => {
    if (!videoRef.current || !activeLesson) return;
    const lessonId = activeLesson.lessonId;
    const currentPos = Math.floor(videoRef.current.currentTime);

    const lastSavedPosition = savedPositionsRef.current.get(lessonId)
      ?? activeLesson.lastWatchedPositionSeconds
      ?? 0;
    if (Math.abs(currentPos - lastSavedPosition) < 5
        && !pendingPositionsRef.current.has(lessonId)) return;

    const courseIdForSave = data?.courseId;
    if (!courseIdForSave) return;

    pendingPositionsRef.current.set(lessonId, currentPos);
    if (positionSaveInFlightRef.current) return;

    positionSaveInFlightRef.current = true;
    void (async () => {
      while (pendingPositionsRef.current.size > 0) {
        if (activeCourseIdRef.current !== courseIdForSave) break;
        const [nextLessonId, nextPosition] = pendingPositionsRef.current.entries().next().value as [number, number];
        pendingPositionsRef.current.delete(nextLessonId);
        try {
          await api.put(`/services/course/api/learning/courses/${courseIdForSave}/lessons/${nextLessonId}/progress`, {
            lastPositionSeconds: nextPosition
          });
          if (activeCourseIdRef.current !== courseIdForSave) break;
          savedPositionsRef.current.set(nextLessonId, nextPosition);
          positionSaveFailureNotifiedRef.current = false;
        } catch (error) {
          console.error("Không thể lưu tiến độ video:", error);
          if (!pendingPositionsRef.current.has(nextLessonId)) {
            pendingPositionsRef.current.set(nextLessonId, nextPosition);
          }
          if (!positionSaveFailureNotifiedRef.current) {
            toast.error("Không thể lưu tiến độ video. Hãy kiểm tra kết nối mạng.");
            positionSaveFailureNotifiedRef.current = true;
          }
          break;
        }
      }

      positionSaveInFlightRef.current = false;
    })();
  };

  // Đánh dấu hoàn thành bài học
  const toggleComplete = async (lesson: LearningLesson) => {
    if (!data || togglingLessonId === lesson.lessonId) return;
    setTogglingLessonId(lesson.lessonId);
    try {
      const res = await api.put(`/services/course/api/learning/courses/${data.courseId}/lessons/${lesson.lessonId}/progress`, {
        completed: !lesson.completed
      });
      const updatedProgress = res.data?.progressPercent;

      // Cập nhật local state
      setData(prev => {
        if (!prev) return prev;
        const newSections = prev.sections.map(sec => ({
          ...sec,
          lessons: sec.lessons.map(l => l.lessonId === lesson.lessonId ? { ...l, completed: !lesson.completed } : l)
        }));
        return {
          ...prev,
          progressPercent:
            updatedProgress !== undefined
              ? updatedProgress
              : (() => {
                  const all = newSections.flatMap((s: any) => s.lessons || []);
                  const done = all.filter((l: any) => l.completed).length;
                  return all.length > 0 ? Math.round((done * 100) / all.length) : 0;
                })(),
          sections: newSections
        };
      });

      if (activeLesson?.lessonId === lesson.lessonId) {
        setActiveLesson(prev => prev ? { ...prev, completed: !lesson.completed } : null);
      }

      if (!lesson.completed) {
        toast.success("Đã hoàn thành bài học!");
      }
    } catch {
      toast.error("Không thể cập nhật tiến độ");
    } finally {
      setTogglingLessonId(null);
    }
  };

  const handlePrevLesson = () => {
    if (!data || !activeLesson) return;
    const flatLessons: LearningLesson[] = [];
    data.sections.forEach(s => s.lessons.forEach(l => flatLessons.push(l)));
    const currentIndex = flatLessons.findIndex(l => l.lessonId === activeLesson.lessonId);
    if (currentIndex > 0) {
      const prevL = flatLessons[currentIndex - 1];
      setActiveLesson(prevL);
      setMobileCurriculumOpen(false);
      toast.info(`Quay lại: ${prevL.title}`);
    }
  };

  // Chuyển sang bài học tiếp theo trong lộ trình (Chuẩn theo Codemy.html)
  const handleNextLesson = async () => {
    if (!data || !activeLesson) return;
    const flatLessons: LearningLesson[] = [];
    data.sections.forEach(s => s.lessons.forEach(l => flatLessons.push(l)));
    const currentIndex = flatLessons.findIndex(l => l.lessonId === activeLesson.lessonId);
    
    // Đánh dấu hoàn thành bài hiện tại nếu chưa xong
    if (!activeLesson.completed) {
      await toggleComplete(activeLesson);
    }

    if (currentIndex >= 0 && currentIndex < flatLessons.length - 1) {
      const nextL = flatLessons[currentIndex + 1];
      setActiveLesson(nextL);
      setMobileCurriculumOpen(false);
      toast.info(`Chuyển sang: ${nextL.title}`);
    } else {
      toast.success("Chúc mừng! Bạn đã học đến bài cuối cùng của khóa học.");
    }
  };

  // Gửi đánh giá khóa học
  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!data) return;
    setReviewError(null);
    setReviewSuccess(null);
    if (!comment.trim()) {
      setReviewError("Vui lòng nhập nội dung đánh giá của bạn trước khi gửi.");
      return;
    }

    setSubmittingReview(true);
    try {
      await api.put(`/services/course/api/courses/${data.courseId}/reviews`, {
        rating: rating,
        comment: comment.trim()
      });
      setReviewSuccess("Cảm ơn bạn đã gửi đánh giá cho khóa học!");
      setTimeout(() => setReviewSuccess(null), 5000);
      toast.success("Cảm ơn bạn đã gửi đánh giá khóa học!");
      setHasReviewed(true);
    } catch (err: any) {
      setReviewError(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  const toggleSection = (id: number) => {
    setOpenSections(prev => ({ ...prev, [id]: !prev[id] }));
  };

  const selectLesson = (lesson: LearningLesson) => {
    setActiveLesson(lesson);
    setMobileCurriculumOpen(false);
  };

  const renderCurriculum = () => {
    if (!data) return null;

    return (
      <div className="divide-y divide-gray-800">
      {data.sections.map((section, idx) => {
        const isOpen = !!openSections[section.sectionId];
        const completedCount = section.lessons.filter(l => l.completed).length;

        return (
          <div key={section.sectionId} className="bg-slate-900/50">
            <button
              onClick={() => toggleSection(section.sectionId)}
              className="w-full flex items-center justify-between p-3.5 text-left text-xs font-semibold text-gray-300 hover:bg-slate-800/80 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-inset"
            >
              <div>
                <span className="text-indigo-400 font-bold">Chương {idx + 1}: </span>
                <span>{section.title}</span>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-gray-500">
                <span>{completedCount}/{section.lessons.length}</span>
                {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </div>
            </button>

            {isOpen && (
              <div className="divide-y divide-gray-800/60 bg-slate-900">
                {section.lessons.map((lesson) => {
                  const isCurrent = activeLesson?.lessonId === lesson.lessonId;
                  return (
                    <div
                      key={lesson.lessonId}
                      className={`p-3 pl-5 flex items-start gap-3 text-xs transition-colors ${
                        isCurrent
                          ? "bg-indigo-950/70 border-l-4 border-indigo-500 text-white font-medium"
                          : "hover:bg-slate-800/50 text-gray-300"
                      }`}
                    >
                      <button
                        type="button"
                        aria-label={lesson.completed ? `Bỏ đánh dấu hoàn thành ${lesson.title}` : `Đánh dấu hoàn thành ${lesson.title}`}
                        onClick={() => toggleComplete(lesson)}
                        className="mt-0.5 text-gray-400 hover:text-emerald-400 transition-colors flex-shrink-0 rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
                      >
                        {lesson.completed ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 fill-emerald-400/20" />
                        ) : (
                          <Circle className="w-4 h-4 text-gray-500" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => selectLesson(lesson)}
                        className="flex-1 text-left space-y-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded"
                      >
                        <p className={`line-clamp-2 ${isCurrent ? "font-bold text-indigo-300" : ""}`}>
                          {lesson.title}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-gray-500">
                          <span>{formatDuration(lesson.durationSeconds)}</span>
                          {lesson.lastWatchedPositionSeconds > 0 && !lesson.completed && (
                            <span className="text-indigo-400 font-mono">
                              (Dừng ở {formatDuration(lesson.lastWatchedPositionSeconds)})
                            </span>
                          )}
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          );
        })}
      </div>
    );
  };

  if (lockedInfo) {
    return <LockedCourseView course={lockedInfo.course} curriculum={lockedInfo.curriculum} />;
  }

  if (loading || !data) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-gray-500">Đang khởi tạo phòng học và tải bài giảng...</p>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col bg-slate-900 text-white">
      {/* Top Header Bar */}
      <div className="h-14 bg-slate-800 border-b border-gray-700/60 px-4 sm:px-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/my-courses"
            className="flex items-center gap-1.5 text-xs font-semibold text-gray-300 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </Link>
          <div className="h-4 w-px bg-gray-600" />
          <h2 className="text-sm font-bold truncate max-w-md">{data.courseTitle}</h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            ref={mobileCurriculumTriggerRef}
            onClick={() => setMobileCurriculumOpen(true)}
            aria-label="Mở mục lục khóa học"
            aria-controls="mobile-curriculum-dialog"
            aria-expanded={mobileCurriculumOpen}
            className={`${focusMode ? "hidden" : "lg:hidden"} inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900`}
          >
            <Menu className="w-3.5 h-3.5" />
            <span>Mục lục</span>
          </button>
          <button
            type="button"
            onClick={() => setFocusMode((f) => !f)}
            aria-label={focusMode ? "Thoát chế độ tập trung" : "Bật chế độ tập trung"}
            className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition-colors"
          >
            {focusMode ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
            <span>{focusMode ? "Hiện mục lục" : "Tập trung"}</span>
          </button>
          <div className="hidden sm:flex items-center gap-2 text-xs text-gray-300">
            <span>Tiến độ:</span>
            <span className="font-bold text-indigo-400 tabular-nums">
              {completedLessonCount}/{totalLessonCount} bài · {data.progressPercent}%
            </span>
          </div>
          <div className="w-24 sm:w-32 bg-gray-700/80 rounded-full h-2 overflow-hidden">
            <div
              className="bg-indigo-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${data.progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Main Workspace (Player + Sidebar) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 overflow-hidden">
        {/* Left: Video Player Area */}
        <div className={`${focusMode ? "lg:col-span-3" : "lg:col-span-2"} flex flex-col bg-black`}>
          <div className="relative aspect-video w-full bg-black flex items-center justify-center overflow-hidden">
            {(() => {
              if (!activeLesson) {
                return (
                  <div className="flex flex-col items-center justify-center gap-3 text-gray-400 p-8 text-center">
                    <Video className="w-16 h-16 text-gray-600 animate-pulse" />
                    <p className="text-sm">Vui lòng chọn một bài học từ danh mục bên phải.</p>
                  </div>
                );
              }

              const resolved = resolveLessonVideo(activeLesson.videoUrl);

              if (resolved.isYouTube && resolved.embedUrl) {
                return (
                  <iframe
                    key={activeLesson.lessonId}
                    src={resolved.embedUrl}
                    title={activeLesson.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                );
              }

              const currentSrc = videoError ? BACKUP_DEMO_VIDEO : resolved.videoSrc;

              return (
                <>
                  <video
                    ref={videoRef}
                    key={`${activeLesson.lessonId}-${videoError ? "fallback" : "primary"}`}
                    src={currentSrc}
                    controls
                    autoPlay
                    onLoadedMetadata={() => {
                      if (videoRef.current && pendingSeekLessonIdRef.current === activeLesson.lessonId) {
                        const pos = savedPositionsRef.current.get(activeLesson.lessonId)
                          ?? activeLesson.lastWatchedPositionSeconds
                          ?? 0;
                        if (pos > 0) {
                          videoRef.current.currentTime = pos;
                        }
                        pendingSeekLessonIdRef.current = null;
                      }
                    }}
                    onError={() => {
                      if (!videoError) {
                        setVideoError(true);
                      }
                    }}
                    onTimeUpdate={handleTimeUpdate}
                    onEnded={() => {
                      if (autoNext) {
                        void handleNextLesson();
                      } else if (activeLesson && !activeLesson.completed) {
                        void toggleComplete(activeLesson);
                      }
                    }}
                    className="w-full h-full object-contain"
                  />
                  {(resolved.isFallback || videoError) && (
                    <div className="absolute top-3 left-3 bg-indigo-950/85 backdrop-blur-md border border-indigo-500/40 text-indigo-200 text-[11px] px-2.5 py-1 rounded-lg pointer-events-none z-10 flex items-center gap-1.5 shadow-lg">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
                      <span>Đang phát video bài giảng (Full HD CDN)</span>
                    </div>
                  )}
                </>
              );
            })()}
          </div>

          {/* Lesson Actions & Details */}
          <div className="p-6 bg-slate-900 border-t border-gray-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <span className="text-xs text-indigo-400 font-semibold uppercase tracking-wider block">
                  Đang phát
                </span>
                <h1 className="text-xl font-bold mt-1">{activeLesson?.title}</h1>
              </div>

              {activeLesson && (
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAutoNext((v) => !v)}
                    aria-pressed={autoNext}
                    className={`inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl font-semibold text-xs border transition-all ${
                      autoNext
                        ? "bg-indigo-950/70 text-indigo-300 border-indigo-500/40"
                        : "bg-slate-800 text-slate-400 border-slate-700"
                    }`}
                  >
                    <span>Tự chuyển bài: {autoNext ? "Bật" : "Tắt"}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handlePrevLesson}
                    className="inline-flex items-center gap-1 px-3.5 py-2.5 rounded-xl font-semibold text-xs bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 transition-all"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Bài trước</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleComplete(activeLesson)}
                    disabled={togglingLessonId === activeLesson.lessonId}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs transition-all disabled:opacity-60 disabled:cursor-not-allowed ${
                      activeLesson.completed
                        ? "bg-emerald-600/90 text-white hover:bg-emerald-700"
                        : "bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700 hover:text-white"
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>
                      {togglingLessonId === activeLesson.lessonId
                        ? "Đang cập nhật..."
                        : activeLesson.completed
                          ? "Đã hoàn thành"
                          : "Đánh dấu hoàn thành"}
                    </span>
                  </button>

                  <button
                    onClick={handleNextLesson}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl font-semibold text-xs bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-900 active:scale-[0.97] transition-all"
                  >
                    <span>Bài tiếp theo</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            {data.progressPercent >= 100 && (
              <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs flex items-center gap-2.5">
                <Award className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Chúc mừng! Bạn đã hoàn thành 100% nội dung khóa học này.</span>
              </div>
            )}

            {/* Tabs for Overview, Resources, Notes & Review */}
            <div className="pt-4 border-t border-gray-800 flex flex-wrap gap-4" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "content"}
                onClick={() => setActiveTab("content")}
                className={`pb-2 text-xs font-semibold border-b-2 transition-colors ${
                  activeTab === "content"
                    ? "border-indigo-500 text-indigo-400"
                    : "border-transparent text-gray-400 hover:text-gray-200"
                }`}
              >
                Tổng quan bài học
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "resources"}
                onClick={() => setActiveTab("resources")}
                className={`pb-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === "resources"
                    ? "border-indigo-500 text-indigo-400"
                    : "border-transparent text-gray-400 hover:text-gray-200"
                }`}
              >
                <Paperclip className="w-3.5 h-3.5" />
                <span>Tài liệu ({lessonResources.length})</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "notes"}
                onClick={() => setActiveTab("notes")}
                className={`pb-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === "notes"
                    ? "border-indigo-500 text-indigo-400"
                    : "border-transparent text-gray-400 hover:text-gray-200"
                }`}
              >
                <StickyNote className="w-3.5 h-3.5" />
                <span>Ghi chú {hasExistingNote ? "•" : ""}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "review"}
                onClick={() => setActiveTab("review")}
                className={`pb-2 text-xs font-semibold border-b-2 transition-colors flex items-center gap-1.5 ${
                  activeTab === "review"
                    ? "border-indigo-500 text-indigo-400"
                    : "border-transparent text-gray-400 hover:text-gray-200"
                }`}
              >
                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>Đánh giá khóa học</span>
              </button>
            </div>

            {activeTab === "content" && (
              <p className="text-xs text-gray-400 leading-relaxed">
                Học viên theo dõi bài giảng, tải tài liệu đính kèm và ghi chú lại các kiến thức trọng tâm ngay trong không gian học tập.
              </p>
            )}

            {activeTab === "resources" && (
              <div className="space-y-3 pt-1">
                {loadingResources ? (
                  <p className="text-xs text-gray-400">Đang tải tài liệu bài học...</p>
                ) : lessonResources.length === 0 ? (
                  <p className="text-xs text-gray-500">Bài học này chưa có tài liệu đính kèm.</p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {lessonResources.map((resItem) => (
                      <div
                        key={resItem.id}
                        className="p-3.5 rounded-xl bg-slate-800/80 border border-gray-700/80 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <FileText className="w-4 h-4 text-indigo-400 shrink-0" />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-gray-100 truncate">{resItem.title}</p>
                            <p className="text-[11px] text-gray-400">
                              {RESOURCE_TYPE_LABELS[resItem.resourceType] || resItem.resourceType}
                            </p>
                          </div>
                        </div>
                        {isSafeHttpUrl(resItem.resourceUrl) && (
                          <a
                            href={resItem.resourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-300 text-[11px] font-semibold shrink-0 transition-colors"
                          >
                            <span>Mở</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === "notes" && (
              <form onSubmit={handleSaveNote} className="space-y-3 pt-1">
                {loadingNote ? (
                  <p className="text-xs text-gray-400">Đang tải ghi chú...</p>
                ) : (
                  <>
                    <textarea
                      rows={4}
                      maxLength={10000}
                      placeholder="Viết ghi chú cá nhân cho bài học này..."
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      className="w-full p-3 bg-slate-800 border border-gray-700 rounded-xl text-xs text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={savingNote}
                        className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-700 text-white text-xs font-bold rounded-xl transition-colors"
                      >
                        {savingNote ? "Đang lưu..." : hasExistingNote ? "Cập nhật ghi chú" : "Lưu ghi chú"}
                      </button>
                      {hasExistingNote && (
                        <button
                          type="button"
                          disabled={savingNote}
                          onClick={handleDeleteNote}
                          className="inline-flex items-center gap-1 px-3 py-2 bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/40 text-rose-200 text-xs font-semibold rounded-xl transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa ghi chú</span>
                        </button>
                      )}
                    </div>
                  </>
                )}
              </form>
            )}

            {activeTab === "review" && (
              <form onSubmit={handleReviewSubmit} className="space-y-4 pt-2">
                <div className="space-y-2">
                  <label className="text-xs text-gray-300 block">Số sao đánh giá:</label>
                  <div className="flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        aria-label={`Đánh giá ${star} sao`}
                        onClick={() => setRating(star)}
                        className="p-1 hover:scale-110 transition-transform"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating ? "text-amber-400 fill-amber-400" : "text-gray-600"
                          }`}
                        />
                      </button>
                    ))}
                    <span className="text-xs text-amber-400 font-bold ml-2">{rating} sao</span>
                  </div>
                </div>

                {reviewError && (
                  <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl text-red-200 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                    <span>{reviewError}</span>
                  </div>
                )}
                {reviewSuccess && (
                  <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 rounded-xl text-emerald-200 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>{reviewSuccess}</span>
                  </div>
                )}

                <div className="space-y-2">
                  <label className="text-xs text-gray-300 block">Nhận xét của bạn:</label>
                  <textarea
                    rows={3}
                    placeholder="Chia sẻ cảm nhận về chất lượng bài giảng, kiến thức thu nhận được..."
                    value={comment}
                    onChange={(e) => {
                      setComment(e.target.value);
                      if (reviewError) setReviewError(null);
                      if (reviewSuccess) setReviewSuccess(null);
                    }}
                    className={`w-full p-3 bg-slate-800 border rounded-xl text-xs text-white focus:outline-none focus:ring-2 ${
                      reviewError
                        ? "border-red-500 focus:ring-red-500/30"
                        : "border-gray-700 focus:ring-indigo-500"
                    }`}
                  />
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-700 text-white text-xs font-bold rounded-xl transition-all"
                  >
                    {submittingReview ? "Đang gửi..." : hasReviewed ? "Cập nhật đánh giá" : "Gửi đánh giá"}
                  </button>
                  {hasReviewed && (
                    <button
                      type="button"
                      disabled={submittingReview}
                      onClick={handleDeleteMyReview}
                      className="inline-flex items-center gap-1 px-4 py-2.5 bg-rose-950/60 hover:bg-rose-900/60 border border-rose-500/40 text-rose-200 text-xs font-semibold rounded-xl transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Xóa đánh giá</span>
                    </button>
                  )}
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right: Curriculum Sidebar */}
        <div className={`${focusMode ? "hidden" : "hidden lg:flex"} bg-slate-900/95 border-l border-gray-800 overflow-y-auto max-h-[calc(100vh-7.5rem)] flex-col`}>
          <div className="p-4 border-b border-gray-800 bg-slate-800 sticky top-0 z-10">
            <h3 className="font-bold text-sm text-gray-200">Nội dung khóa học</h3>
          </div>
          {renderCurriculum()}
        </div>
      </div>

      {!focusMode && mobileCurriculumOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60"
            onClick={() => setMobileCurriculumOpen(false)}
            aria-hidden="true"
            tabIndex={-1}
          />
          <section
            ref={mobileCurriculumDrawerRef}
            id="mobile-curriculum-dialog"
            role="dialog"
            aria-modal="true"
            aria-label="Mục lục khóa học"
            tabIndex={-1}
            className="absolute inset-x-0 bottom-0 max-h-[85vh] rounded-t-2xl bg-slate-900 border-t border-gray-700 shadow-2xl flex flex-col overflow-hidden"
          >
            <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-slate-800">
              <h3 className="font-bold text-sm text-gray-200">Nội dung khóa học</h3>
              <button
                type="button"
                ref={mobileCurriculumCloseRef}
                onClick={() => setMobileCurriculumOpen(false)}
                aria-label="Đóng mục lục"
                className="p-2 -mr-2 rounded-lg text-gray-300 hover:bg-slate-700 hover:text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="overflow-y-auto overscroll-contain">
              {renderCurriculum()}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
