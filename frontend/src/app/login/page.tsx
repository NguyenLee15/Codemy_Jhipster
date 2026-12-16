"use client";

import React, { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { BookOpen, Lock, Mail, User, ArrowRight, AlertCircle, Sparkles, Eye, EyeOff, ChevronLeft } from "lucide-react";
import { api, getErrorMessage, getFieldErrors } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { toast } from "sonner";
import { getSafeRedirect } from "@/lib/navigation.mjs";

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectUrl = getSafeRedirect(searchParams.get("redirect"));
  const defaultTab = searchParams.get("tab") === "register" ? "register" : "login";

  const { login } = useAuth();
  const [tab, setTab] = useState<"login" | "register">(defaultTab);

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Inline error states
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ [key: string]: string }>({});

  const handleTabChange = (newTab: "login" | "register") => {
    setTab(newTab);
    setErrorMessage(null);
    setFieldErrors({});
  };

  const handleEmailChange = (val: string) => {
    setEmail(val);
    if (errorMessage) setErrorMessage(null);
    if (fieldErrors.email) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.email;
        return next;
      });
    }
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (errorMessage) setErrorMessage(null);
    if (fieldErrors.password) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.password;
        return next;
      });
    }
  };

  const handleFullNameChange = (val: string) => {
    setFullName(val);
    if (errorMessage) setErrorMessage(null);
    if (fieldErrors.fullName) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next.fullName;
        return next;
      });
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const newFieldErrors: { [key: string]: string } = {};

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      newFieldErrors.email = "Vui lòng nhập tên đăng nhập hoặc email";
    }

    if (!password) {
      newFieldErrors.password = "Vui lòng nhập mật khẩu";
    }

    if (Object.keys(newFieldErrors).length > 0) {
      setFieldErrors(newFieldErrors);
      setErrorMessage("Vui lòng điền đầy đủ và chính xác các thông tin được yêu cầu.");
      return;
    }

    setLoading(true);
    try {
      await api.post("/auth/login", {
        username: trimmedEmail,
        password: password,
        rememberMe: rememberMe,
      });

      await login();
      toast.success("Đăng nhập thành công!");
      router.push(redirectUrl);
    } catch (err: any) {
      console.error("Lỗi đăng nhập:", err);
      // Lấy trực tiếp thông điệp lỗi Backend đã ném (RFC 7807 detail)
      const msg = getErrorMessage(err);
      setErrorMessage(msg);

      const serverFieldErrors = getFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors(serverFieldErrors);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    const newFieldErrors: { [key: string]: string } = {};

    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      newFieldErrors.fullName = "Vui lòng nhập họ và tên của bạn";
    }

    if (!trimmedEmail) {
      newFieldErrors.email = "Vui lòng nhập địa chỉ email";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      newFieldErrors.email = "Địa chỉ email không đúng định dạng (vd: user@gmail.com)";
    }

    if (!password) {
      newFieldErrors.password = "Vui lòng nhập mật khẩu";
    } else if (password.length < 6) {
      newFieldErrors.password = "Mật khẩu phải chứa ít nhất 6 ký tự";
    }

    if (!confirmPassword) {
      newFieldErrors.confirmPassword = "Vui lòng xác nhận mật khẩu";
    } else if (confirmPassword !== password) {
      newFieldErrors.confirmPassword = "Mật khẩu xác nhận không khớp";
    }

    if (Object.keys(newFieldErrors).length > 0) {
      setFieldErrors(newFieldErrors);
      setErrorMessage("Vui lòng điền đầy đủ và kiểm tra lại thông tin đăng ký.");
      return;
    }

    setLoading(true);
    try {
      const nameParts = trimmedName.split(/\s+/);
      const firstName = nameParts[0] || trimmedName;
      const lastName = nameParts.slice(1).join(" ") || "";
      const loginName = trimmedEmail.split("@")[0].toLowerCase().replace(/[^a-z0-9._-]/g, "") || trimmedEmail;

      await api.post("/services/uaa/api/register", {
        login: loginName,
        email: trimmedEmail,
        password: password,
        firstName,
        lastName,
        langKey: "en",
      });

      const msg = "Đăng ký thành công! Vui lòng kiểm tra email để kích hoạt tài khoản trước khi đăng nhập.";
      toast.success(msg);
      setSuccessMessage(msg);
      setTimeout(() => setSuccessMessage(null), 5000);
      setTab("login");
    } catch (err: any) {
      console.error("Lỗi đăng ký:", err);
      // Lấy trực tiếp thông điệp lỗi Backend đã ném (RFC 7807 detail)
      const msg = getErrorMessage(err);
      setErrorMessage(msg);

      const serverFieldErrors = getFieldErrors(err);
      if (Object.keys(serverFieldErrors).length > 0) {
        setFieldErrors(serverFieldErrors);
      } else if (msg.toLowerCase().includes("email")) {
        setFieldErrors({ email: msg });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFillDemo = (demoEmail: string, demoPassword: string = "123456") => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setTab("login");
    setErrorMessage(null);
    setFieldErrors({});
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-12 bg-slate-50">
      {/* Left Branding Panel (Desktop Split-Screen) */}
      <div className="hidden lg:flex lg:col-span-5 bg-slate-950 text-white p-12 flex-col justify-between relative overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 rounded-full bg-indigo-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 w-96 h-96 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="relative z-10">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30">
              <BookOpen className="w-5 h-5" />
            </div>
            <span className="font-black text-xl tracking-tight text-white">
              Codemy<span className="text-indigo-400">.</span>
            </span>
          </Link>
        </div>

        <div className="relative z-10 space-y-5 max-w-md">
          <h2 className="text-3xl font-black leading-tight tracking-tight">
            Học lập trình bài bản,{" "}
            <span className="bg-gradient-to-r from-indigo-400 to-cyan-300 bg-clip-text text-transparent">
              làm được dự án thật
            </span>
          </h2>
          <p className="text-sm text-slate-300 leading-relaxed">
            Video HD ngắn gọn, ghi chú ngay trên bài học, lưu tiến độ tự động và mở khóa tức thì sau 30 giây qua VietQR.
          </p>
        </div>

        <p className="relative z-10 text-xs text-slate-500">
          © {new Date().getFullYear()} Codemy E-Learning Platform.
        </p>
      </div>

      {/* Right Auth Column */}
      <div className="lg:col-span-7 flex flex-col justify-between items-center px-4 py-6 bg-gradient-to-b from-slate-50 via-white to-slate-100">
      {/* Top Brand Bar / Back Link */}
      <header className="w-full max-w-md flex items-center justify-between py-2">
        <Link href="/" className="flex lg:hidden items-center gap-2 group">
          <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-md shadow-indigo-200 group-hover:scale-105 transition-transform">
            <BookOpen className="w-4 h-4" />
          </div>
          <span className="font-extrabold text-lg tracking-tight text-slate-900 group-hover:text-indigo-600 transition-colors">
            Codemy<span className="text-indigo-600">.</span>
          </span>
        </Link>

        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-indigo-600 transition-colors py-1.5 px-2.5 rounded-lg hover:bg-slate-100"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Về trang chủ</span>
        </Link>
      </header>

      {/* Main Auth Card */}
      <div className="w-full max-w-md bg-white rounded-3xl shadow-lg shadow-slate-200/50 p-8 space-y-6 my-auto">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">
            {tab === "login" ? "Chào mừng trở lại!" : "Tạo tài khoản Codemy"}
          </h1>
          <p className="text-sm text-slate-600">
            {tab === "login"
              ? "Đăng nhập để tiếp tục các bài học của bạn"
              : "Bắt đầu hành trình học lập trình chuẩn doanh nghiệp"}
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex bg-gray-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => handleTabChange("login")}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-[color,background-color,box-shadow] ${
              tab === "login" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Đăng nhập
          </button>
          <button
            type="button"
            onClick={() => handleTabChange("register")}
            className={`flex-1 py-2 text-xs font-bold rounded-lg transition-[color,background-color,box-shadow] ${
              tab === "register" ? "bg-white text-indigo-600 shadow-sm" : "text-gray-500 hover:text-gray-900"
            }`}
          >
            Đăng ký
          </button>
        </div>

        {/* Global form error banner */}
        <AnimatePresence mode="wait">
          {successMessage && (
            <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <p className="font-medium">{successMessage}</p>
            </div>
          )}

          {errorMessage && (
            <motion.div
              key="form-error-banner"
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.2 }}
              className="p-3.5 rounded-xl bg-red-50 border border-red-200/90 flex items-start gap-3 text-red-700 text-xs leading-relaxed shadow-sm"
              role="alert"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="font-bold text-red-800">
                  {tab === "login" ? "Đăng nhập thất bại" : "Đăng ký thất bại"}
                </p>
                <p className="mt-0.5 text-red-700 font-medium">{errorMessage}</p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Form */}
        {tab === "login" ? (
          <form onSubmit={handleLogin} className="space-y-4" noValidate>
            {/* Email or Username field */}
            <div className="space-y-1.5">
              <label htmlFor="login-identifier" className="text-xs font-semibold text-gray-700">
                Email hoặc tên đăng nhập:
              </label>
              <div className="relative">
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="vidu@gmail.com hoặc tên đăng nhập"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-xl transition-colors focus:outline-none focus:ring-2 ${
                    fieldErrors.email
                      ? "bg-red-50/30 border border-red-400 text-red-900 placeholder-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
                <Mail
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                    fieldErrors.email ? "text-red-500" : "text-gray-400"
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-[11px] font-medium text-red-600 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Password field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700">Mật khẩu:</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2.5 text-sm rounded-xl transition-colors focus:outline-none focus:ring-2 ${
                    fieldErrors.password
                      ? "bg-red-50/30 border border-red-400 text-red-900 placeholder-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
                <Lock
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                    fieldErrors.password ? "text-red-500" : "text-gray-400"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-[11px] font-medium text-red-600 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {fieldErrors.password}
                </p>
              )}
            </div>

            {/* Remember Me checkbox & Forgot Password */}
            <div className="flex items-center justify-between pt-0.5">
              <label className="flex items-center gap-2 cursor-pointer select-none group">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500 cursor-pointer accent-indigo-600"
                />
                <span className="text-xs text-gray-600 group-hover:text-gray-900 transition-colors">
                  Duy trì đăng nhập
                </span>
              </label>

              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                Quên mật khẩu?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] disabled:bg-indigo-400 text-white font-bold rounded-xl text-sm shadow-md shadow-indigo-200 transition-[color,background-color,box-shadow,transform] flex items-center justify-center gap-2"
            >
              <span>{loading ? "Đang xử lý đăng nhập..." : "Đăng nhập ngay"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-4" noValidate>
            {/* Full Name field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700">Họ và tên:</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="Nguyễn Văn A"
                  value={fullName}
                  onChange={(e) => handleFullNameChange(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-xl transition-colors focus:outline-none focus:ring-2 ${
                    fieldErrors.fullName
                      ? "bg-red-50/30 border border-red-400 text-red-900 placeholder-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
                <User
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                    fieldErrors.fullName ? "text-red-500" : "text-gray-400"
                  }`}
                />
              </div>
              {fieldErrors.fullName && (
                <p className="text-[11px] font-medium text-red-600 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {fieldErrors.fullName}
                </p>
              )}
            </div>

            {/* Email or Username field */}
            <div className="space-y-1.5">
              <label htmlFor="login-identifier" className="text-xs font-semibold text-gray-700">
                Email hoặc tên đăng nhập:
              </label>
              <div className="relative">
                <input
                  id="login-identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="vidu@gmail.com hoặc tên đăng nhập"
                  value={email}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  className={`w-full pl-10 pr-4 py-2.5 text-sm rounded-xl transition-colors focus:outline-none focus:ring-2 ${
                    fieldErrors.email
                      ? "bg-red-50/30 border border-red-400 text-red-900 placeholder-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
                <Mail
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                    fieldErrors.email ? "text-red-500" : "text-gray-400"
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-[11px] font-medium text-red-600 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {fieldErrors.email}
                </p>
              )}
            </div>

            {/* Password field */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-gray-700">Mật khẩu:</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Tối thiểu 6 ký tự"
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2.5 text-sm rounded-xl transition-colors focus:outline-none focus:ring-2 ${
                    fieldErrors.password
                      ? "bg-red-50/30 border border-red-400 text-red-900 placeholder-red-300 focus:border-red-500 focus:ring-red-500/20"
                      : "bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
                <Lock
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                    fieldErrors.password ? "text-red-500" : "text-gray-400"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none transition-colors"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="text-[11px] font-medium text-red-600 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {fieldErrors.password}
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                Xác nhận mật khẩu:
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (fieldErrors.confirmPassword) {
                      setFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                    }
                  }}
                  placeholder="Nhập lại mật khẩu"
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 ${
                    fieldErrors.confirmPassword
                      ? "bg-red-50/50 border border-red-300 text-red-900 focus:border-red-500 focus:ring-red-500/20"
                      : "bg-gray-50 border border-gray-200 text-gray-900 focus:bg-white focus:border-indigo-500 focus:ring-indigo-500/20"
                  }`}
                />
                <Lock
                  className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${
                    fieldErrors.confirmPassword ? "text-red-500" : "text-gray-400"
                  }`}
                />
              </div>
              {fieldErrors.confirmPassword && (
                <p className="text-[11px] font-medium text-red-600 flex items-center gap-1 mt-1">
                  <AlertCircle className="w-3 h-3 shrink-0" />
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.98] disabled:bg-indigo-400 text-white font-bold rounded-xl text-sm shadow-md shadow-indigo-200 transition-[color,background-color,box-shadow,transform] flex items-center justify-center gap-2"
            >
              <span>{loading ? "Đang tạo tài khoản..." : "Tạo tài khoản"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Demo accounts quick-picker (dev only) */}
        {process.env.NODE_ENV !== "production" && (
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-700">
            <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
            <span>Chọn nhanh tài khoản thử nghiệm:</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleFillDemo("user@codemy.com", "123456")}
              className="p-2.5 text-left rounded-lg hover:bg-slate-100 transition-colors group"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-gray-800 group-hover:text-indigo-600">Học viên</span>
                <span className="text-xs font-semibold text-indigo-700">123456</span>
              </div>
              <div className="text-xs text-slate-600 truncate mt-1">user@codemy.com</div>
            </button>
            <button
              type="button"
              onClick={() => handleFillDemo("admin@codemy.com", "123456")}
              className="p-2.5 text-left rounded-lg hover:bg-slate-100 transition-colors group"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-gray-800 group-hover:text-indigo-600">Admin 1</span>
                <span className="text-xs font-semibold text-indigo-700">123456</span>
              </div>
              <div className="text-xs text-slate-600 truncate mt-1">admin@codemy.com</div>
            </button>
            <button
              type="button"
              onClick={() => handleFillDemo("admin2@codemy.com", "123456")}
              className="p-2.5 text-left rounded-lg hover:bg-slate-100 transition-colors group"
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-gray-800 group-hover:text-indigo-600">Admin 2</span>
                <span className="text-xs font-semibold text-indigo-700">123456</span>
              </div>
              <div className="text-xs text-slate-600 truncate mt-1">admin2@codemy.com</div>
            </button>
          </div>
        </div>
        )}
      </div>

      {/* Minimal Footer */}
      <footer className="w-full max-w-md text-center text-xs text-slate-600 space-y-2 pt-6 pb-2">
        <div className="flex items-center justify-center gap-3 text-xs font-medium text-slate-600">
          <Link href="/" className="hover:text-indigo-600 transition-colors">
            Trang chủ
          </Link>
          <span>•</span>
          <Link href="/courses" className="hover:text-indigo-600 transition-colors">
            Khóa học
          </Link>
          <span>•</span>
          <span>Điều khoản & Bảo mật</span>
        </div>
        <p className="text-xs text-slate-600">
          © {new Date().getFullYear()} Codemy. Nền tảng học lập trình thực chiến.
        </p>
      </footer>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-gray-400">Đang tải...</div>}>
      <LoginContent />
    </Suspense>
  );
}
