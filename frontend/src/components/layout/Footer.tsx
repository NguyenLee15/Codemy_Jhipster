import React from "react";
import Link from "next/link";
import { Code2, ShieldCheck } from "lucide-react";

export function Footer() {
  return (
    <footer className="bg-slate-950 text-slate-400 border-t border-slate-800/80 pt-10 pb-8 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          
          {/* Brand Info (2 cols) */}
          <div className="space-y-4 lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5 group">
              <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-sm shadow-blue-600/30">
                <Code2 className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-black tracking-tight text-white">
                Codemy<span className="text-blue-500">.</span>
              </span>
            </Link>
            
            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
              Nền tảng đào tạo lập trình thực chiến chuẩn doanh nghiệp. Thiết kế theo kiến trúc JHipster Microservices &amp; Modular Monolith, bảo mật OAuth2 UAA (JWT RS256) và giao diện Next.js tối ưu hiệu năng.
            </p>

            {/* Tech Stack Pills */}
            <div className="pt-2 flex flex-wrap gap-1.5">
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                JHipster / OAuth2 UAA
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                Java 11 / Spring Boot 2
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                MySQL 8 / Liquibase
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                Next.js 14 App Router
              </span>
              <span className="text-xs font-mono px-2 py-0.5 rounded-md bg-slate-900 border border-slate-800 text-slate-300">
                PayOS VietQR
              </span>
            </div>
          </div>

          {/* Col 2: Learning Roadmaps */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-white uppercase tracking-wider">Lộ trình học tập</p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/courses?category=lap-trinh-backend" className="hover:text-blue-400 transition-colors">
                  Lập trình Backend Java & Spring
                </Link>
              </li>
              <li>
                <Link href="/courses?category=lap-trinh-frontend" className="hover:text-blue-400 transition-colors">
                  Lập trình Frontend React & Next.js
                </Link>
              </li>
              <li>
                <Link href="/courses?category=co-so-du-lieu-sql" className="hover:text-blue-400 transition-colors">
                  Cơ sở dữ liệu & Tối ưu SQL
                </Link>
              </li>
              <li>
                <Link href="/courses" className="hover:text-blue-400 transition-colors text-blue-400 font-medium">
                  Tất cả khóa học &rarr;
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Student Space */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-white uppercase tracking-wider">Không gian học viên</p>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/my-courses" className="hover:text-blue-400 transition-colors">
                  Khóa học của tôi
                </Link>
              </li>
              <li>
                <Link href="/orders" className="hover:text-blue-400 transition-colors">
                  Lịch sử đơn hàng
                </Link>
              </li>
              <li>
                <Link href="/profile" className="hover:text-blue-400 transition-colors">
                  Cài đặt tài khoản
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-blue-400 transition-colors">
                  Đăng nhập / Đăng ký
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 4: Platform Info */}
          <div className="space-y-3">
            <p className="text-xs font-bold text-white uppercase tracking-wider">Về Codemy</p>
            <div className="space-y-1.5 text-xs text-slate-400">
              <p className="font-semibold text-slate-200">Codemy E-Learning Platform</p>
              <p className="text-xs text-slate-400">Nền tảng học lập trình thực chiến & phát triển sự nghiệp CNTT</p>
              <div className="pt-2 flex items-center gap-1.5 text-emerald-400 text-xs font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block" />
                <span>Hệ thống hoạt động bình thường</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 border-t border-slate-900 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>&copy; {new Date().getFullYear()} Codemy E-Learning Platform. Bảo lưu mọi quyền.</p>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1 text-xs text-slate-400">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" /> Chuẩn bảo mật Spring Security & RFC 7807
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
