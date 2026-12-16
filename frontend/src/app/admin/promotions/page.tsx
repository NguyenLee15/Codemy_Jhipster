"use client";

import React, { useEffect, useState } from "react";
import { 
  Plus, 
  Trash2, 
  X, 
  Check, 
  AlertCircle, 
  Tag, 
  Calendar, 
  Clock, 
  TrendingDown, 
  Ban, 
  Sparkles,
  Search,
  Play,
  Pause,
  Pencil
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { formatVND } from "@/lib/utils";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { toast } from "sonner";

interface PromotionItem {
  id: number;
  courseId: number;
  courseTitle: string;
  discountPercent: number;
  startAt: string;
  endAt?: string | null;
  status: "ACTIVE" | "INACTIVE" | "EXPIRED" | "CANCELLED";
  createdByName?: string | null;
  createdAt: string;
  version?: number;
}

interface CourseItem {
  id: number;
  title: string;
  price: number;
  thumbnailUrl?: string;
}

export default function AdminPromotionsPage() {
  const [promotions, setPromotions] = useState<PromotionItem[]>([]);
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState("");

  // Modal create/edit
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPromotion, setEditingPromotion] = useState<PromotionItem | null>(null);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("");
  const [discountPercent, setDiscountPercent] = useState<number>(20);
  const [startAt, setStartAt] = useState<string>("");
  const [endAt, setEndAt] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [busyPromotionId, setBusyPromotionId] = useState<number | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [page, setPage] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 20;

  const fetchData = async (targetPage = page) => {
    try {
      const [promoRes, courseRes] = await Promise.all([
        api.get(`/services/course/api/promotions?page=${targetPage}&size=${pageSize}`),
        api.get("/services/course/api/courses?page=0&size=100"),
      ]);

      const promoList = Array.isArray(promoRes.data)
        ? promoRes.data
        : promoRes.data?.content || [];
      const rawTotal = promoRes.headers?.["x-total-count"];
      const parsedTotal = rawTotal != null && rawTotal !== "" ? Number(rawTotal) : NaN;
      setTotalItems(Number.isFinite(parsedTotal) ? parsedTotal : promoList.length);
      setPromotions(promoList);

      const courseList = Array.isArray(courseRes.data)
        ? courseRes.data
        : courseRes.data?.content || [];
      setCourses(courseList);
    } catch (err) {
      console.error("Lỗi lấy dữ liệu khuyến mãi:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const toLocalDateTimeInput = (iso?: string | null) => {
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  const openCreateModal = () => {
    // Thiết lập giờ bắt đầu mặc định là thời điểm hiện tại
    const now = new Date();
    const localStart = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);

    // Mặc định kết thúc sau 7 ngày
    const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const localEnd = new Date(weekLater.getTime() - weekLater.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);

    setEditingPromotion(null);
    setSelectedCourseId(courses[0] ? String(courses[0].id) : "");
    setDiscountPercent(20);
    setStartAt(localStart);
    setEndAt(localEnd);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (promo: PromotionItem) => {
    setEditingPromotion(promo);
    setSelectedCourseId(String(promo.courseId));
    setDiscountPercent(promo.discountPercent);
    setStartAt(toLocalDateTimeInput(promo.startAt));
    setEndAt(toLocalDateTimeInput(promo.endAt));
    setFormError(null);
    setModalOpen(true);
  };

  const handleSavePromotion = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!selectedCourseId) {
      setFormError("Vui lòng chọn khóa học áp dụng");
      return;
    }

    if (discountPercent <= 0 || discountPercent > 100) {
      setFormError("Mức giảm giá phải từ 1% đến 100%");
      return;
    }

    if (!startAt) {
      setFormError("Vui lòng chọn thời gian bắt đầu");
      return;
    }

    const startDate = new Date(startAt);
    if (Number.isNaN(startDate.getTime())) {
      setFormError("Thời gian bắt đầu không hợp lệ");
      return;
    }
    const startInstant = startDate.toISOString();

    let endInstant: string | null = null;
    if (endAt) {
      const endDate = new Date(endAt);
      if (Number.isNaN(endDate.getTime())) {
        setFormError("Thời gian kết thúc không hợp lệ");
        return;
      }
      if (endDate <= startDate) {
        setFormError("Thời gian kết thúc phải diễn ra sau thời gian bắt đầu");
        return;
      }
      endInstant = endDate.toISOString();
    }

    setSubmitting(true);
    try {
      const payload = {
        courseId: Number(selectedCourseId),
        discountPercent: Number(discountPercent),
        startAt: startInstant,
        endAt: endInstant,
      };
      if (editingPromotion) {
        await api.put(`/services/course/api/promotions/${editingPromotion.id}`, payload);
        toast.success("Cập nhật chiến dịch khuyến mãi thành công!");
      } else {
        await api.post("/services/course/api/promotions", payload);
        toast.success("Kích hoạt chiến dịch khuyến mãi thành công!");
      }
      setModalOpen(false);
      setEditingPromotion(null);
      fetchData();
    } catch (err: any) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    action: (() => Promise<void>) | null;
  }>({ open: false, title: "", description: "", confirmLabel: "Xác nhận", action: null });

  const handleCancelPromotion = (id: number, courseTitle: string) => {
    if (busyPromotionId === id) return;
    setConfirmState({
      open: true,
      title: "Dừng sớm khuyến mãi?",
      description: `Bạn có chắc chắn muốn dừng sớm đợt khuyến mãi cho khóa "${courseTitle}"?`,
      confirmLabel: "Dừng sớm",
      action: async () => {
        setBusyPromotionId(id);
        try {
          await api.put(`/services/course/api/promotions/${id}/cancel`);
          toast.success("Đã kết thúc chiến dịch khuyến mãi!");
          setConfirmState((prev) => ({ ...prev, open: false }));
          await fetchData();
        } catch (err: any) {
          toast.error(getErrorMessage(err));
          await fetchData();
        } finally {
          setBusyPromotionId(null);
        }
      },
    });
  };

  const handleActivatePromotion = async (id: number, courseTitle: string) => {
    if (busyPromotionId === id) return;
    setBusyPromotionId(id);
    try {
      await api.put(`/services/course/api/promotions/${id}/activate`);
      toast.success(`Đã kích hoạt khuyến mãi cho khóa "${courseTitle}"!`);
      await fetchData();
    } catch (err: any) {
      toast.error(getErrorMessage(err));
      await fetchData();
    } finally {
      setBusyPromotionId(null);
    }
  };

  const handlePausePromotion = async (id: number, courseTitle: string) => {
    if (busyPromotionId === id) return;
    setBusyPromotionId(id);
    try {
      await api.put(`/services/course/api/promotions/${id}/pause`);
      toast.success(`Đã tạm dừng khuyến mãi cho khóa "${courseTitle}"!`);
      await fetchData();
    } catch (err: any) {
      toast.error(getErrorMessage(err));
      await fetchData();
    } finally {
      setBusyPromotionId(null);
    }
  };

  const handleDelete = (id: number) => {
    if (busyPromotionId === id) return;
    setConfirmState({
      open: true,
      title: "Xóa khuyến mãi?",
      description: "Bạn có chắc chắn muốn xóa bản ghi khuyến mãi này?",
      confirmLabel: "Xóa khuyến mãi",
      action: async () => {
        setBusyPromotionId(id);
        try {
          await api.delete(`/services/course/api/promotions/${id}`);
          toast.success("Đã xóa bản ghi khuyến mãi!");
          setConfirmState((prev) => ({ ...prev, open: false }));
          await fetchData();
        } catch (err: any) {
          toast.error(getErrorMessage(err));
          await fetchData();
        } finally {
          setBusyPromotionId(null);
        }
      },
    });
  };

  const formatDateTime = (isoString?: string | null) => {
    if (!isoString) return "Vô thời hạn";
    try {
      return new Date(isoString).toLocaleString("vi-VN", {
        hour: "2-digit",
        minute: "2-digit",
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      });
    } catch {
      return isoString;
    }
  };

  const selectedCourse = courses.find((c) => String(c.id) === selectedCourseId);
  const calculatedSalePrice = selectedCourse
    ? (selectedCourse.price * (100 - discountPercent)) / 100
    : 0;

  const filteredPromotions = promotions.filter((p) =>
    (p.courseTitle || "").toLowerCase().includes(searchKeyword.toLowerCase())
  );

  const activeCount = promotions.filter((p) => p.status === "ACTIVE").length;
  const inactiveCount = promotions.filter((p) => p.status === "INACTIVE").length;
  const expiredCount = promotions.filter((p) => p.status === "EXPIRED").length;
  const cancelledCount = promotions.filter((p) => p.status === "CANCELLED").length;

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Quản lý Khuyến mãi & Giảm giá</h1>
          <p className="text-sm text-slate-600 mt-1">
            Thiết lập Flash Sale và các đợt giảm giá phần trăm tự động theo khung giờ.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-200 transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo chiến dịch mới</span>
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider block">
            Tổng chiến dịch
          </span>
          <p className="text-2xl font-black text-slate-900 tabular-nums">{promotions.length}</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-emerald-100 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wider block flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            Đang áp dụng (Active)
          </span>
          <p className="text-2xl font-black text-emerald-600 tabular-nums">{activeCount}</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-amber-100 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-amber-700 uppercase tracking-wider block flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            Tạm dừng (Inactive)
          </span>
          <p className="text-2xl font-black text-amber-600 tabular-nums">{inactiveCount}</p>
        </div>

        <div className="bg-white p-5 rounded-3xl border border-slate-200/80 shadow-xs space-y-1">
          <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider block">
            Đã kết thúc / Hủy
          </span>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-black text-slate-700 tabular-nums">{expiredCount + cancelledCount}</p>
            <span className="text-xs text-slate-600">
              ({expiredCount} hết hạn · {cancelledCount} hủy)
            </span>
          </div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          placeholder="Tìm theo tên khóa học áp dụng..."
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          className="w-full sm:max-w-md pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
        />
      </div>

      {/* Promotions Table */}
      {loading ? (
        <div className="py-20 text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500">Đang tải danh sách khuyến mãi...</p>
        </div>
      ) : (
        <>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-4">Khóa học áp dụng</th>
                  <th className="py-3.5 px-4">Mức giảm giá</th>
                  <th className="py-3.5 px-4">Thời gian áp dụng</th>
                  <th className="py-3.5 px-4">Người tạo</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredPromotions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-400">
                      {searchKeyword
                        ? "Không tìm thấy chương trình khuyến mãi nào phù hợp."
                        : "Chưa có chiến dịch khuyến mãi nào. Bấm 'Tạo chiến dịch mới' để bắt đầu."}
                    </td>
                  </tr>
                ) : (
                  filteredPromotions.map((p) => {
                    const isActive = p.status === "ACTIVE";
                    const isInactive = p.status === "INACTIVE";
                    const isCancelled = p.status === "CANCELLED";
                    const isExpired = p.status === "EXPIRED";

                    return (
                      <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <Tag className="w-4 h-4 text-indigo-600 shrink-0" />
                            <span className="font-bold text-slate-900 line-clamp-1 max-w-sm">
                              {p.courseTitle || `Khóa học #${p.courseId}`}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-black bg-rose-50 text-rose-700 border border-rose-200">
                            <TrendingDown className="w-3.5 h-3.5" />
                            <span>-{p.discountPercent}%</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-0.5 text-xs">
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>Bắt đầu: {formatDateTime(p.startAt)}</span>
                            </div>
                            <div className="flex items-center gap-1.5 text-slate-600">
                              <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>Kết thúc: {formatDateTime(p.endAt)}</span>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-slate-500 font-medium">
                          {p.createdByName || "Quản trị viên"}
                        </td>

                        <td className="py-3.5 px-4">
                          {isActive && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              <span>Đang chạy</span>
                            </span>
                          )}
                          {isInactive && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              <span>Tạm dừng</span>
                            </span>
                          )}
                          {isCancelled && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap">
                              <span>Đã hủy</span>
                            </span>
                          )}
                          {isExpired && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
                              <span>Hết hạn</span>
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {isActive && (
                              <>
                                <button
                                  disabled={busyPromotionId === p.id}
                                  onClick={() => handlePausePromotion(p.id, p.courseTitle)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-amber-700 hover:text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200/60 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                                  title="Tạm dừng đợt khuyến mãi này"
                                >
                                  <Pause className="w-3.5 h-3.5" />
                                  <span>Tạm dừng</span>
                                </button>
                                <button
                                  disabled={busyPromotionId === p.id}
                                  onClick={() => handleCancelPromotion(p.id, p.courseTitle)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:text-rose-800 bg-rose-50 hover:bg-rose-100 border border-rose-200/60 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                                  title="Dừng & Hủy sớm chiến dịch"
                                >
                                  <Ban className="w-3.5 h-3.5" />
                                  <span>Dừng sớm</span>
                                </button>
                              </>
                            )}

                            {isInactive && (
                              <button
                                disabled={busyPromotionId === p.id}
                                onClick={() => handleActivatePromotion(p.id, p.courseTitle)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/60 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                                title="Kích hoạt lại đợt khuyến mãi này"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                                <span>Kích hoạt</span>
                              </button>
                            )}

                            <button
                              disabled={busyPromotionId === p.id}
                              onClick={() => openEditModal(p)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Chỉnh sửa khuyến mãi"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>

                            <button
                              disabled={busyPromotionId === p.id}
                              onClick={() => handleDelete(p.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              title="Xóa khuyến mãi"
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
          {totalItems > pageSize && (
            <div className="flex items-center justify-between pt-2 text-xs">
              <span className="text-slate-500 tabular-nums">
                Trang {page + 1} / {Math.max(1, Math.ceil(totalItems / pageSize))} ({totalItems} khuyến mãi)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => {
                    const next = Math.max(0, page - 1);
                    setPage(next);
                    void fetchData(next);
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
                    void fetchData(next);
                  }}
                  className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 disabled:opacity-40"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Modal Add Promotion */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-indigo-600" />
                <h2 className="font-bold text-base text-slate-900">
                  {editingPromotion ? "Chỉnh sửa chiến dịch khuyến mãi" : "Thiết lập khuyến mãi Flash Sale"}
                </h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePromotion} className="space-y-4 text-xs" noValidate>
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Course Selection */}
              <div className="space-y-1">
                <label className="font-semibold text-slate-700">Khóa học áp dụng giảm giá:</label>
                <select
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 font-medium text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
                  required
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title} — Giá gốc: {formatVND(c.price)}
                    </option>
                  ))}
                </select>
              </div>

              {/* Discount Percentage */}
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-slate-700">Mức giảm giá (%):</label>
                  <span className="font-black text-rose-600 text-sm">-{discountPercent}%</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="90"
                  step="5"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-xs text-slate-600">
                  <span>-5%</span>
                  <span>-25%</span>
                  <span>-50%</span>
                  <span>-75%</span>
                  <span>-90%</span>
                </div>
              </div>

              {/* Price Preview Box */}
              {selectedCourse && (
                <div className="space-y-2 border-t border-slate-200 pt-4">
                  <span className="block text-xs font-bold text-indigo-900">Xem trước giá sau giảm:</span>
                  <div className="flex items-baseline gap-2">
                    <span className="text-xl font-black text-indigo-700 tabular-nums">
                      {formatVND(calculatedSalePrice)}
                    </span>
                    <span className="text-xs text-slate-500 line-through tabular-nums">
                      {formatVND(selectedCourse.price)}
                    </span>
                    <span className="ml-auto text-xs font-bold text-emerald-700">
                      Tiết kiệm {formatVND(selectedCourse.price - calculatedSalePrice)}
                    </span>
                  </div>
                </div>
              )}

              {/* Start & End Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Thời gian bắt đầu:</label>
                  <input
                    type="datetime-local"
                    value={startAt}
                    onChange={(e) => setStartAt(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="font-semibold text-slate-700">Thời gian kết thúc (tùy chọn):</label>
                  <input
                    type="datetime-local"
                    value={endAt}
                    onChange={(e) => setEndAt(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 text-xs"
                  />
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">
                * Lưu ý: Nếu cùng một khóa học có nhiều khuyến mãi đang hoạt động, hệ thống sẽ áp dụng mức giảm giá tốt nhất hoặc bạn có thể tạm dừng chiến dịch cũ thủ công.
              </p>

              {/* Actions */}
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
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white rounded-xl font-bold flex items-center gap-1.5 shadow-md shadow-indigo-200 transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>{submitting ? "Đang xử lý..." : editingPromotion ? "Lưu thay đổi" : "Kích hoạt khuyến mãi"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        description={confirmState.description}
        confirmLabel={confirmState.confirmLabel}
        loading={busyPromotionId !== null}
        onConfirm={() => {
          if (confirmState.action) void confirmState.action();
        }}
        onClose={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
