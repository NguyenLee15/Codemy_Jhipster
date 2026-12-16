"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Mail, ArrowLeft, AlertCircle, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { api, getErrorMessage } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setError("Vui lòng nhập email.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError("Email chưa đúng định dạng.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await api.post("/services/uaa/api/account/reset-password/init", cleanEmail, {
        headers: { "Content-Type": "text/plain" },
      });
      setSent(true);
      setCooldown(60);
      toast.success("Đã gửi hướng dẫn đặt lại mật khẩu!");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex flex-col justify-center items-center px-4 py-12 bg-gradient-to-b from-slate-50 via-white to-slate-100">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-xl shadow-slate-200/50 p-8 space-y-6">
        {!sent ? (
          <div className="space-y-6">
            {/* Header */}
            <div className="space-y-2">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Quên mật khẩu?
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed">
                Nhập email đăng ký tài khoản. Chúng tôi sẽ gửi hướng dẫn đặt lại mật khẩu cho bạn.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <label htmlFor="fg-email" className="text-xs font-semibold text-slate-700">
                  Email
                </label>
                <div className="relative">
                  <input
                    id="fg-email"
                    type="email"
                    autoComplete="email"
                    aria-invalid={!!error}
                    placeholder="ban@email.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError(null);
                    }}
                    className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-xl transition-colors focus:outline-none focus:ring-2 ${
                      error
                        ? "bg-red-50/30 border border-red-400 text-red-900 placeholder-red-300 focus:border-red-500 focus:ring-red-500/20"
                        : "bg-slate-50 border border-slate-200 text-slate-900 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/20"
                    }`}
                  />
                  <Mail
                    className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                      error ? "text-red-500" : "text-slate-400"
                    }`}
                  />
                </div>
                {error && (
                  <p role="alert" className="text-[11px] font-medium text-red-600 flex items-center gap-1 mt-1">
                    <AlertCircle className="w-3 h-3 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] disabled:bg-indigo-400 text-white font-bold rounded-xl text-sm shadow-md shadow-indigo-200 transition-all flex items-center justify-center gap-2"
              >
                <span>{loading ? "Đang gửi..." : "Gửi hướng dẫn"}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="pt-2 text-center">
              <Link
                href="/login"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại đăng nhập</span>
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-6 text-center py-2">
            <div className="w-20 h-20 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto shadow-inner">
              <Mail className="w-10 h-10" />
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                Kiểm tra hộp thư của bạn
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Nếu <strong className="text-slate-900">{email}</strong> đã đăng ký trong hệ thống, bạn sẽ nhận được email hướng dẫn đặt lại mật khẩu trong ít phút.
              </p>
              <p className="text-xs text-slate-500">
                Không thấy email? Hãy kiểm tra thêm thư mục <strong>Spam / Quảng cáo</strong>.
              </p>
            </div>

            <div className="pt-2 flex flex-col gap-3 items-center">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={async () => {
                    setLoading(true);
                    try {
                      await api.post("/services/uaa/api/account/reset-password/init", email.trim(), {
                        headers: { "Content-Type": "text/plain" },
                      });
                      setCooldown(60);
                      toast.success("Đã gửi lại email hướng dẫn.");
                    } catch (err: any) {
                      toast.error(getErrorMessage(err));
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white text-xs font-semibold shadow-sm transition-all tabular-nums"
                >
                  {cooldown > 0 ? `Gửi lại sau ${cooldown}s` : "Gửi lại email"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSent(false);
                    setEmail("");
                    setError(null);
                  }}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition-all"
                >
                  Dùng email khác
                </button>
              </div>

              <Link
                href="/login"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors inline-flex items-center gap-1"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Quay lại đăng nhập</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
