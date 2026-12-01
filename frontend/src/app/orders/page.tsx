"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { 
  ShoppingBag, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  BookOpen
} from "lucide-react";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth-context";
import { formatVND } from "@/lib/utils";

interface OrderItem {
  id: number;
  courseTitleSnapshot: string;
  finalPrice: number;
}

interface Order {
  id: number;
  orderCode: string;
  totalAmount: number;
  finalAmount: number;
  status: "PENDING" | "PAID" | "CANCELLED" | "REFUNDED";
  createdAt: string;
  items?: OrderItem[];
}

export default function MyOrdersPage() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>([]);
  const [statusFilter, setStatusFilter] = useState<"ALL" | "PAID" | "PENDING" | "CANCELLED">("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login?redirect=/orders");
      return;
    }

    async function fetchOrders() {
      try {
        const res = await api.get("/services/course/api/orders/my?page=0&size=50");
        const list = Array.isArray(res.data)
          ? res.data
          : Array.isArray(res.data?.content)
          ? res.data.content
          : [];
        const sorted = [...list].sort((a: any, b: any) => {
          const timeA = new Date(a.createdAt || 0).getTime() || a.id || 0;
          const timeB = new Date(b.createdAt || 0).getTime() || b.id || 0;
          return timeB - timeA;
        });
        setOrders(sorted);
      } catch (err) {
        console.error("Lỗi lấy lịch sử đơn hàng:", err);
      } finally {
        setLoading(false);
      }
    }

    if (user) {
      fetchOrders();
    }
  }, [user, isLoading, router]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PAID":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Đã thanh toán</span>
          </span>
        );
      case "PENDING":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/80 shadow-2xs">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>Chờ thanh toán</span>
          </span>
        );
      case "CANCELLED":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200/80 shadow-2xs">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            <span>Đã hủy</span>
          </span>
        );
      default:
        return (
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
            {status}
          </span>
        );
    }
  };

  if (isLoading || loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-semibold text-slate-500">Đang tải lịch sử đơn hàng của bạn...</p>
      </div>
    );
  }

  const filteredOrders = orders.filter((o) => {
    if (statusFilter === "ALL") return true;
    return o.status === statusFilter;
  });

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header & Breadcrumb */}
      <div className="space-y-2 border-b border-slate-200/80 pb-6">
        <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
          <Link href="/" className="hover:text-slate-900 transition-colors">Trang chủ</Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-indigo-600 font-bold">Lịch sử đơn hàng</span>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
              Lịch sử giao dịch & Đơn hàng
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Theo dõi tình trạng đơn hàng và biên lai thanh toán trực tuyến qua VietQR PayOS.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-indigo-600 bg-indigo-50/80 hover:bg-indigo-600 hover:text-white rounded-xl transition-all active:scale-[0.97] self-start sm:self-auto"
          >
            <BookOpen className="w-4 h-4" />
            <span>Mua thêm khóa học</span>
          </Link>
        </div>

        {/* Status Filters */}
        {orders.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-4">
            {[
              { id: "ALL", label: "Tất cả", count: orders.length },
              { id: "PAID", label: "Đã thanh toán", count: orders.filter(o => o.status === "PAID").length },
              { id: "PENDING", label: "Chờ thanh toán", count: orders.filter(o => o.status === "PENDING").length },
              { id: "CANCELLED", label: "Đã hủy", count: orders.filter(o => o.status === "CANCELLED").length },
            ].map((f) => {
              const active = statusFilter === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => setStatusFilter(f.id as any)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl border transition-all ${
                    active
                      ? "bg-indigo-50 text-indigo-700 border-indigo-600 shadow-2xs font-bold"
                      : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <span>{f.label}</span>
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    active ? "bg-indigo-200/70 text-indigo-800" : "bg-slate-100 text-slate-500"
                  }`}>
                    {f.count}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {filteredOrders.length > 0 ? (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div 
              key={order.id} 
              className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              {/* Order Info Left */}
              <div className="space-y-3 flex-1">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono font-bold text-sm text-slate-900 tracking-tight">
                    #{order.orderCode}
                  </span>
                  {getStatusBadge(order.status)}
                </div>

                <p className="text-xs text-slate-400 tabular-nums">
                  Thời gian tạo: {order.createdAt ? new Date(order.createdAt).toLocaleString("vi-VN") : "—"}
                </p>

                {order.items && order.items.length > 0 && (
                  <div className="pt-1 space-y-1">
                    <p className="text-xs font-bold text-slate-700">Khóa học đăng ký:</p>
                    <ul className="space-y-1">
                      {order.items.map((it) => (
                        <li key={it.id} className="text-xs text-slate-600 flex items-center justify-between gap-4 max-w-lg">
                          <span className="truncate">{it.courseTitleSnapshot}</span>
                          <span className="font-semibold text-slate-900 tabular-nums shrink-0">{formatVND(it.finalPrice)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {order.status === "CANCELLED" && (
                  <p className="text-[11px] text-slate-400 italic">
                    * Đơn hàng đã quá thời hạn thanh toán (15 phút) và tự động bị hủy để bảo đảm an toàn.
                  </p>
                )}
              </div>

              {/* Amount & Actions Right */}
              <div className="flex md:flex-col items-center md:items-end justify-between gap-3 border-t md:border-t-0 pt-4 md:pt-0 shrink-0">
                <div className="text-left md:text-right">
                  <span className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold block">Tổng thanh toán</span>
                  <span className="text-xl font-black text-slate-950 tabular-nums">
                    {formatVND(order.finalAmount)}
                  </span>
                </div>

                {order.status === "PENDING" && (
                  <Link
                    href={`/checkout/${order.orderCode}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md shadow-indigo-600/20 active:scale-[0.97] transition-all"
                  >
                    <span>Quét mã thanh toán</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-24 bg-white rounded-3xl border border-slate-200/80 p-8 space-y-4 max-w-md mx-auto shadow-xs">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-900">
              {statusFilter === "ALL" 
                ? "Bạn chưa có đơn hàng nào" 
                : `Không có đơn hàng nào ở trạng thái "${statusFilter === "PAID" ? "Đã thanh toán" : statusFilter === "PENDING" ? "Chờ thanh toán" : "Đã hủy"}"`}
            </h3>
            <p className="text-xs text-slate-500 max-w-xs mx-auto">
              Khi bạn đăng ký khóa học, toàn bộ biên lai hóa đơn và trạng thái VietQR sẽ được lưu trữ an toàn tại đây.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-indigo-700 transition-all active:scale-[0.97]"
          >
            <span>Khám phá khóa học ngay</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* Security guarantee */}
      <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-4">
        <ShieldCheck className="w-4 h-4 text-emerald-500" />
        <span>Giao dịch thanh toán được bảo vệ bởi chuẩn mã hóa Spring Security & PayOS VietQR.</span>
      </div>

    </div>
  );
}
