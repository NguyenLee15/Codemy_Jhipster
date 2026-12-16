"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2, BookOpen, ExternalLink, X, AlertCircle, Check, Pencil, RefreshCw } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { formatVND } from "@/lib/utils";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { toast } from "sonner";

export default function AdminCoursesPage() {
  const [courses, setCourses] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal Create / Edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<any | null>(null);
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [price, setPrice] = useState("2000");
  const [level, setLevel] = useState("ALL_LEVELS");
  const [status, setStatus] = useState("PUBLISHED");
  const [categoryId, setCategoryId] = useState("");
  const [thumbnailUrl, setThumbnailUrl] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [versionConflict, setVersionConflict] = useState(false);
  const [reloadingLatest, setReloadingLatest] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id: number | null; title: string; loading: boolean }>({
    open: false,
    id: null,
    title: "",
    loading: false,
  });

  const [page, setPage] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 20;

  const fetchCourses = useCallback(async (targetPage = page) => {
    try {
      const res = await api.get(`/services/course/api/courses/admin?page=${targetPage}&size=${pageSize}`);
      const list = Array.isArray(res.data) ? res.data : (res.data?.content || []);
      const rawTotal = res.headers?.["x-total-count"];
      const parsedTotal = rawTotal != null && rawTotal !== "" ? Number(rawTotal) : NaN;
      setTotalItems(Number.isFinite(parsedTotal) ? parsedTotal : list.length);
      setCourses(list);
    } catch (err) {
      console.error("Lỗi lấy danh sách khóa học admin:", err);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void fetchCourses(page);
  }, [fetchCourses, page]);

  useEffect(() => {
    // Load categories
    api.get("/services/course/api/categories?page=0&size=100").then((res) => {
      setCategories(Array.isArray(res.data) ? res.data : []);
      if (res.data && res.data[0]) {
        setCategoryId(res.data[0].id.toString());
      }
    }).catch(() => {});
  }, []);

  const openCreateModal = () => {
    setEditingCourse(null);
    setTitle("");
    setSlug("");
    setSubtitle("");
    setPrice("2000");
    setLevel("ALL_LEVELS");
    setStatus("PUBLISHED");
    setCategoryId(categories[0]?.id?.toString() || "1");
    setThumbnailUrl("");
    setFormError(null);
    setVersionConflict(false);
    setModalOpen(true);
  };

  const openEditModal = (c: any) => {
    setEditingCourse(c);
    setTitle(c.title || "");
    setSlug(c.slug || "");
    setSubtitle(c.subtitle || "");
    setPrice(c.price !== undefined ? c.price.toString() : "0");
    setLevel(c.level || "ALL_LEVELS");
    setStatus(c.status || "PUBLISHED");
    setCategoryId(c.categoryId ? c.categoryId.toString() : (categories[0]?.id?.toString() || "1"));
    setThumbnailUrl(c.thumbnailUrl || "");
    setFormError(null);
    setVersionConflict(false);
    setModalOpen(true);
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    // Tự động sinh slug nếu đang tạo mới khóa học
    if (!editingCourse) {
      const generated = val
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[đĐ]/g, "d")
        .replace(/[^a-z0-9\s-]/g, "")
        .trim()
        .replace(/\s+/g, "-");
      setSlug(generated);
    }
  };

  const handleReloadLatestCourse = async () => {
    if (!editingCourse) return;
    setReloadingLatest(true);
    try {
      const res = await api.get(`/services/course/api/courses/${editingCourse.id}`);
      openEditModal(res.data);
      fetchCourses();
      toast.info("Đã tải lại dữ liệu mới nhất của khóa học.");
    } catch (err: any) {
      setFormError(getErrorMessage(err));
    } finally {
      setReloadingLatest(false);
    }
  };

  const handleSaveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setVersionConflict(false);
    if (!title.trim() || !slug.trim()) {
      setFormError("Vui lòng điền đầy đủ tiêu đề khóa học và đường dẫn slug");
      return;
    }

    setSubmitting(true);
    const payload: Record<string, any> = {
      title: title.trim(),
      slug: slug.trim(),
      subtitle: subtitle.trim(),
      price: parseFloat(price) || 0,
      level,
      categoryId: parseInt(categoryId, 10) || 1,
      thumbnailUrl: thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800",
      status,
    };
    if (editingCourse) {
      payload.version = editingCourse.version;
    }

    try {
      if (editingCourse) {
        await api.put(`/services/course/api/courses/${editingCourse.id}`, payload);
        toast.success("Cập nhật khóa học thành công!");
      } else {
        await api.post("/services/course/api/courses", payload);
        toast.success("Tạo khóa học thành công!");
      }
      setModalOpen(false);
      setEditingCourse(null);
      setVersionConflict(false);
      fetchCourses();
    } catch (err: any) {
      setFormError(getErrorMessage(err));
      if (err?.response?.status === 409 && editingCourse) {
        setVersionConflict(true);
        fetchCourses();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = (id: number, courseTitle: string) => {
    setConfirmDelete({ open: true, id, title: courseTitle, loading: false });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete.id) return;
    setConfirmDelete((prev) => ({ ...prev, loading: true }));
    try {
      await api.delete(`/services/course/api/courses/${confirmDelete.id}`);
      toast.success("Đã xóa khóa học!");
      setConfirmDelete({ open: false, id: null, title: "", loading: false });
      fetchCourses();
    } catch (err: any) {
      toast.error(getErrorMessage(err));
      setConfirmDelete((prev) => ({ ...prev, loading: false }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Quản lý Khóa học</h1>
          <p className="text-sm text-slate-600 mt-1">Danh sách, biên tập nội dung và mở bán các khóa học.</p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-200 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm khóa học mới</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500">Đang tải danh sách khóa học...</p>
        </div>
      ) : (
        <div className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Khóa học</th>
                  <th className="py-3 px-4">Cấp độ</th>
                  <th className="py-3 px-4">Học phí</th>
                  <th className="py-3 px-4 whitespace-nowrap min-w-[120px]">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {courses.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={c.thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800"}
                          alt={c.title}
                          className="w-10 h-10 rounded-lg object-cover bg-slate-100 flex-shrink-0"
                        />
                        <div>
                          <p className="font-bold text-slate-900 line-clamp-1">{c.title}</p>
                          <p className="text-xs text-slate-600 font-mono">/{c.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-600">
                      {c.level === "BEGINNER"
                        ? "Cơ bản"
                        : c.level === "INTERMEDIATE"
                        ? "Trung cấp"
                        : c.level === "ADVANCED"
                        ? "Nâng cao"
                        : "Mọi cấp độ"}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-indigo-600 whitespace-nowrap">{formatVND(c.price)}</td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-bold ${
                        c.status === "PUBLISHED"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          c.status === "PUBLISHED" ? "bg-emerald-500" : "bg-slate-400"
                        }`} />
                        <span>{c.status === "PUBLISHED" ? "Đang mở bán" : "Bản nháp"}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <Link
                          href={`/admin/courses/${c.id}/curriculum`}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-indigo-700 font-semibold text-xs transition-colors shadow-sm"
                        >
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Chương &amp; bài học</span>
                        </Link>
                        <button
                          onClick={() => openEditModal(c)}
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                          title="Chỉnh sửa thông tin khóa học"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <a
                          href={`/courses/${c.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-slate-100 rounded-lg"
                          title="Xem trang học viên"
                        >
                          <ExternalLink className="w-4 h-4" />
                        </a>
                        <button
                          onClick={() => handleDelete(c.id, c.title)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg"
                          title="Xóa khóa học"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {totalItems > pageSize && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 text-xs">
              <span className="text-slate-500 tabular-nums">
                Trang {page + 1} / {Math.max(1, Math.ceil(totalItems / pageSize))} ({totalItems} khóa học)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => {
                    const next = Math.max(0, page - 1);
                    setPage(next);
                    void fetchCourses(next);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 disabled:opacity-40"
                >
                  Trang trước
                </button>
                <button
                  type="button"
                  disabled={(page + 1) * pageSize >= totalItems}
                  onClick={() => {
                    const next = page + 1;
                    setPage(next);
                    void fetchCourses(next);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 disabled:opacity-40"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modal Add / Edit Course */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-base text-slate-900">
                {editingCourse ? "Chỉnh sửa thông tin khóa học" : "Tạo khóa học mới"}
              </h3>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} className="space-y-4 text-xs" noValidate>
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                  {versionConflict && editingCourse && (
                    <button
                      type="button"
                      onClick={handleReloadLatestCourse}
                      disabled={reloadingLatest}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-red-100/60 border border-red-300 text-red-800 font-semibold rounded-lg transition-colors disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${reloadingLatest ? "animate-spin" : ""}`} />
                      <span>{reloadingLatest ? "Đang tải lại..." : "Tải lại dữ liệu mới nhất"}</span>
                    </button>
                  )}
                </div>
              )}

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Tên khóa học:</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Lập trình Spring Boot chuyên sâu"
                  value={title}
                  onChange={(e) => {
                    handleTitleChange(e.target.value);
                    if (formError && !versionConflict) setFormError(null);
                  }}
                  className={`w-full p-2.5 rounded-xl transition-colors focus:outline-none focus:ring-2 ${
                    formError && !title.trim()
                      ? "bg-red-50/20 border border-red-400 text-red-900 focus:border-red-500 focus:ring-red-500/20"
                      : "bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Đường dẫn Slug (URL):</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Mô tả ngắn (Subtitle):</label>
                <input
                  type="text"
                  placeholder="Xây dựng RESTful API chuẩn Clean Architecture"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Học phí (VNĐ):</label>
                  <input
                    type="number"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-bold text-indigo-600"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Cấp độ:</label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="ALL_LEVELS">Mọi cấp độ</option>
                    <option value="BEGINNER">Cơ bản</option>
                    <option value="INTERMEDIATE">Trung cấp</option>
                    <option value="ADVANCED">Nâng cao</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {categories.length > 0 && (
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Danh mục:</label>
                    <select
                      value={categoryId}
                      onChange={(e) => setCategoryId(e.target.value)}
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    >
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Trạng thái:</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                  >
                    <option value="PUBLISHED">Đang mở bán (PUBLISHED)</option>
                    <option value="DRAFT">Bản nháp (DRAFT)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Ảnh Thumbnail URL (tùy chọn):</label>
                <input
                  type="text"
                  placeholder="https://..."
                  value={thumbnailUrl}
                  onChange={(e) => setThumbnailUrl(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-semibold hover:bg-slate-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl font-bold flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>{submitting ? "Đang lưu..." : (editingCourse ? "Lưu thay đổi" : "Tạo khóa học")}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal
        open={confirmDelete.open}
        title="Xóa khóa học?"
        description={`Bạn có chắc chắn muốn xóa khóa học "${confirmDelete.title}"?`}
        confirmLabel="Xóa khóa học"
        loading={confirmDelete.loading}
        onConfirm={handleConfirmDelete}
        onClose={() => setConfirmDelete((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
