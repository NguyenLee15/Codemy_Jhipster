"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, getErrorMessage } from "@/lib/api";
import { toast } from "sonner";

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const key = searchParams.get("key") || "";
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!key) {
      setError("Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.");
      return;
    }
    if (password.length < 8 || password.length > 100) {
      setError("Mật khẩu phải có từ 8 đến 100 ký tự.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Mật khẩu xác nhận không khớp.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      await api.post("/services/uaa/api/account/reset-password/finish", { key, newPassword: password });
      toast.success("Đổi mật khẩu thành công. Vui lòng đăng nhập lại.");
      router.replace("/login");
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[85vh] flex items-center justify-center bg-slate-50 px-4 py-12">
      <form onSubmit={handleSubmit} className="w-full max-w-md space-y-5 rounded-3xl border border-slate-200 bg-white p-8 shadow-xl">
        <div className="space-y-2">
          <h1 className="text-2xl font-black text-slate-900">Đặt lại mật khẩu</h1>
          <p className="text-sm text-slate-600">Chọn mật khẩu mới cho tài khoản Codemy của bạn.</p>
        </div>
        {!key && <p role="alert" className="text-sm text-red-600">Liên kết đặt lại mật khẩu không hợp lệ hoặc đã hết hạn.</p>}
        <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
          Mật khẩu mới
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={100}
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              if (error) setError("");
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-normal"
          />
        </label>
        <label className="block space-y-1.5 text-sm font-semibold text-slate-700">
          Xác nhận mật khẩu
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            maxLength={100}
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value);
              if (error) setError("");
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 font-normal"
          />
        </label>
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={loading || !key}
          className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white disabled:cursor-not-allowed disabled:bg-indigo-300"
        >
          {loading ? "Đang cập nhật..." : "Đổi mật khẩu"}
        </button>
        <p className="text-center text-sm">
          <Link href="/login" className="font-semibold text-indigo-600 hover:text-indigo-800">Quay lại đăng nhập</Link>
        </p>
      </form>
    </main>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center text-sm text-slate-500">Đang tải...</div>}>
      <ResetPasswordForm />
    </Suspense>
  );
}
