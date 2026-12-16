"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  ArrowLeft, 
  Plus, 
  ChevronUp, 
  ChevronDown, 
  Edit3, 
  Trash2, 
  Video, 
  FileText, 
  AlertCircle,
  RefreshCw,
  X,
  Sparkles,
  Paperclip,
  ExternalLink
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { toast } from "sonner";

interface LessonResourceItem {
  id: number;
  lessonId: number;
  title: string;
  resourceUrl: string;
  resourceType: "DOCUMENT_PDF" | "SLIDE" | "SOURCE_CODE" | "EXTERNAL_LINK";
}

interface Lesson {
  id: number;
  sectionId: number;
  title: string;
  description?: string;
  videoUrl?: string;
  durationSeconds: number;
  orderIndex: number;
  freePreview?: boolean;
  status?: string;
  version?: number;
}

interface Section {
  id: number;
  courseId: number;
  title: string;
  orderIndex: number;
  version?: number;
  lessons: Lesson[];
}

export default function AdminCurriculumPage() {
  const params = useParams();
  const courseId = params.id as string;
  const router = useRouter();

  const [course, setCourse] = useState<any>(null);
  const [sections, setSections] = useState<Section[]>([]);
  const [loading, setLoading] = useState(true);

  // Modals state
  const [chapterModalOpen, setChapterModalOpen] = useState(false);
  const [editingChapter, setEditingChapter] = useState<Section | null>(null);
  const [chapterTitle, setChapterTitle] = useState("");
  const [chapterError, setChapterError] = useState<string | null>(null);
  const [chapterConflict, setChapterConflict] = useState(false);

  const [lessonModalOpen, setLessonModalOpen] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<number | null>(null);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonType, setLessonType] = useState<"VIDEO" | "ARTICLE">("VIDEO");
  const [lessonMinutes, setLessonMinutes] = useState("15");
  const [lessonUrl, setLessonUrl] = useState("");
  const [lessonDescription, setLessonDescription] = useState("");
  const [lessonFree, setLessonFree] = useState(false);
  const [lessonError, setLessonError] = useState<string | null>(null);
  const [lessonConflict, setLessonConflict] = useState(false);

  // Lesson resources modal state
  const [resourceModalOpen, setResourceModalOpen] = useState(false);
  const [resourceLesson, setResourceLesson] = useState<Lesson | null>(null);
  const [lessonResources, setLessonResources] = useState<LessonResourceItem[]>([]);
  const [loadingResources, setLoadingResources] = useState(false);
  const [editingResource, setEditingResource] = useState<LessonResourceItem | null>(null);
  const [resourceTitle, setResourceTitle] = useState("");
  const [resourceUrl, setResourceUrl] = useState("");
  const [resourceType, setResourceType] = useState<LessonResourceItem["resourceType"]>("DOCUMENT_PDF");
  const [savingResource, setSavingResource] = useState(false);
  const [resourceError, setResourceError] = useState<string | null>(null);
  const [reloadingCurriculum, setReloadingCurriculum] = useState(false);

  // Custom Confirm Dialog state
  const [confirmModal, setConfirmModal] = useState<{
    open: boolean;
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  }>({
    open: false,
    title: "",
    description: "",
    onConfirm: async () => {},
  });

  const [submitting, setSubmitting] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [confirmLoading, setConfirmLoading] = useState(false);

  // Fetch course and curriculum
  const fetchData = useCallback(async (): Promise<Section[] | null> => {
    try {
      const [courseRes, curRes] = await Promise.all([
        api.get(`/services/course/api/courses/${courseId}`),
        api.get(`/services/course/api/courses/${courseId}/sections?page=0&size=100`),
      ]);
      setCourse(courseRes.data);
      const rawList = Array.isArray(curRes.data) ? curRes.data : (curRes.data?.content || []);
      const rawSections: Section[] = await Promise.all(
        rawList.map(async (sec: any) => {
          try {
            const lessonsRes = await api.get(`/services/course/api/sections/${sec.id}/lessons?page=0&size=100`);
            const lessons = Array.isArray(lessonsRes.data) ? lessonsRes.data : (lessonsRes.data?.content || []);
            return { ...sec, lessons };
          } catch {
            return { ...sec, lessons: sec.lessons || [] };
          }
        })
      );
      setSections(rawSections);
      return rawSections;
    } catch (err: any) {
      toast.error(getErrorMessage(err));
      router.push("/admin/courses");
      return null;
    } finally {
      setLoading(false);
    }
  }, [courseId, router]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Compute metrics
  const totalLessons = sections.reduce((acc, s) => acc + (s.lessons?.length || 0), 0);
  const totalSeconds = sections.reduce(
    (acc, s) => acc + (s.lessons || []).reduce((b, l) => b + (l.durationSeconds || 0), 0),
    0
  );
  const totalMinutes = Math.round(totalSeconds / 60);

  // --- CHAPTER (SECTION) HANDLERS ---
  const handleOpenAddChapter = () => {
    setEditingChapter(null);
    setChapterTitle("");
    setChapterError(null);
    setChapterConflict(false);
    setChapterModalOpen(true);
  };

  const handleOpenEditChapter = (sec: Section) => {
    setEditingChapter(sec);
    setChapterTitle(sec.title);
    setChapterError(null);
    setChapterConflict(false);
    setChapterModalOpen(true);
  };

  const handleReloadLatestChapter = async () => {
    if (!editingChapter) return;
    setReloadingCurriculum(true);
    try {
      const freshSections = await fetchData();
      const latest = freshSections?.find((s) => s.id === editingChapter.id);
      if (!latest) {
        setChapterModalOpen(false);
        setEditingChapter(null);
        setChapterConflict(false);
        setChapterError(null);
        toast.info("Chương học này đã bị quản trị viên khác xóa.");
        return;
      }
      setEditingChapter(latest);
      setChapterTitle(latest.title);
      setChapterError(null);
      setChapterConflict(false);
      toast.info("Đã cập nhật dữ liệu chương học mới nhất!");
    } finally {
      setReloadingCurriculum(false);
    }
  };

  const handleSaveChapter = async (e: React.FormEvent) => {
    e.preventDefault();
    setChapterError(null);
    setChapterConflict(false);

    if (!chapterTitle.trim()) {
      setChapterError("Vui lòng nhập tên chương học.");
      return;
    }

    setSubmitting(true);
    try {
      if (editingChapter) {
        await api.put(`/services/course/api/sections/${editingChapter.id}`, {
          title: chapterTitle.trim(),
          orderIndex: editingChapter.orderIndex,
          version: editingChapter.version,
        });
        toast.success("Đã đổi tên chương học!");
      } else {
        const nextOrder = sections.length > 0 ? Math.max(...sections.map((s) => s.orderIndex || 1)) + 1 : 1;
        await api.post(`/services/course/api/courses/${courseId}/sections`, {
          title: chapterTitle.trim(),
          orderIndex: nextOrder,
        });
        toast.success("Đã thêm chương học mới!");
      }
      setChapterModalOpen(false);
      setEditingChapter(null);
      fetchData();
    } catch (err: any) {
      const msg = getErrorMessage(err);
      setChapterError(msg);
      if (err?.response?.status === 409 && editingChapter) {
        setChapterConflict(true);
        fetchData();
      } else {
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleMoveChapter = async (index: number, direction: -1 | 1) => {
    if (reordering) return;
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= sections.length) return;

    const reordered = [...sections];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;

    setReordering(true);
    try {
      await api.put(
        `/services/course/api/courses/${courseId}/sections/reorder`,
        reordered.map((s) => s.id)
      );
      await fetchData();
    } catch (err: any) {
      toast.error(getErrorMessage(err) || "Không thể thay đổi thứ tự chương.");
      await fetchData();
    } finally {
      setReordering(false);
    }
  };

  const handleDeleteChapter = (sec: Section) => {
    setConfirmModal({
      open: true,
      title: "Xóa chương học này?",
      description: `Chương "${sec.title}" và toàn bộ ${sec.lessons?.length || 0} bài học bên trong sẽ bị xóa vĩnh viễn. Thao tác này không thể hoàn tác.`,
      onConfirm: async () => {
        if (confirmLoading) return;
        setConfirmLoading(true);
        try {
          await api.delete(`/services/course/api/sections/${sec.id}`);
          toast.success("Đã xóa chương học!");
          await fetchData();
        } catch (err: any) {
          toast.error(getErrorMessage(err));
        } finally {
          setConfirmLoading(false);
          setConfirmModal((prev) => ({ ...prev, open: false }));
        }
      },
    });
  };

  // --- LESSON HANDLERS ---
  const handleOpenAddLesson = (sectionId: number) => {
    setActiveSectionId(sectionId);
    setEditingLesson(null);
    setLessonTitle("");
    setLessonType("VIDEO");
    setLessonMinutes("15");
    setLessonUrl("");
    setLessonDescription("");
    setLessonFree(false);
    setLessonError(null);
    setLessonConflict(false);
    setLessonModalOpen(true);
  };

  const handleOpenEditLesson = (sectionId: number, lesson: Lesson) => {
    setActiveSectionId(sectionId);
    setEditingLesson(lesson);
    setLessonTitle(lesson.title);
    setLessonType(lesson.videoUrl ? "VIDEO" : "ARTICLE");
    setLessonMinutes(Math.round((lesson.durationSeconds || 0) / 60).toString() || "15");
    setLessonUrl(lesson.videoUrl || "");
    setLessonDescription(lesson.description || "");
    setLessonFree(!!lesson.freePreview);
    setLessonError(null);
    setLessonConflict(false);
    setLessonModalOpen(true);
  };

  const handleReloadLatestLesson = async () => {
    if (!editingLesson) return;
    setReloadingCurriculum(true);
    try {
      const freshSections = await fetchData();
      let latestLesson: Lesson | undefined;
      let latestSectionId: number | null = null;
      freshSections?.forEach((sec) => {
        const found = sec.lessons?.find((l) => l.id === editingLesson.id);
        if (found) {
          latestLesson = found;
          latestSectionId = sec.id;
        }
      });

      if (!latestLesson) {
        setLessonModalOpen(false);
        setEditingLesson(null);
        setLessonConflict(false);
        setLessonError(null);
        toast.info("Bài học này đã bị quản trị viên khác xóa.");
        return;
      }

      if (latestSectionId !== null) setActiveSectionId(latestSectionId);
      setEditingLesson(latestLesson);
      setLessonTitle(latestLesson.title);
      setLessonType(latestLesson.videoUrl ? "VIDEO" : "ARTICLE");
      setLessonMinutes(Math.round((latestLesson.durationSeconds || 0) / 60).toString() || "15");
      setLessonUrl(latestLesson.videoUrl || "");
      setLessonDescription(latestLesson.description || "");
      setLessonFree(!!latestLesson.freePreview);
      setLessonError(null);
      setLessonConflict(false);
      toast.info("Đã cập nhật dữ liệu bài học mới nhất!");
    } finally {
      setReloadingCurriculum(false);
    }
  };

  const handleSaveLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    setLessonError(null);
    setLessonConflict(false);

    if (!lessonTitle.trim()) {
      setLessonError("Vui lòng nhập tiêu đề bài học.");
      return;
    }
    if (!activeSectionId) return;

    setSubmitting(true);
    const durationSeconds = (parseInt(lessonMinutes, 10) || 0) * 60;
    const currentSection = sections.find((s) => s.id === activeSectionId);
    const nextOrder = currentSection?.lessons?.length
      ? Math.max(...currentSection.lessons.map((l) => l.orderIndex || 1)) + 1
      : 1;

    try {
      if (editingLesson) {
        await api.put(`/services/course/api/lessons/${editingLesson.id}`, {
          title: lessonTitle.trim(),
          description: lessonDescription.trim() || "",
          videoUrl: lessonType === "VIDEO" ? (lessonUrl.trim() || "") : "",
          durationSeconds,
          orderIndex: editingLesson.orderIndex,
          freePreview: lessonFree,
          status: editingLesson.status || "PUBLISHED",
          version: editingLesson.version,
        });
        toast.success("Đã cập nhật bài học!");
      } else {
        await api.post(`/services/course/api/sections/${activeSectionId}/lessons`, {
          title: lessonTitle.trim(),
          description: lessonDescription.trim() || "",
          videoUrl: lessonType === "VIDEO" ? (lessonUrl.trim() || "") : "",
          durationSeconds,
          orderIndex: nextOrder,
          freePreview: lessonFree,
          status: "PUBLISHED",
        });
        toast.success("Đã thêm bài học mới!");
      }
      setLessonModalOpen(false);
      setEditingLesson(null);
      fetchData();
    } catch (err: any) {
      const msg = getErrorMessage(err);
      setLessonError(msg);
      if (err?.response?.status === 409 && editingLesson) {
        setLessonConflict(true);
        fetchData();
      } else {
        toast.error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleMoveLesson = async (sec: Section, lessonIndex: number, direction: -1 | 1) => {
    if (reordering) return;
    const targetIndex = lessonIndex + direction;
    if (targetIndex < 0 || targetIndex >= sec.lessons.length) return;

    const reordered = [...sec.lessons];
    const temp = reordered[lessonIndex];
    reordered[lessonIndex] = reordered[targetIndex];
    reordered[targetIndex] = temp;

    setReordering(true);
    try {
      await api.put(
        `/services/course/api/sections/${sec.id}/lessons/reorder`,
        reordered.map((l) => l.id)
      );
      await fetchData();
    } catch (err: any) {
      toast.error(getErrorMessage(err) || "Không thể thay đổi thứ tự bài học.");
      await fetchData();
    } finally {
      setReordering(false);
    }
  };

  const handleDeleteLesson = (lesson: Lesson) => {
    setConfirmModal({
      open: true,
      title: "Xóa bài học này?",
      description: `Bài học "${lesson.title}" sẽ bị xóa khỏi chương. Thao tác này không thể hoàn tác.`,
      onConfirm: async () => {
        if (confirmLoading) return;
        setConfirmLoading(true);
        try {
          await api.delete(`/services/course/api/lessons/${lesson.id}`);
          toast.success("Đã xóa bài học!");
          await fetchData();
        } catch (err: any) {
          toast.error(getErrorMessage(err));
        } finally {
          setConfirmLoading(false);
          setConfirmModal((prev) => ({ ...prev, open: false }));
        }
      },
    });
  };

  const loadLessonResources = async (lessonId: number) => {
    setLoadingResources(true);
    try {
      const res = await api.get(`/services/course/api/lessons/${lessonId}/resources?page=0&size=50`);
      setLessonResources(Array.isArray(res.data) ? res.data : res.data?.content || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setLessonResources([]);
    } finally {
      setLoadingResources(false);
    }
  };

  const handleOpenResourceModal = (lesson: Lesson) => {
    setResourceLesson(lesson);
    setEditingResource(null);
    setResourceTitle("");
    setResourceUrl("");
    setResourceType("DOCUMENT_PDF");
    setResourceError(null);
    setResourceModalOpen(true);
    void loadLessonResources(lesson.id);
  };

  const handleSaveResource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resourceLesson) return;
    if (!resourceTitle.trim() || !resourceUrl.trim()) {
      setResourceError("Vui lòng nhập tiêu đề và đường dẫn tài liệu.");
      return;
    }
    if (!/^https?:\/\//i.test(resourceUrl.trim())) {
      setResourceError("Đường dẫn tài liệu phải bắt đầu bằng http:// hoặc https://");
      return;
    }
    setSavingResource(true);
    setResourceError(null);
    try {
      const payload = {
        title: resourceTitle.trim(),
        resourceUrl: resourceUrl.trim(),
        resourceType,
      };
      if (editingResource) {
        await api.put(`/services/course/api/lesson-resources/${editingResource.id}`, payload);
        toast.success("Đã cập nhật tài liệu!");
      } else {
        await api.post(`/services/course/api/lessons/${resourceLesson.id}/resources`, payload);
        toast.success("Đã thêm tài liệu mới!");
      }
      setEditingResource(null);
      setResourceTitle("");
      setResourceUrl("");
      setResourceType("DOCUMENT_PDF");
      await loadLessonResources(resourceLesson.id);
    } catch (err) {
      setResourceError(getErrorMessage(err));
    } finally {
      setSavingResource(false);
    }
  };

  const handleDeleteResource = async (resId: number) => {
    if (!resourceLesson) return;
    try {
      await api.delete(`/services/course/api/lesson-resources/${resId}`);
      toast.success("Đã xóa tài liệu!");
      await loadLessonResources(resourceLesson.id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) {
    return (
      <div className="py-24 text-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-500">Đang tải giáo trình và danh sách bài giảng...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/courses"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors mb-2"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Danh sách khóa học</span>
          </Link>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Chương &amp; bài học: {course?.title}
          </h1>
          <p className="text-sm text-slate-600 mt-1 flex items-center gap-2">
            <span>{sections.length} chương</span>
            <span>•</span>
            <span>{totalLessons} bài học</span>
            <span>•</span>
            <span>{totalMinutes} phút tổng lượng video</span>
          </p>
        </div>

        <button
          onClick={handleOpenAddChapter}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-200 transition-[background-color,color,transform] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm chương mới</span>
        </button>
      </div>

      {/* Chapters List */}
      {sections.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-12 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <h2 className="font-bold text-base text-slate-900">Khóa học chưa có chương nào</h2>
          <p className="text-sm text-slate-600 max-w-sm mx-auto">
            Tạo chương đầu tiên, sau đó thêm các bài học video hoặc bài đọc vào từng chương để học viên bắt đầu học tập.
          </p>
          <button
            onClick={handleOpenAddChapter}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-200 transition-colors mt-2"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm chương đầu tiên</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {sections.map((sec, secIdx) => (
            <div
              key={sec.id}
              className="border-b border-slate-200"
            >
              {/* Section Header */}
              <div className="p-4 sm:px-6 border-b border-slate-200/60 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="px-2.5 py-1 rounded-md bg-indigo-100 text-indigo-800 text-xs font-bold shrink-0">
                    Chương {secIdx + 1}
                  </span>
                  <h2 className="text-sm font-bold text-slate-900 truncate">{sec.title}</h2>
                  <span className="text-xs text-slate-600 font-medium shrink-0">
                    ({sec.lessons?.length || 0} bài học)
                  </span>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={reordering || secIdx === 0}
                    onClick={() => handleMoveChapter(secIdx, -1)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    title="Chuyển chương lên"
                  >
                    <ChevronUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={reordering || secIdx === sections.length - 1}
                    onClick={() => handleMoveChapter(secIdx, 1)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                    title="Chuyển chương xuống"
                  >
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEditChapter(sec)}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors ml-1"
                    title="Đổi tên chương"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteChapter(sec)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                    title="Xóa chương"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Lessons List inside Section */}
              <div className="divide-y divide-slate-100">
                {sec.lessons && sec.lessons.length > 0 ? (
                  sec.lessons.map((lesson, lIdx) => {
                    const isVideo = !!lesson.videoUrl;
                    const durationMin = Math.round((lesson.durationSeconds || 0) / 60);

                    return (
                      <div
                        key={lesson.id}
                        className="p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/50 transition-colors"
                      >
                        <div className="flex items-center gap-3.5 min-w-0 flex-1">
                          <span className="text-xs font-mono font-bold text-slate-400 w-5 text-right shrink-0">
                            {lIdx + 1}
                          </span>
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              isVideo ? "bg-indigo-50 text-indigo-600" : "bg-amber-50 text-amber-600"
                            }`}
                          >
                            {isVideo ? <Video className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900 truncate">{lesson.title}</p>
                            <p className="text-xs text-slate-600 flex items-center gap-1.5 mt-0.5">
                              <span>{isVideo ? "Video" : "Bài đọc"}</span>
                              <span>•</span>
                              <span>{durationMin} phút</span>
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {lesson.freePreview && (
                            <span className="px-2 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                              Học thử miễn phí
                            </span>
                          )}

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              disabled={reordering || lIdx === 0}
                              onClick={() => handleMoveLesson(sec, lIdx, -1)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              title="Chuyển bài học lên"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={reordering || lIdx === sec.lessons.length - 1}
                              onClick={() => handleMoveLesson(sec, lIdx, 1)}
                              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              title="Chuyển bài học xuống"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenResourceModal(lesson)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Quản lý tài liệu đính kèm"
                              aria-label="Quản lý tài liệu đính kèm"
                            >
                              <Paperclip className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditLesson(sec.id, lesson)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors ml-1"
                              title="Sửa bài học"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteLesson(lesson)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Xóa bài học"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="p-4 sm:px-6 text-sm text-slate-600">
                    Chương này chưa có bài học nào. Hãy bấm nút &quot;Thêm bài học&quot; bên dưới.
                  </div>
                )}
              </div>

              {/* Add lesson button at the bottom of each section */}
              <div className="p-3 sm:px-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => handleOpenAddLesson(sec.id)}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-700 active:scale-[0.98] transition-[color,transform]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm bài học vào chương này</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* MODAL: Thêm / Sửa Chương học */}
      {chapterModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-base text-slate-900">
                {editingChapter ? "Đổi tên chương học" : "Thêm chương học mới"}
              </h2>
              <button
                onClick={() => setChapterModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveChapter} className="space-y-4 text-xs" noValidate>
              {chapterError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{chapterError}</span>
                  </div>
                  {chapterConflict && editingChapter && (
                    <button
                      type="button"
                      onClick={handleReloadLatestChapter}
                      disabled={reloadingCurriculum}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-red-100/60 border border-red-300 text-red-800 font-semibold rounded-lg transition-colors disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${reloadingCurriculum ? "animate-spin" : ""}`} />
                      <span>{reloadingCurriculum ? "Đang tải lại..." : "Tải lại giáo trình mới nhất"}</span>
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Tên chương học:</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Làm quen với Spring Boot..."
                  value={chapterTitle}
                  onChange={(e) => {
                    setChapterTitle(e.target.value);
                    if (chapterError && !chapterConflict) setChapterError(null);
                  }}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setChapterModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bold rounded-xl shadow-md shadow-indigo-100 disabled:opacity-50"
                >
                  {submitting ? "Đang lưu..." : "Lưu chương học"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Thêm / Sửa Bài học */}
      {lessonModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-base text-slate-900">
                {editingLesson ? "Sửa bài học" : "Thêm bài học mới"}
              </h2>
              <button
                onClick={() => setLessonModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLesson} className="space-y-4 text-xs" noValidate>
              {lessonError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{lessonError}</span>
                  </div>
                  {lessonConflict && editingLesson && (
                    <button
                      type="button"
                      onClick={handleReloadLatestLesson}
                      disabled={reloadingCurriculum}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-red-100/60 border border-red-300 text-red-800 font-semibold rounded-lg transition-colors disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${reloadingCurriculum ? "animate-spin" : ""}`} />
                      <span>{reloadingCurriculum ? "Đang tải lại..." : "Tải lại giáo trình mới nhất"}</span>
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Tiêu đề bài học:</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Xây dựng REST Controller..."
                  value={lessonTitle}
                  onChange={(e) => {
                    setLessonTitle(e.target.value);
                    if (lessonError && !lessonConflict) setLessonError(null);
                  }}
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Loại bài học:</label>
                  <select
                    value={lessonType}
                    onChange={(e) => setLessonType(e.target.value as any)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-semibold"
                  >
                    <option value="VIDEO">Video</option>
                    <option value="ARTICLE">Bài đọc</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Thời lượng (phút):</label>
                  <input
                    type="number"
                    min="1"
                    placeholder="15"
                    value={lessonMinutes}
                    onChange={(e) => setLessonMinutes(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {lessonType === "VIDEO" ? (
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">
                    Đường dẫn Video (Link MP4 hoặc YouTube):
                  </label>
                  <input
                    type="url"
                    placeholder="https://vjs.zencdn.net/v/oceans.mp4 hoặc https://www.youtube.com/watch?v=..."
                    value={lessonUrl}
                    onChange={(e) => setLessonUrl(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono text-[11px]"
                  />
                  <p className="max-w-prose text-xs leading-relaxed text-slate-600">
                    Video MP4/WebM phát trực tiếp; URL YouTube mở bằng trình phát tương thích.
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Tóm tắt nội dung bài đọc:</label>
                  <textarea
                    rows={4}
                    placeholder="Nhập nội dung bài giảng tóm tắt..."
                    value={lessonDescription}
                    onChange={(e) => setLessonDescription(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              )}

              <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={lessonFree}
                  onChange={(e) => setLessonFree(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-700">
                  Cho phép học viên học thử miễn phí (Free Preview)
                </span>
              </label>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLessonModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] text-white font-bold rounded-xl shadow-md shadow-indigo-100 disabled:opacity-50"
                >
                  {submitting ? "Đang lưu..." : "Lưu bài học"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CUSTOM CONFIRM DIALOG */}
      {confirmModal.open && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-sm w-full shadow-xl space-y-4 animate-in fade-in zoom-in-95 duration-200">
            <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-base text-slate-900">{confirmModal.title}</h2>
              <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                {confirmModal.description}
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                disabled={confirmLoading}
                onClick={() => setConfirmModal((prev) => ({ ...prev, open: false }))}
                className="px-4 py-2 border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold rounded-xl text-xs disabled:opacity-50"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={confirmLoading}
                onClick={confirmModal.onConfirm}
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold rounded-xl text-xs shadow-md shadow-rose-100 disabled:opacity-50"
              >
                {confirmLoading ? "Đang xóa..." : "Xác nhận xóa"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Lesson Resources */}
      {resourceModalOpen && resourceLesson && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lesson-resources-modal-title"
        >
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-xl w-full shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 id="lesson-resources-modal-title" className="font-bold text-base text-slate-900">
                  Tài liệu đính kèm
                </h2>
                <p className="text-xs text-slate-500 truncate max-w-md">{resourceLesson.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setResourceModalOpen(false)}
                aria-label="Đóng hộp thoại tài liệu"
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2">
              {loadingResources ? (
                <p className="text-xs text-slate-500">Đang tải danh sách tài liệu...</p>
              ) : lessonResources.length === 0 ? (
                <p className="text-xs text-slate-500 py-2">Chưa có tài liệu nào cho bài học này.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-2xl">
                  {lessonResources.map((item) => (
                    <div key={item.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">{item.title}</p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {item.resourceType} • {item.resourceUrl}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {/^https?:\/\//i.test(item.resourceUrl) && (
                          <a
                            href={item.resourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg"
                            title="Mở liên kết"
                            aria-label="Mở liên kết"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingResource(item);
                            setResourceTitle(item.title);
                            setResourceUrl(item.resourceUrl);
                            setResourceType(item.resourceType);
                            setResourceError(null);
                          }}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 rounded-lg"
                          title="Sửa tài liệu"
                          aria-label="Sửa tài liệu"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteResource(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg"
                          title="Xóa tài liệu"
                          aria-label="Xóa tài liệu"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <form onSubmit={handleSaveResource} className="space-y-3 pt-3 border-t border-slate-100 text-xs" noValidate>
              <h3 className="font-bold text-slate-800">
                {editingResource ? "Cập nhật tài liệu" : "Thêm tài liệu mới"}
              </h3>
              {resourceError && (
                <div role="alert" className="p-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{resourceError}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="res-title" className="font-semibold text-slate-700">Tiêu đề tài liệu</label>
                  <input
                    id="res-title"
                    type="text"
                    maxLength={200}
                    value={resourceTitle}
                    onChange={(e) => setResourceTitle(e.target.value)}
                    placeholder="VD: Slide chương 1 (PDF)"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="res-type" className="font-semibold text-slate-700">Loại tài liệu</label>
                  <select
                    id="res-type"
                    value={resourceType}
                    onChange={(e) => setResourceType(e.target.value as LessonResourceItem["resourceType"])}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="DOCUMENT_PDF">Tài liệu PDF</option>
                    <option value="SLIDE">Slide bài giảng</option>
                    <option value="SOURCE_CODE">Mã nguồn</option>
                    <option value="EXTERNAL_LINK">Liên kết tham khảo</option>
                  </select>
                </div>
              </div>
              <div className="space-y-1">
                <label htmlFor="res-url" className="font-semibold text-slate-700">Đường dẫn (URL)</label>
                <input
                  id="res-url"
                  type="url"
                  maxLength={2048}
                  value={resourceUrl}
                  onChange={(e) => setResourceUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                {editingResource && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingResource(null);
                      setResourceTitle("");
                      setResourceUrl("");
                      setResourceType("DOCUMENT_PDF");
                    }}
                    className="px-3.5 py-2 border border-slate-200 text-slate-600 rounded-xl font-semibold hover:bg-slate-50"
                  >
                    Hủy sửa
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingResource}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl"
                >
                  {savingResource ? "Đang lưu..." : editingResource ? "Lưu thay đổi" : "Thêm tài liệu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
