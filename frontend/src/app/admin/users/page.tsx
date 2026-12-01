"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Users, Shield, Ban, CheckCircle, Trash2, Search, Eye } from "lucide-react";
import Link from "next/link";
import { api, getErrorMessage } from "@/lib/api";
import { toast } from "sonner";

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [keyword, setKeyword] = useState("");
  const [role, setRole] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyUserId, setBusyUserId] = useState<number | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      const roleQuery = role ? `&role=${role}` : "";
      const res = await api.get(`/services/uaa/api/users?page=0&size=50${roleQuery}`);
      const rawList = Array.isArray(res.data) ? res.data : (res.data?.content || []);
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
  }, [role]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleToggleStatus = async (id: number, currentStatus: string) => {
    if (busyUserId === id) return;
    const newStatus = currentStatus === "ACTIVE" ? "BANNED" : "ACTIVE";
    setBusyUserId(id);
    try {
      await api.put(`/services/uaa/api/users/${id}/status?status=${newStatus}`);
      toast.success(`Đã cập nhật trạng thái người dùng thành ${newStatus}!`);
      fetchUsers();
    } catch (err: any) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyUserId(null);
    }
  };

  const handleDelete = async (id: number, email: string) => {
    if (busyUserId === id) return;
    if (!confirm(`Bạn có chắc chắn muốn xóa tài khoản "${email}"?`)) return;

    setBusyUserId(id);
    try {
      await api.delete(`/services/uaa/api/users/${id}`);
      toast.success("Đã xóa người dùng!");
      fetchUsers();
    } catch (err: any) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyUserId(null);
    }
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
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Quản lý Học viên & Tài khoản</h1>
        <p className="text-sm text-slate-600 mt-1">Danh sách người dùng, phân quyền và khóa/mở tài khoản.</p>
      </div>

      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between">
        <div className="flex w-full flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Tìm theo email hoặc họ tên..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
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
        <div className="overflow-x-auto">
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
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </Link>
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
      )}
    </div>
  );
}
