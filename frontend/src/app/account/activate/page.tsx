"use client";

import React, { useEffect, useRef, useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, AlertCircle, Loader2, ArrowRight } from "lucide-react";
import { api } from "@/lib/api";

function ActivateContent() {
  const searchParams = useSearchParams();
  const key = searchParams.get("key");
  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [message, setMessage] = useState("");
  const attemptedRef = useRef(false);

  useEffect(() => {
    if (!key) {
      setStatus("error");
      setMessage("Thiếu mã kích hoạt tài khoản.");
      return;
    }
    if (attemptedRef.current) {
      return;
    }
    attemptedRef.current = true;

    api
      .get(`/services/uaa/api/activate?key=${encodeURIComponent(key)}`)
      .then(() => {
        setStatus("success");
        setMessage("Tài khoản của bạn đã được kích hoạt thành công. Bạn có thể đăng nhập ngay bây giờ.");
      })
      .catch(() => {
        setStatus("error");
        setMessage("Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.");
      });
  }, [key]);

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-gray-200 p-8 text-center">
        {status === "loading" && (
          <div className="flex flex-col items-center gap-3">
            <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
            <h1 className="text-lg font-bold text-gray-900">Đang kích hoạt tài khoản...</h1>
            <p className="text-sm text-gray-500">Vui lòng chờ trong giây lát.</p>
          </div>
        )}

        {status === "success" && (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h1 className="text-xl font-black text-slate-900">Kích hoạt thành công!</h1>
            <p className="text-sm text-slate-600">{message}</p>
            <Link
              href="/login"
              className="mt-2 inline-flex items-center gap-2 px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl shadow-md shadow-indigo-600/20 transition-all"
            >
              <span>Đăng nhập ngay</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {status === "error" && (
          <div className="flex flex-col items-center gap-4">
            <div className="w-16 h-16 rounded-full bg-rose-50 text-rose-500 flex items-center justify-center">
              <AlertCircle className="w-9 h-9" />
            </div>
            <h1 className="text-xl font-black text-slate-900">Kích hoạt thất bại</h1>
            <p className="text-sm text-slate-600">{message}</p>
            <p className="text-xs text-slate-500">Vui lòng kiểm tra lại đường dẫn đầy đủ trong email hoặc đăng ký lại.</p>
            <Link
              href="/login"
              className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold rounded-xl transition-colors"
            >
              <span>Quay lại trang đăng nhập</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}

export default function ActivateAccountPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[70vh] flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
        </div>
      }
    >
      <ActivateContent />
    </Suspense>
  );
}
