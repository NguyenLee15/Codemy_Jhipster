"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { User, Lock, Shield, CheckCircle2, AlertCircle, Eye, EyeOff } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { api, getErrorMessage } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";

export default function ProfilePage() {
  const { user, refreshUser, isLoading } = useAuth();
  const router = useRouter();

  // Tab
  const [activeTab, setActiveTab] = useState<"profile" | "password">("profile");

  // Profile Form
  const [fullName, setFullName] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);

  // Password Form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [passwordFieldErrors, setPasswordFieldErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login?redirect=/profile");
      return;
    }
    if (user) {
      setFullName(user.fullName || "");
    }
  }, [user, isLoading, router]);

  const switchTab = (tab: "profile" | "password") => {
    setActiveTab(tab);
    setProfileError(null);
    setProfileSuccess(null);
    setPasswordError(null);
    setPasswordSuccess(null);
    setPasswordFieldErrors({});
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setProfileError("Họ và tên không được để trống.");
      return;
    }

    setSavingProfile(true);
    try {
      const parts = trimmedName.split(/\s+/);
      const firstName = parts[0] || trimmedName;
      const lastName = parts.slice(1).join(" ") || "";
      await api.post("/services/uaa/api/account", {
        login: user?.login,
        firstName: firstName.slice(0, 50),
        lastName: lastName.slice(0, 50),
        email: user?.email,
        langKey: "vi",
        ...(user?.avatarUrl ? { imageUrl: user.avatarUrl } : {}),
      });
      await refreshUser();
      setProfileSuccess("Cập nhật thông tin tài khoản thành công!");
    } catch (err: any) {
      setProfileError(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);
    const errors: { [key: string]: string } = {};

    if (!currentPassword) {
      errors.currentPassword = "Vui lòng nhập mật khẩu hiện tại";
    }

    if (!newPassword) {
      errors.newPassword = "Vui lòng nhập mật khẩu mới";
    } else if (newPassword.length < 8 || newPassword.length > 100) {
      errors.newPassword = "Mật khẩu mới phải có từ 8 đến 100 ký tự";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Vui lòng xác nhận mật khẩu mới";
    } else if (newPassword && newPassword !== confirmPassword) {
      errors.confirmPassword = "Mật khẩu xác nhận không khớp";
    }

    if (Object.keys(errors).length > 0) {
      setPasswordFieldErrors(errors);
      setPasswordError("Vui lòng kiểm tra lại thông tin mật khẩu bên dưới.");
      return;
    }

    setSavingPassword(true);
    try {
      await api.post("/services/uaa/api/account/change-password", {
        currentPassword,
        newPassword,
      });
      setPasswordSuccess("Đổi mật khẩu thành công!");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordFieldErrors({});
    } catch (err: any) {
      const msg = getErrorMessage(err);
      setPasswordError(msg);
      setPasswordFieldErrors({});
    } finally {
      setSavingPassword(false);
    }
  };

  if (isLoading || !user) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-gray-500">Đang tải thông tin tài khoản...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Cài đặt tài khoản
        </h1>
        <p className="text-sm text-slate-500">
          Quản lý thông tin định danh và bảo mật tài khoản của bạn.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        {/* Left Tabs */}
        <div className="space-y-2">
          <button
            onClick={() => switchTab("profile")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "profile"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/60"
            }`}
          >
            <User className="w-4 h-4" />
            <span>Thông tin cá nhân</span>
          </button>

          <button
            onClick={() => switchTab("password")}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all ${
              activeTab === "password"
                ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/60"
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>Đổi mật khẩu</span>
          </button>
        </div>

        {/* Right Form Card */}
        <div className="md:col-span-3 bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm">
          {activeTab === "profile" ? (
            <form onSubmit={handleUpdateProfile} className="space-y-6" noValidate>
              <div className="flex items-center gap-4 pb-6 border-b border-slate-100">
                <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xl flex items-center justify-center">
                  {user.fullName ? user.fullName.charAt(0).toUpperCase() : "U"}
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">{user.fullName}</h3>
                  <p className="text-xs text-slate-400">{user.email}</p>
                  <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-semibold text-[10px]">
                    <Shield className="w-3 h-3" />
                    <span>{user.role === "ADMIN" ? "Quản trị viên" : "Học viên"}</span>
                  </span>
                </div>
              </div>

              {/* Inline Messages */}
              <AnimatePresence mode="wait">
                {profileError && (
                  <motion.div
                    key="profile-error"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5"
                    role="alert"
                  >
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span className="font-medium">{profileError}</span>
                  </motion.div>
                )}
                {profileSuccess && (
                  <motion.div
                    key="profile-success"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-medium">{profileSuccess}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Email tài khoản:</label>
                  <input
                    type="email"
                    value={user.email}
                    disabled
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-500 cursor-not-allowed"
                  />
                  <p className="text-[11px] text-slate-400">Email dùng để đăng nhập và nhận thông tin tài khoản.</p>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Họ và tên hiển thị:</label>
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => {
                      setFullName(e.target.value);
                      if (profileError) setProfileError(null);
                      if (profileSuccess) setProfileSuccess(null);
                    }}
                    className={`w-full px-4 py-2.5 rounded-xl text-sm transition-colors focus:outline-none focus:ring-2 ${
                      profileError
                        ? "bg-red-50/20 border border-red-400 text-red-900 focus:border-red-500 focus:ring-red-500/20"
                        : "bg-white border border-slate-200 text-slate-900 focus:border-indigo-500 focus:ring-indigo-500/20"
                    }`}
                    maxLength={100}
                    required
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-200 transition-all flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{savingProfile ? "Đang lưu..." : "Lưu thay đổi"}</span>
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleChangePassword} className="space-y-5" noValidate>
              <h3 className="font-bold text-base text-slate-900 border-b border-slate-100 pb-4">
                Thay đổi mật khẩu đăng nhập
              </h3>

              {/* Inline Messages */}
              <AnimatePresence mode="wait">
                {passwordError && (
                  <motion.div
                    key="password-error"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2.5"
                    role="alert"
                  >
                    <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <span className="font-medium">{passwordError}</span>
                  </motion.div>
                )}
                {passwordSuccess && (
                  <motion.div
                    key="password-success"
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span className="font-medium">{passwordSuccess}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Mật khẩu hiện tại:</label>
                  <div className="relative">
                    <input
                      type={showCurrentPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={currentPassword}
                      onChange={(e) => {
                        setCurrentPassword(e.target.value);
                        if (passwordError) setPasswordError(null);
                        if (passwordFieldErrors.currentPassword) {
                          setPasswordFieldErrors((prev) => ({ ...prev, currentPassword: "" }));
                        }
                      }}
                      className={`w-full px-4 pr-11 py-2.5 rounded-xl text-sm transition-colors focus:outline-none focus:ring-2 ${
                        passwordFieldErrors.currentPassword
                          ? "bg-red-50/20 border border-red-400 text-red-900 focus:border-red-500 focus:ring-red-500/20"
                          : "bg-white border border-slate-200 text-slate-900 focus:border-indigo-500 focus:ring-indigo-500/20"
                      }`}
                      maxLength={100}
                    required
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                      tabIndex={-1}
                      aria-label={showCurrentPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordFieldErrors.currentPassword && (
                    <p className="text-[11px] font-medium text-red-600 flex items-center gap-1 mt-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      {passwordFieldErrors.currentPassword}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Mật khẩu mới:</label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? "text" : "password"}
                      placeholder="Từ 8 đến 100 ký tự"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (passwordError) setPasswordError(null);
                        if (passwordFieldErrors.newPassword) {
                          setPasswordFieldErrors((prev) => ({ ...prev, newPassword: "" }));
                        }
                      }}
                      className={`w-full px-4 pr-11 py-2.5 rounded-xl text-sm transition-colors focus:outline-none focus:ring-2 ${
                        passwordFieldErrors.newPassword
                          ? "bg-red-50/20 border border-red-400 text-red-900 focus:border-red-500 focus:ring-red-500/20"
                          : "bg-white border border-slate-200 text-slate-900 focus:border-indigo-500 focus:ring-indigo-500/20"
                      }`}
                      maxLength={100}
                    required
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword(!showNewPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                      tabIndex={-1}
                      aria-label={showNewPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordFieldErrors.newPassword && (
                    <p className="text-[11px] font-medium text-red-600 flex items-center gap-1 mt-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      {passwordFieldErrors.newPassword}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Xác nhận mật khẩu mới:</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? "text" : "password"}
                      placeholder="Nhập lại mật khẩu mới"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (passwordError) setPasswordError(null);
                        if (passwordFieldErrors.confirmPassword) {
                          setPasswordFieldErrors((prev) => ({ ...prev, confirmPassword: "" }));
                        }
                      }}
                      className={`w-full px-4 pr-11 py-2.5 rounded-xl text-sm transition-colors focus:outline-none focus:ring-2 ${
                        passwordFieldErrors.confirmPassword
                          ? "bg-red-50/20 border border-red-400 text-red-900 focus:border-red-500 focus:ring-red-500/20"
                          : "bg-white border border-slate-200 text-slate-900 focus:border-indigo-500 focus:ring-indigo-500/20"
                      }`}
                      maxLength={100}
                    required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 focus:outline-none"
                      tabIndex={-1}
                      aria-label={showConfirmPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                    >
                      {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {passwordFieldErrors.confirmPassword && (
                    <p className="text-[11px] font-medium text-red-600 flex items-center gap-1 mt-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      {passwordFieldErrors.confirmPassword}
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-200 transition-all flex items-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>{savingPassword ? "Đang xử lý..." : "Cập nhật mật khẩu"}</span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
