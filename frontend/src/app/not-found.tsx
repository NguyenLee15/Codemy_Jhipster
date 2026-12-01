import React from "react";
import Link from "next/link";
import { BookOpen, Home } from "lucide-react";

export default function NotFound() {
  return (
    <main className="min-h-[70vh] flex flex-col items-center justify-center px-4 py-16 text-center">
      <div className="text-[112px] font-extrabold tracking-tighter text-indigo-200 select-none leading-none">
        404
      </div>
      <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
        Không tìm thấy trang bạn cần
      </h1>
      <p className="mt-3 text-sm sm:text-base text-slate-600 max-w-md mx-auto leading-relaxed">
        Đường dẫn có thể đã bị đổi, hoặc khóa học này không còn được mở bán. Hãy thử quay lại danh sách khóa học.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/courses"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-sm shadow-md shadow-indigo-200 transition-all active:scale-[0.98]"
        >
          <BookOpen className="w-4 h-4" />
          <span>Xem tất cả khóa học</span>
        </Link>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 font-semibold text-sm shadow-sm transition-all active:scale-[0.98]"
        >
          <Home className="w-4 h-4" />
          <span>Về trang chủ</span>
        </Link>
      </div>
    </main>
  );
}
