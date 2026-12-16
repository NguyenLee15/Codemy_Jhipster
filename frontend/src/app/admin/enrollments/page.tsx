"use client";

import React, { useCallback, useEffect, useState } from "react";
import { GraduationCap, Plus, Ban, X, AlertCircle } from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { toast } from "sonner";

interface EnrollmentItem {
  id: number;
  userId: number;
  courseId: number;
  courseTitle?: string;
  status: "ACTIVE" | "CANCELLED";
  enrolledAt: string;
}

interface UserOption {
  id: number;
  login?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
}

interface CourseOption {
  id: number;
  title: string;
}

export default function AdminEnrollmentsPage() {
  const [enrollments, setEnrollments] = useState<EnrollmentItem[]>([]);
  const [users, setUsers] = useState<UserOption[]>([]);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const [busyId, setBusyId] = useState<number | null>(null);
  const pageSize = 20;

  const [modalOpen, setModalOpen] = useState(false);
  const [userId, setUserId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [confirmState, setConfirmState] = useState<{ open: boolean; targetId: number | null }>({
    open: false,
    targetId: null,
  });

  const fetchEnrollments = useCallback(async (pageIndex = page) => {
    setLoading(true);
    try {
      const res = await api.get(`/services/course/api/enrollments?page=${pageIndex}&size=${pageSize}&sort=id,desc`);
      const list = Array.isArray(res.data) ? res.data : (res.data?.content || []);
      setEnrollments(list);
      const rawTotal = res.headers?.["x-total-count"];
      const parsedTotal = rawTotal != null && rawTotal !== "" ? Number(rawTotal) : NaN;
      setTotalItems(Number.isFinite(parsedTotal) ? parsedTotal : list.length);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void fetchEnrollments(page);
  }, [page, fetchEnrollments]);

  useEffect(() => {
    Promise.all([
      api.get("/services/uaa/api/users?page=0&size=100").catch(() => ({ data: [] })),
      api.get("/services/course/api/courses/admin?page=0&size=100").catch(() => ({ data: [] })),
    ]).then(([uRes, cRes]) => {
      const uList = Array.isArray(uRes.data) ? uRes.data : (uRes.data?.content || []);
      const cList = Array.isArray(cRes.data) ? cRes.data : (cRes.data?.content || []);
      setUsers(uList);
      setCourses(cList);
      if (uList[0]?.id) setUserId(String(uList[0].id));
      if (cList[0]?.id) setCourseId(String(cList[0].id));
    });
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const handleGrantEnrollment = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!userId.trim() || !courseId.trim()) {
      setFormError("Vui lòng chọn học viên và khóa học.");
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/services/course/api/enrollments/admin?userId=${encodeURIComponent(userId.trim())}&courseId=${encodeURIComponent(courseId.trim())}`);
      toast.success("Đã cấp quyền học thành công!");
      setModalOpen(false);
      if (page !== 0) {
        setPage(0);
      } else {
        void fetchEnrollments(0);
      }
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmRevoke = async () => {
    if (!confirmState.targetId) return;
    const id = confirmState.targetId;
    setBusyId(id);
    try {
      await api.put(`/services/course/api/enrollments/${id}/revoke`);
      toast.success("Đã thu hồi quyền học!");
      setConfirmState({ open: false, targetId: null });
      await fetchEnrollments(page);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Quản lý Ghi danh</h1>
          <p className="text-sm text-slate-600 mt-1">Theo dõi, cấp quyền học thủ công hoặc thu hồi quyền truy cập khóa học.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Cấp quyền học</span>
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500">Đang tải danh sách ghi danh...</p>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto bg-white rounded-2xl border border-slate-200/80 shadow-sm">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3.5 px-4">ID</th>
                  <th className="py-3.5 px-4">User ID</th>
                  <th className="py-3.5 px-4">Khóa học</th>
                  <th className="py-3.5 px-4">Ngày ghi danh</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {enrollments.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Chưa có lượt ghi danh nào.
                    </td>
                  </tr>
                ) : (
                  enrollments.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 font-mono text-slate-500">#{item.id}</td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-800">User #{item.userId}</td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <GraduationCap className="w-4 h-4 text-indigo-500 shrink-0" />
                          <span className="font-bold text-slate-900">
                            {item.courseTitle || `Khóa học #${item.courseId}`}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {item.enrolledAt ? new Date(item.enrolledAt).toLocaleString("vi-VN") : "—"}
                      </td>
                      <td className="py-3.5 px-4">
                        {item.status === "ACTIVE" ? (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Đang học
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            Đã thu hồi
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {item.status === "ACTIVE" && (
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => setConfirmState({ open: true, targetId: item.id })}
                            aria-label={`Thu hồi quyền học #${item.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg disabled:opacity-50"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            <span>Thu hồi</span>
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {totalItems > pageSize && (
            <div className="flex items-center justify-between text-xs text-slate-600">
              <span>
                Trang {page + 1} / {Math.max(1, Math.ceil(totalItems / pageSize))} ({totalItems} lượt)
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
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="grant-enrollment-title"
        >
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="grant-enrollment-title" className="font-bold text-base text-slate-900">
                Cấp quyền học thủ công
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Đóng hộp thoại"
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleGrantEnrollment} className="space-y-4 text-xs" noValidate>
              {formError && (
                <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              <div className="space-y-1">
                <label htmlFor="enroll-user-id" className="font-semibold text-slate-700">Chọn học viên:</label>
                {users.length > 0 ? (
                  <select
                    id="enroll-user-id"
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    required
                  >
                    {users.map((u) => {
                      const fullName = [u.firstName, u.lastName].filter(Boolean).join(" ").trim();
                      return (
                        <option key={u.id} value={u.id}>
                          {fullName ? `${fullName} (${u.email || u.login})` : (u.email || u.login || `User #${u.id}`)}
                        </option>
                      );
                    })}
                  </select>
                ) : (
                  <input
                    id="enroll-user-id"
                    type="number"
                    min={1}
                    value={userId}
                    onChange={(e) => setUserId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    required
                  />
                )}
              </div>
              <div className="space-y-1">
                <label htmlFor="enroll-course-id" className="font-semibold text-slate-700">Chọn khóa học:</label>
                {courses.length > 0 ? (
                  <select
                    id="enroll-course-id"
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    required
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id="enroll-course-id"
                    type="number"
                    min={1}
                    value={courseId}
                    onChange={(e) => setCourseId(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                    required
                  />
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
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
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl"
                >
                  {submitting ? "Đang xử lý..." : "Cấp quyền"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmState.open}
        title="Thu hồi quyền học?"
        description="Học viên sẽ không thể tiếp tục truy cập nội dung khóa học này cho đến khi được cấp quyền lại."
        confirmLabel="Thu hồi quyền"
        loading={busyId !== null}
        onConfirm={handleConfirmRevoke}
        onClose={() => setConfirmState({ open: false, targetId: null })}
      />
    </div>
  );
}
