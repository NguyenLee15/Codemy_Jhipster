"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, ShoppingBag, Users, DollarSign, ArrowRight, CheckCircle2, Clock, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { formatVND } from "@/lib/utils";

export default function AdminDashboardPage() {
  const [coursesCount, setCoursesCount] = useState(0);
  const [ordersCount, setOrdersCount] = useState(0);
  const [orders, setOrders] = useState<any[]>([]);
  const [usersCount, setUsersCount] = useState(0);
  const [revenue, setRevenue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    async function loadStats() {
      try {
        const [coursesResult, ordersResult, orderSummaryResult, usersResult] = await Promise.allSettled([
          api.get("/services/course/api/courses?page=0&size=1"),
          api.get("/services/course/api/orders?page=0&size=10&sort=id,desc"),
          api.get("/services/course/api/orders/summary"),
          api.get("/services/uaa/api/users?page=0&size=1"),
        ]);

        const parseTotal = (res: any, list: any[]) => {
          const raw = res?.headers?.["x-total-count"];
          const parsed = raw !== undefined ? Number(raw) : NaN;
          return Number.isFinite(parsed) ? parsed : list.length;
        };

        let failedCount = 0;

        if (coursesResult.status === "fulfilled") {
          const coursesRes = coursesResult.value;
          const cList = Array.isArray(coursesRes.data) ? coursesRes.data : (coursesRes.data?.content || []);
          setCoursesCount(parseTotal(coursesRes, cList));
        } else {
          failedCount++;
        }

        const oList = ordersResult.status === "fulfilled"
          ? (Array.isArray(ordersResult.value.data) ? ordersResult.value.data : (ordersResult.value.data?.content || []))
          : (failedCount++, []);
        const sortedOrders = [...oList].sort((a: any, b: any) => {
          const timeA = new Date(a.createdAt || 0).getTime() || a.id || 0;
          const timeB = new Date(b.createdAt || 0).getTime() || b.id || 0;
          return timeB - timeA;
        });
        setOrders(sortedOrders);

        if (orderSummaryResult.status === "fulfilled") {
          const summaryData = orderSummaryResult.value.data;
          setOrdersCount(
            typeof summaryData?.totalOrders === "number"
              ? summaryData.totalOrders
              : parseTotal(ordersResult.status === "fulfilled" ? ordersResult.value : null, oList)
          );
          setRevenue(Number(summaryData?.totalRevenue || 0));
        } else {
          failedCount++;
          if (ordersResult.status === "fulfilled") {
            setOrdersCount(parseTotal(ordersResult.value, oList));
          }
        }

        if (usersResult.status === "fulfilled") {
          const usersRes = usersResult.value;
          const uList = Array.isArray(usersRes.data) ? usersRes.data : (usersRes.data?.content || []);
          setUsersCount(parseTotal(usersRes, uList));
        } else {
          failedCount++;
        }

        if (failedCount > 0) {
          setLoadError("Một số dữ liệu thống kê không thể tải đầy đủ. Vui lòng thử lại.");
        }
      } catch (err) {
        console.error("Lỗi tải dashboard stats:", err);
        setLoadError("Không thể tải đầy đủ dữ liệu thống kê. Vui lòng thử lại.");
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="py-20 text-center">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-500">Đang tổng hợp dữ liệu thống kê...</p>
      </div>
    );
  }

  const kpis = [
    { title: "Khóa học trong hệ thống", value: coursesCount, icon: BookOpen, color: "text-indigo-600", bg: "bg-indigo-50" },
    { title: "Tổng số đơn hàng", value: ordersCount, icon: ShoppingBag, color: "text-blue-600", bg: "bg-blue-50" },
    { title: "Doanh thu thanh toán", value: formatVND(revenue), icon: DollarSign, color: "text-emerald-600", bg: "bg-emerald-50" },
    { title: "Tổng số người dùng", value: usersCount, icon: Users, color: "text-amber-600", bg: "bg-amber-50" },
  ];

  return (
    <div className="space-y-8">
      {loadError && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
          {loadError}
        </div>
      )}
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Bảng điều khiển Quản trị</h1>
        <p className="text-sm text-slate-600 mt-1">Tổng quan hoạt động kinh doanh và người dùng nền tảng Codemy.</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 font-medium">{kpi.title}</span>
                <div className={`p-2.5 rounded-xl ${kpi.bg} ${kpi.color}`}>
                  <Icon className="w-5 h-5" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">{kpi.value}</p>
            </div>
          );
        })}
      </div>

      {/* Revenue Bar Chart (7 recent days from loaded orders) */}
      {orders.length > 0 && (() => {
        const dayMap = new Map<string, number>();
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const key = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
          dayMap.set(key, 0);
        }
        orders.forEach((o) => {
          if (o.status === "PAID" && o.createdAt) {
            const d = new Date(o.createdAt);
            const key = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
            if (dayMap.has(key)) {
              dayMap.set(key, (dayMap.get(key) || 0) + Number(o.finalAmount || 0));
            }
          }
        });
        const bars = Array.from(dayMap.entries());
        const maxVal = Math.max(...bars.map((b) => b[1]), 1);
        return (
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base text-slate-900">Biểu đồ doanh thu 7 ngày gần nhất</h2>
              <span className="text-xs text-slate-500">Đơn đã thanh toán</span>
            </div>
            <div className="grid grid-cols-7 gap-3 items-end h-36 pt-4">
              {bars.map(([label, val]) => {
                const heightPct = val > 0 ? Math.max(10, Math.round((val * 100) / maxVal)) : 4;
                return (
                  <div key={label} className="flex flex-col items-center gap-2 h-full justify-end">
                    <div
                      title={`${label}: ${formatVND(val)}`}
                      className={`w-full max-w-[36px] rounded-t-lg transition-all ${val > 0 ? "bg-indigo-600 hover:bg-indigo-500" : "bg-slate-100"}`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums">{label}</span>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      {/* Order Status Breakdown */}
      {orders.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-4">
          <h2 className="font-bold text-base text-slate-900">Phân bổ trạng thái đơn hàng (gần đây)</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            {[
              { key: "PAID", label: "Đã thanh toán", bar: "bg-emerald-500", text: "text-emerald-700" },
              { key: "PENDING", label: "Chờ thanh toán", bar: "bg-amber-500", text: "text-amber-700" },
              { key: "CANCELLED", label: "Đã hủy", bar: "bg-rose-500", text: "text-rose-700" },
              { key: "REFUNDED", label: "Hoàn tiền", bar: "bg-slate-400", text: "text-slate-700" },
            ].map((item) => {
              const count = orders.filter((o) => o.status === item.key).length;
              const pct = Math.round((count * 100) / orders.length);
              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between font-semibold">
                    <span className={item.text}>{item.label}</span>
                    <span className="tabular-nums text-slate-600">{count} ({pct}%)</span>
                  </div>
                  <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className={`h-full ${item.bar} rounded-full`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Orders */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-bold text-base text-slate-900">Đơn hàng mới nhất</h2>
            <p className="text-sm text-slate-600">Các giao dịch phát sinh gần đây trên hệ thống</p>
          </div>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:text-indigo-700"
          >
            <span>Xem tất cả</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {orders.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-600 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Mã đơn</th>
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4">Số tiền</th>
                  <th className="py-3 px-4">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {orders.slice(0, 5).map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">#{order.orderCode}</td>
                    <td className="py-3.5 px-4 text-slate-500">
                      {order.createdAt ? new Date(order.createdAt).toLocaleString("vi-VN") : "—"}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-indigo-600">{formatVND(order.finalAmount)}</td>
                    <td className="py-3.5 px-4">
                      {order.status === "PAID" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Đã thanh toán
                        </span>
                      ) : order.status === "CANCELLED" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                          <XCircle className="w-3 h-3" /> Đã hủy
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                          <Clock className="w-3 h-3" /> Chờ thanh toán
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-xs text-slate-400 py-8 text-center">Chưa có giao dịch nào.</p>
        )}
      </div>
    </div>
  );
}
