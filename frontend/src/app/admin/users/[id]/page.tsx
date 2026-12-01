"use client";

import Link from "next/link";
import { ArrowLeft, Mail, Shield, UserRound } from "lucide-react";
import { useEffect, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";

type UserDetail = {
  id: number;
  email: string;
  fullName: string;
  avatarUrl?: string;
  role: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
};

function formatDate(value?: string) {
  return value ? new Date(value).toLocaleString("vi-VN") : "Chưa có dữ liệu";
}

export default function AdminUserDetailPage({ params }: { params: { id: string } }) {
  const [user, setUser] = useState<UserDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get(`/services/uaa/api/users/by-id/${params.id}`)
      .then((response) => {
        const u = response.data || {};
        const authorities: string[] = Array.isArray(u.authorities) ? u.authorities : [];
        const isAdminAuth =
          u.role === "ADMIN" ||
          u.role === "ROLE_ADMIN" ||
          authorities.includes("ROLE_ADMIN");
        const combinedName = [u.firstName, u.lastName].filter(Boolean).join(" ").trim();
        setUser({
          id: u.id,
          email: u.email,
          fullName: u.fullName || combinedName || u.login || "Chưa đặt tên",
          avatarUrl: u.avatarUrl || u.imageUrl,
          role: u.role || (isAdminAuth ? "ADMIN" : "LEARNER"),
          status: u.status || (u.activated === false ? "BANNED" : "ACTIVE"),
          createdAt: u.createdAt || u.createdDate,
          updatedAt: u.updatedAt || u.lastModifiedDate,
        });
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [params.id]);

  if (loading) return <div className="py-20 text-center text-sm text-slate-500">Đang tải thông tin người dùng...</div>;
  if (error) return <div className="space-y-4"><Link href="/admin/users" className="inline-flex items-center gap-2 text-sm text-indigo-600"><ArrowLeft className="w-4 h-4" />Quay lại danh sách</Link><div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">{error}</div></div>;
  if (!user) return <div className="py-20 text-center text-sm text-slate-500">Không tìm thấy người dùng.</div>;

  return (
    <div className="space-y-6">
      <Link href="/admin/users" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"><ArrowLeft className="w-4 h-4" />Quay lại học viên</Link>
      <div><h1 className="text-2xl font-black text-slate-900">Chi tiết người dùng</h1><p className="mt-1 text-sm text-slate-600">Thông tin an toàn được phép xem trong hệ thống admin.</p></div>
      <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-4 border-b border-slate-100 pb-5">
          {user.avatarUrl ? <img src={user.avatarUrl} alt={user.fullName} className="h-16 w-16 rounded-full object-cover" /> : <div className="flex h-16 w-16 items-center justify-center rounded-full bg-indigo-100 text-indigo-700"><UserRound /></div>}
          <div><h2 className="text-lg font-bold text-slate-900">{user.fullName || "Chưa đặt tên"}</h2><p className="flex items-center gap-1 text-sm text-slate-500"><Mail className="h-3.5 w-3.5" />{user.email}</p></div>
        </div>
        <dl className="grid gap-5 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          <div><dt className="text-xs font-semibold uppercase text-slate-600">ID</dt><dd className="mt-1 font-mono text-sm text-slate-700">{user.id}</dd></div>
          <div><dt className="text-xs font-semibold uppercase text-slate-600">Vai trò</dt><dd className="mt-1"><span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${user.role === "ADMIN" || user.role === "ROLE_ADMIN" ? "border-purple-200 bg-purple-100 text-purple-800" : "border-sky-200 bg-sky-50 text-sky-800"}`}><Shield className="h-3.5 w-3.5" />{user.role === "ADMIN" || user.role === "ROLE_ADMIN" ? "Quản trị viên" : "Học viên"}</span></dd></div>
          <div><dt className="text-xs font-semibold uppercase text-slate-600">Trạng thái</dt><dd className="mt-1"><span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${user.status === "ACTIVE" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>{user.status === "ACTIVE" ? "Hoạt động" : "Đã khóa"}</span></dd></div>
          <div><dt className="text-xs font-semibold uppercase text-slate-600">Ngày tạo</dt><dd className="mt-1 text-sm text-slate-700">{formatDate(user.createdAt)}</dd></div>
          <div><dt className="text-xs font-semibold uppercase text-slate-600">Cập nhật gần nhất</dt><dd className="mt-1 text-sm text-slate-700">{formatDate(user.updatedAt)}</dd></div>
        </dl>
      </section>
    </div>
  );
}
