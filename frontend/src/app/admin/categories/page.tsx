"use client";

import React, { useEffect, useState } from "react";
import { Plus, Trash2, X, Check, AlertCircle, Pencil, FolderPlus, FolderTree, Folder, RefreshCw } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { toast } from "sonner";

interface CategoryItem {
  id: number;
  parentId: number | null;
  parentName?: string | null;
  name: string;
  slug: string;
  description?: string;
  active?: boolean;
  isActive?: boolean;
  version?: number;
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal create/edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [versionConflict, setVersionConflict] = useState(false);
  const [reloadingLatest, setReloadingLatest] = useState(false);

  const fetchCategories = async () => {
    try {
      const res = await api.get("/services/course/api/categories?page=0&size=100");
      const list = Array.isArray(res.data) ? res.data : (res.data?.content || []);
      setCategories(list);
    } catch (err) {
      console.error("Lỗi lấy danh mục:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const generateSlug = (val: string) => {
    return val
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-");
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!editingCategory) {
      setSlug(generateSlug(val));
    }
  };

  const openCreateModal = (presetParentId?: number) => {
    setEditingCategory(null);
    setName("");
    setSlug("");
    setDescription("");
    setParentId(presetParentId ? String(presetParentId) : "");
    setFormError(null);
    setVersionConflict(false);
    setModalOpen(true);
  };

  const openEditModal = (cat: CategoryItem) => {
    setEditingCategory(cat);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || "");
    setParentId(cat.parentId ? String(cat.parentId) : "");
    setFormError(null);
    setVersionConflict(false);
    setModalOpen(true);
  };

  const handleReloadLatestCategory = async () => {
    if (!editingCategory) return;
    setReloadingLatest(true);
    try {
      const res = await api.get(`/services/course/api/categories/${editingCategory.id}`);
      const latest: CategoryItem = res.data;
      setEditingCategory(latest);
      setName(latest.name || "");
      setSlug(latest.slug || "");
      setDescription(latest.description || "");
      setParentId(latest.parentId ? String(latest.parentId) : "");
      setFormError(null);
      setVersionConflict(false);
      toast.info("Đã tải lại dữ liệu danh mục mới nhất!");
      fetchCategories();
    } catch (err: any) {
      if (err?.response?.status === 404) {
        setModalOpen(false);
        setEditingCategory(null);
        setVersionConflict(false);
        toast.info("Danh mục này đã bị quản trị viên khác xóa.");
        fetchCategories();
      } else {
        toast.error(getErrorMessage(err));
      }
    } finally {
      setReloadingLatest(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setVersionConflict(false);
    if (!name.trim() || !slug.trim()) {
      setFormError("Vui lòng điền đầy đủ tên danh mục và slug");
      return;
    }

    const payload: Record<string, any> = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim(),
      parentId: parentId ? Number(parentId) : null,
      active: true,
    };
    if (editingCategory) {
      payload.version = editingCategory.version;
    }

    setSubmitting(true);
    try {
      if (editingCategory) {
        await api.put(`/services/course/api/categories/${editingCategory.id}`, payload);
        toast.success("Cập nhật danh mục thành công!");
      } else {
        await api.post("/services/course/api/categories", payload);
        toast.success("Tạo danh mục mới thành công!");
      }
      setModalOpen(false);
      setEditingCategory(null);
      setVersionConflict(false);
      fetchCategories();
    } catch (err: any) {
      setFormError(getErrorMessage(err));
      if (err?.response?.status === 409 && editingCategory) {
        setVersionConflict(true);
        fetchCategories();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const [confirmDelete, setConfirmDelete] = useState<{ open: boolean; id: number | null; name: string; loading: boolean }>({
    open: false,
    id: null,
    name: "",
    loading: false,
  });

  const handleDelete = (id: number, catName: string) => {
    setConfirmDelete({ open: true, id, name: catName, loading: false });
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete.id) return;
    setConfirmDelete((prev) => ({ ...prev, loading: true }));
    try {
      await api.delete(`/services/course/api/categories/${confirmDelete.id}`);
      toast.success("Đã xóa danh mục!");
      setConfirmDelete({ open: false, id: null, name: "", loading: false });
      fetchCategories();
    } catch (err: any) {
      toast.error(getErrorMessage(err));
      setConfirmDelete((prev) => ({ ...prev, loading: false }));
    }
  };

  // Danh mục gốc (dùng làm lựa chọn cho Danh mục cha)
  const rootCategories = categories.filter((c) => !c.parentId);

  // Sắp xếp dạng cây để hiển thị trên bảng: danh mục cha đi trước, các con ngay bên dưới
  const hierarchicalCategories: CategoryItem[] = [];
  rootCategories.forEach((root) => {
    hierarchicalCategories.push(root);
    const children = categories.filter((c) => c.parentId === root.id);
    hierarchicalCategories.push(...children);
  });
  // Thêm các danh mục con nếu có parentId nhưng không tìm thấy root trong danh sách hiện tại
  categories.forEach((c) => {
    if (c.parentId && !hierarchicalCategories.some((item) => item.id === c.id)) {
      hierarchicalCategories.push(c);
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Quản lý Danh mục</h1>
          <p className="text-sm text-slate-600 mt-1">Cấu trúc cây danh mục cha - con định hướng khóa học.</p>
        </div>

        <button
          onClick={() => openCreateModal()}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm danh mục mới</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500">Đang tải danh mục...</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-4">Tên danh mục</th>
                  <th className="py-3.5 px-4">Slug</th>
                  <th className="py-3.5 px-4">Cấp bậc / Phân cấp</th>
                  <th className="py-3.5 px-4">Mô tả</th>
                  <th className="py-3.5 px-4 whitespace-nowrap min-w-[130px]">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {hierarchicalCategories.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-slate-400">
                      Chưa có danh mục nào. Bấm &quot;Thêm danh mục mới&quot; để tạo.
                    </td>
                  </tr>
                ) : (
                  hierarchicalCategories.map((c) => {
                    const isChild = !!c.parentId;
                    return (
                      <tr
                        key={c.id}
                        className={`transition-colors ${
                          isChild ? "bg-slate-50/40 hover:bg-indigo-50/30" : "hover:bg-slate-50/70"
                        }`}
                      >
                        <td className="py-3.5 px-4">
                          <div className={`flex items-center gap-2 ${isChild ? "pl-6" : ""}`}>
                            {isChild ? (
                              <div className="flex items-center text-slate-400">
                                <span className="text-slate-300 font-mono text-xs">└─</span>
                                <Folder className="w-3.5 h-3.5 ml-1 text-slate-400" />
                              </div>
                            ) : (
                              <FolderTree className="w-4 h-4 text-indigo-600 shrink-0" />
                            )}
                            <span
                              className={`${
                                isChild ? "font-semibold text-slate-700" : "font-black text-slate-900 text-sm"
                              }`}
                            >
                              {c.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-700">/{c.slug}</td>
                        <td className="py-3.5 px-4">
                          {isChild ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              <span>Con của:</span>
                              <strong className="font-bold">{c.parentName || `Cha #${c.parentId}`}</strong>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                              <span>Danh mục gốc (Cha)</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">{c.description || "—"}</td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {c.active !== false && c.isActive !== false ? (
                            <span className="inline-flex items-center whitespace-nowrap text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mr-1.5" />
                              <span>Hoạt động</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center whitespace-nowrap text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 mr-1.5" />
                              <span>Tạm ẩn</span>
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-1">
                            {!isChild && (
                              <button
                                onClick={() => openCreateModal(c.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition-colors"
                                title="Thêm danh mục con cho mục này"
                              >
                                <FolderPlus className="w-3.5 h-3.5" />
                                <span>Thêm con</span>
                              </button>
                            )}

                            <button
                              onClick={() => openEditModal(c)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Sửa danh mục"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            <button
                              onClick={() => handleDelete(c.id, c.name)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                              title="Xóa danh mục"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
          </table>
        </div>
      )}

      {/* Modal Add / Edit Category */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-base text-slate-900">
                {editingCategory ? `Sửa danh mục: ${editingCategory.name}` : "Tạo danh mục mới"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 text-xs" noValidate>
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs space-y-2">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span>{formError}</span>
                  </div>
                  {versionConflict && editingCategory && (
                    <button
                      type="button"
                      onClick={handleReloadLatestCategory}
                      disabled={reloadingLatest}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-red-100/60 border border-red-300 text-red-800 font-semibold rounded-lg transition-colors disabled:opacity-60"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${reloadingLatest ? "animate-spin" : ""}`} />
                      <span>{reloadingLatest ? "Đang tải lại..." : "Tải lại dữ liệu mới nhất"}</span>
                    </button>
                  )}
                </div>
              )}

              {/* Danh mục cha select */}
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 flex items-center justify-between">
                  <span>Danh mục cha (Tùy chọn):</span>
                  <span className="text-xs text-slate-600 font-normal">Để trống nếu là mục gốc</span>
                </label>
                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-800 font-medium focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                >
                  <option value="">-- Danh mục gốc (Không có cha) --</option>
                  {rootCategories
                    .filter((rc) => !editingCategory || rc.id !== editingCategory.id)
                    .map((rc) => (
                      <option key={rc.id} value={rc.id}>
                        📁 {rc.name}
                      </option>
                    ))}
                </select>
                <p className="text-xs text-slate-600">
                  {parentId
                    ? "Danh mục này sẽ trở thành danh mục con trực thuộc mục cha đã chọn."
                    : "Đây sẽ là danh mục gốc cao nhất hiển thị trên thanh điều hướng."}
                </p>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Tên danh mục:</label>
                <input
                  type="text"
                  placeholder="Ví dụ: Java & Spring Framework"
                  value={name}
                  onChange={(e) => {
                    handleNameChange(e.target.value);
                    if (formError && !versionConflict) setFormError(null);
                  }}
                  className={`w-full p-2.5 rounded-xl transition-colors focus:outline-none focus:ring-2 ${
                    formError && !name.trim()
                      ? "bg-red-50/20 border border-red-400 text-red-900 focus:border-red-500 focus:ring-red-500/20"
                      : "bg-slate-50 border border-slate-200 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Slug (URL):</label>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Mô tả (tùy chọn):</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800"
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
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl font-bold flex items-center gap-1.5 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {submitting
                      ? "Đang lưu..."
                      : editingCategory
                      ? "Lưu thay đổi"
                      : parentId
                      ? "Tạo danh mục con"
                      : "Tạo danh mục gốc"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal
        open={confirmDelete.open}
        title="Xóa danh mục?"
        description={`Bạn có chắc chắn muốn xóa danh mục "${confirmDelete.name}"?`}
        confirmLabel="Xóa danh mục"
        loading={confirmDelete.loading}
        onConfirm={handleConfirmDelete}
        onClose={() => setConfirmDelete((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}

