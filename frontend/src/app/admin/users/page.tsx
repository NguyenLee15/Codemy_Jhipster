"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Shield, Ban, CheckCircle, Trash2, Search, Eye, Plus, Edit3, X, AlertCircle } from "lucide-react";
import Link from "next/link";
import { api, getErrorMessage } from "@/lib/api";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { toast } from "sonner";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [keyword, setKeyword] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);

  // Modal Create/Edit User
  const [modalOpen, setModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [formLogin, setFormLogin] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formFirstName, setFormFirstName] = useState("");
  const [formLastName, setFormLastName] = useState("");
  const [formRole, setFormRole] = useState<"ROLE_USER" | "ROLE_ADMIN">("ROLE_USER");
  const [formActivated, setFormActivated] = useState(true);
  const [formError, setFormError] = useState<string | null>(null);
  const [savingUser, setSavingUser] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    description: string;
    confirmLabel: string;
    action: (() => Promise<void>) | null;
  }>({ open: false, title: "", description: "", confirmLabel: "Xác nhận", action: null });

  const [page, setPage] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 20;

  const fetchUsers = useCallback(async () => {
    try {
      const roleQuery = role ? `&role=${role}` : "";
      const res = await api.get(`/services/uaa/api/users?page=${page}&size=${pageSize}${roleQuery}`);
      const rawList = Array.isArray(res.data) ? res.data : (res.data?.content || []);
      const rawTotal = res.headers?.["x-total-count"];
      const parsedTotal = rawTotal != null && rawTotal !== "" ? Number(rawTotal) : NaN;
      setTotalItems(Number.isFinite(parsedTotal) ? parsedTotal : rawList.length);
      const list = rawList.map((u: any) => {
        const authorities: string[] = Array.isArray(u.authorities) ? u.authorities : [];
        const isAdminAuth =
          u.role === "ADMIN" ||
          u.role === "ROLE_ADMIN" ||
          authorities.includes("ROLE_ADMIN");
        const combinedName = [u.firstName, u.lastName].filter(Boolean).join(" ").trim();
        return {
          ...u,
          fullName: u.fullName || combinedName || u.login || "Chưa đặt tên",
          role: u.role || (isAdminAuth ? "ADMIN" : "LEARNER"),
          status: u.status || (u.activated === false ? "BANNED" : "ACTIVE"),
        };
      });
      setUsers(list);
    } catch (err) {
      console.error("Lỗi lấy danh sách người dùng:", err);
    } finally {
      setLoading(false);
    }
  }, [page, role]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

  const handleToggleStatus = (id: number, currentStatus: string) => {
    if (busyUserId === id) return;
    const newStatus = currentStatus === "ACTIVE" ? "BANNED" : "ACTIVE";
    const actionLabel = newStatus === "BANNED" ? "khóa" : "mở khóa";
    setConfirmState({
      open: true,
      title: `${newStatus === "BANNED" ? "Khóa" : "Mở khóa"} tài khoản?`,
      description: `Bạn có chắc chắn muốn ${actionLabel} tài khoản này?`,
      confirmLabel: newStatus === "BANNED" ? "Khóa tài khoản" : "Mở khóa",
      action: async () => {
        setBusyUserId(id);
        try {
          await api.put(`/services/uaa/api/users/${id}/status?status=${newStatus}`);
          toast.success(`Đã cập nhật trạng thái người dùng thành ${newStatus}!`);
          setConfirmState((prev) => ({ ...prev, open: false }));
          fetchUsers();
        } catch (err: any) {
          toast.error(getErrorMessage(err));
        } finally {
          setBusyUserId(null);
        }
      },
    });
  };

  const openCreateUserModal = () => {
    setEditingUser(null);
    setFormLogin("");
    setFormEmail("");
    setFormFirstName("");
    setFormLastName("");
    setFormRole("ROLE_USER");
    setFormActivated(true);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditUserModal = (u: any) => {
    setEditingUser(u);
    setFormLogin(u.login || "");
    setFormEmail(u.email || "");
    setFormFirstName(u.firstName || "");
    setFormLastName(u.lastName || "");
    setFormRole(u.role === "ADMIN" || u.role === "ROLE_ADMIN" ? "ROLE_ADMIN" : "ROLE_USER");
    setFormActivated(u.status !== "BANNED" && u.activated !== false);
    setFormError(null);
    setModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!formLogin.trim() || !formEmail.trim()) {
      setFormError("Vui lòng nhập tên đăng nhập và email.");
      return;
    }
    setSavingUser(true);
    try {
      const payload: Record<string, any> = {
        login: formLogin.trim(),
        email: formEmail.trim(),
        firstName: formFirstName.trim(),
        lastName: formLastName.trim(),
        activated: formActivated,
        langKey: "vi",
        authorities: [formRole],
      };
      if (editingUser) {
        payload.id = editingUser.id;
        await api.put("/services/uaa/api/users", payload);
        toast.success("Đã cập nhật thông tin người dùng!");
      } else {
        await api.post("/services/uaa/api/users", payload);
        toast.success("Đã tạo tài khoản người dùng mới!");
      }
      setModalOpen(false);
      fetchUsers();
    } catch (err: any) {
      setFormError(getErrorMessage(err));
    } finally {
      setSavingUser(false);
    }
  };

  const handleDelete = (id: number, email: string) => {
    if (busyUserId === id) return;
    setConfirmState({
      open: true,
      title: "Xóa tài khoản?",
      description: `Bạn có chắc chắn muốn xóa tài khoản "${email}"?`,
      confirmLabel: "Xóa tài khoản",
      action: async () => {
        setBusyUserId(id);
        try {
          await api.delete(`/services/uaa/api/users/${id}`);
          toast.success("Đã xóa người dùng!");
          setConfirmState((prev) => ({ ...prev, open: false }));
          fetchUsers();
        } catch (err: any) {
          toast.error(getErrorMessage(err));
        } finally {
          setBusyUserId(null);
        }
      },
    });
  };

  const filteredUsers = users.filter((u) => {
    const kw = keyword.toLowerCase();
    const matchesKeyword =
      !kw ||
      u.email?.toLowerCase().includes(kw) ||
      u.fullName?.toLowerCase().includes(kw) ||
      u.login?.toLowerCase().includes(kw);
    const matchesRole = !role || u.role === role;
    return matchesKeyword && matchesRole;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">Quản lý Học viên & Tài khoản</h1>
          <p className="text-sm text-slate-600 mt-1">Danh sách người dùng, phân quyền và khóa/mở tài khoản.</p>
        </div>
        <button
          type="button"
          onClick={openCreateUserModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm người dùng</span>
        </button>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            aria-label="Tìm kiếm người dùng theo email hoặc họ tên"
            placeholder="Tìm theo email hoặc họ tên..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(0);
          }}
          className="w-full sm:w-44 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          aria-label="Lọc theo vai trò"
        >
          <option value="">Tất cả vai trò</option>
          <option value="LEARNER">Học viên</option>
          <option value="ADMIN">Quản trị viên</option>
        </select>
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500">Đang tải danh sách người dùng...</p>
        </div>
      ) : (
        <>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Người dùng</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Vai trò</th>
                  <th className="py-3 px-4 whitespace-nowrap min-w-[120px]">Trạng thái</th>
                  <th className="py-3 px-4 text-right whitespace-nowrap">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4 font-bold text-slate-900 flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-[10px]">
                        {u.fullName ? u.fullName.charAt(0).toUpperCase() : "U"}
                      </div>
                      <span>{u.fullName || "Chưa đặt tên"}</span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">{u.email}</td>
                    <td className="py-3.5 px-4">
                      {(() => {
                        const isAdminUser = u.role === "ADMIN" || u.role === "ROLE_ADMIN";
                        return (
                          <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${
                            isAdminUser
                              ? "bg-purple-100 text-purple-800 border border-purple-200"
                              : "bg-sky-50 text-sky-800 border border-sky-200"
                          }`}>
                            <Shield className="w-3 h-3" />
                            <span>{isAdminUser ? "Quản trị viên" : "Học viên"}</span>
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`inline-flex items-center whitespace-nowrap text-xs font-bold px-2.5 py-1 rounded-full ${
                        u.status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-rose-50 text-rose-700 border border-rose-200"
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          u.status === "ACTIVE" ? "bg-emerald-500" : "bg-rose-500"
                        }`} />
                        <span>{u.status === "ACTIVE" ? "Hoạt động" : "Đã khóa"}</span>
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {(() => {
                        const isAdminUser = u.role === "ADMIN" || u.role === "ROLE_ADMIN";
                        return (
                          <div className="flex items-center justify-end gap-2">
                            <Link
                              href={`/admin/users/${u.id}`}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Xem chi tiết người dùng"
                              aria-label="Xem chi tiết người dùng"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Link>
                            <button
                              type="button"
                              disabled={busyUserId === u.id}
                              onClick={() => openEditUserModal(u)}
                              className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                              title="Chỉnh sửa người dùng"
                              aria-label="Chỉnh sửa người dùng"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              disabled={isAdminUser || busyUserId === u.id}
                              onClick={() => handleToggleStatus(u.id, u.status)}
                              className={`p-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 disabled:opacity-30 disabled:cursor-not-allowed transition-colors ${
                                u.status === "ACTIVE"
                                  ? "text-rose-600 hover:bg-rose-50"
                                  : "text-emerald-600 hover:bg-emerald-50"
                              }`}
                              title={isAdminUser ? "Không thể khóa tài khoản Quản trị viên" : (u.status === "ACTIVE" ? "Khóa tài khoản" : "Mở khóa tài khoản")}
                            >
                              {u.status === "ACTIVE" ? <Ban className="w-3.5 h-3.5" /> : <CheckCircle className="w-3.5 h-3.5" />}
                            </button>

                            <button
                              disabled={isAdminUser || busyUserId === u.id}
                              onClick={() => handleDelete(u.id, u.email)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              title={isAdminUser ? "Không thể xóa tài khoản Quản trị viên" : "Xóa tài khoản"}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        );
                      })()}
                    </td>
                  </tr>
                ))}
              </tbody>
          </table>
        </div>
        {totalItems > pageSize && (
          <div className="flex items-center justify-between pt-2 text-xs">
            <span className="text-slate-500 tabular-nums">
              Trang {page + 1} / {Math.max(1, Math.ceil(totalItems / pageSize))} ({totalItems} người dùng)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 disabled:opacity-40"
              >
                Trang trước
              </button>
              <button
                type="button"
                disabled={(page + 1) * pageSize >= totalItems}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 disabled:opacity-40"
              >
                Trang sau
              </button>
            </div>
          </div>
        )}
      </>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="admin-user-modal-title"
        >
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="admin-user-modal-title" className="font-bold text-base text-slate-900">
                {editingUser ? "Chỉnh sửa tài khoản" : "Tạo người dùng mới"}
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
            <form onSubmit={handleSaveUser} className="space-y-4 text-xs" noValidate>
              {formError && (
                <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}
              <div className="space-y-1">
                <label htmlFor="u-login" className="font-semibold text-slate-700">Tên đăng nhập (login):</label>
                <input
                  id="u-login"
                  type="text"
                  disabled={!!editingUser}
                  value={formLogin}
                  onChange={(e) => setFormLogin(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl disabled:opacity-60"
                  required
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="u-email" className="font-semibold text-slate-700">Email:</label>
                <input
                  id="u-email"
                  type="email"
                  value={formEmail}
                  onChange={(e) => setFormEmail(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="u-first" className="font-semibold text-slate-700">Họ:</label>
                  <input
                    id="u-first"
                    type="text"
                    value={formFirstName}
                    onChange={(e) => setFormFirstName(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="u-last" className="font-semibold text-slate-700">Tên:</label>
                  <input
                    id="u-last"
                    type="text"
                    value={formLastName}
                    onChange={(e) => setFormLastName(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="u-role" className="font-semibold text-slate-700">Vai trò:</label>
                  <select
                    id="u-role"
                    value={formRole}
                    onChange={(e) => setFormRole(e.target.value as "ROLE_USER" | "ROLE_ADMIN")}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl"
                  >
                    <option value="ROLE_USER">Học viên (USER)</option>
                    <option value="ROLE_ADMIN">Quản trị viên (ADMIN)</option>
                  </select>
                </div>
                <div className="space-y-1 flex flex-col justify-end pb-2">
                  <label className="inline-flex items-center gap-2 font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formActivated}
                      onChange={(e) => setFormActivated(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span>Đang kích hoạt</span>
                  </label>
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl font-semibold hover:bg-slate-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl"
                >
                  {savingUser ? "Đang lưu..." : editingUser ? "Lưu thay đổi" : "Tạo người dùng"}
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
        loading={busyUserId !== null}
        onConfirm={() => {
          if (confirmState.action) void confirmState.action();
        }}
        onClose={() => setConfirmState((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
