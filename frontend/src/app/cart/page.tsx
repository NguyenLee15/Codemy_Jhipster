"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingCart, Trash2, ArrowRight, BookOpen, AlertCircle, ShieldCheck } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { useAuth } from "@/lib/auth-context";
import { api, getErrorMessage } from "@/lib/api";
import { formatVND } from "@/lib/utils";
import { toast } from "sonner";

export default function CartPage() {
  const { items, removeItem, clearCart } = useCart();
  const { user } = useAuth();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalOriginal = items.reduce((sum, it) => sum + it.price, 0);
  const totalFinal = items.reduce((sum, it) => sum + (it.salePrice != null && it.salePrice < it.price ? it.salePrice : it.price), 0);
  const totalSaved = Math.max(0, totalOriginal - totalFinal);

  const handleCheckout = async () => {
    if (!user) {
      router.push("/login?redirect=/cart");
      return;
    }
    if (items.length === 0) return;

    setSubmitting(true);
    setError(null);
    try {
      const res = await api.post("/services/course/api/orders", {
        courseIds: items.map((i) => i.id),
      });
      const orderCode = res.data?.orderCode;
      if (orderCode) {
        clearCart();
        router.push(`/checkout/${orderCode}`);
      } else {
        toast.success("Đã tạo đơn hàng!");
        clearCart();
        router.push("/orders");
      }
    } catch (err: any) {
      const msg = getErrorMessage(err, "Không thể tạo đơn hàng. Vui lòng thử lại.");
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="border-b border-slate-200/80 pb-5 flex items-center justify-between">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight flex items-center gap-2.5">
            <ShoppingCart className="w-7 h-7 text-indigo-600" />
            <span>Giỏ hàng của bạn</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            {items.length} khóa học đang chờ thanh toán
          </p>
        </div>
        {items.length > 0 && (
          <button
            type="button"
            onClick={clearCart}
            className="text-xs font-semibold text-rose-600 hover:underline"
          >
            Xóa tất cả
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200/80 p-12 text-center space-y-4 shadow-sm">
          <div className="w-16 h-16 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <ShoppingCart className="w-8 h-8" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">Giỏ hàng đang trống</h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Hãy khám phá thư viện khóa học và thêm những khóa học bạn quan tâm vào giỏ để thanh toán cùng lúc.
          </p>
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-md shadow-indigo-600/20 transition-all"
          >
            <BookOpen className="w-4 h-4" />
            <span>Khám phá khóa học</span>
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => {
              const hasSale = item.salePrice != null && item.salePrice < item.price;
              const finalPrice = hasSale ? item.salePrice! : item.price;
              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <Link href={`/courses/${item.slug}`} className="w-24 h-14 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                      <img
                        src={item.thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400"}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0">
                      <Link href={`/courses/${item.slug}`} className="font-bold text-sm text-slate-900 hover:text-indigo-600 line-clamp-2">
                        {item.title}
                      </Link>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {item.instructorName || "Codemy Instructor"}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-center shrink-0">
                    <div className="text-right">
                      <p className="font-black text-sm text-indigo-600 tabular-nums">
                        {finalPrice === 0 ? "Miễn phí" : formatVND(finalPrice)}
                      </p>
                      {hasSale && (
                        <p className="text-xs text-slate-400 line-through tabular-nums">
                          {formatVND(item.price)}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label={`Xóa ${item.title} khỏi giỏ hàng`}
                      onClick={() => removeItem(item.id)}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right: Summary */}
          <aside className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-5 lg:sticky lg:top-24">
            <h2 className="text-base font-bold text-slate-900 border-b border-slate-100 pb-3">
              Tổng cộng đơn hàng
            </h2>
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Tạm tính ({items.length} khóa học)</span>
                <span className="tabular-nums font-medium">{formatVND(totalOriginal)}</span>
              </div>
              {totalSaved > 0 && (
                <div className="flex items-center justify-between text-emerald-600">
                  <span>Tiết kiệm khuyến mãi</span>
                  <span className="tabular-nums font-semibold">-{formatVND(totalSaved)}</span>
                </div>
              )}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="font-bold text-slate-900">Thành tiền</span>
                <span className="text-2xl font-black text-indigo-600 tabular-nums">{formatVND(totalFinal)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={handleCheckout}
              className="w-full py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white font-bold text-sm shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 transition-all"
            >
              <span>{submitting ? "Đang tạo đơn hàng..." : "Thanh toán tất cả"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <p className="text-xs text-slate-400 flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-500" />
              <span>Kích hoạt tự động ngay sau khi chuyển khoản</span>
            </p>
          </aside>
        </div>
      )}
    </div>
  );
}
