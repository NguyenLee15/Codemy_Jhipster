"use client";

import React, { useEffect, useState } from "react";
import { Search, CheckCircle2, Clock, XCircle, Eye } from "lucide-react";
import Link from "next/link";
import { api } from "@/lib/api";
import { formatVND } from "@/lib/utils";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [keyword, setKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalItems, setTotalItems] = useState(0);
  const pageSize = 20;

  useEffect(() => {
    async function fetchOrders() {
      setLoading(true);
      try {
        const res = await api.get(`/services/course/api/orders?page=${page}&size=${pageSize}&sort=id,desc`);
        const list = Array.isArray(res.data) ? res.data : (res.data?.content || []);
        const rawTotal = res.headers?.["x-total-count"];
        const parsedTotal = rawTotal != null && rawTotal !== "" ? Number(rawTotal) : NaN;
        setTotalItems(Number.isFinite(parsedTotal) ? parsedTotal : list.length);
        const sorted = [...list].sort((a: any, b: any) => {
          const timeA = new Date(a.createdAt || 0).getTime() || a.id || 0;
          const timeB = new Date(b.createdAt || 0).getTime() || b.id || 0;
          return timeB - timeA;
        });
        setOrders(sorted);
      } catch (err) {
        console.error("Lỗi lấy danh sách đơn hàng admin:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, [page]);

  const filteredOrders = orders.filter((o) => {
    const matchCode = keyword ? o.orderCode?.toLowerCase().includes(keyword.toLowerCase()) : true;
    const matchStatus = statusFilter === "ALL" ? true : o.status === statusFilter;
    return matchCode && matchStatus;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight">Quản lý Đơn hàng</h1>
        <p className="text-sm text-slate-600 mt-1">Theo dõi toàn bộ đơn mua khóa học và thanh toán PayOS.</p>
      </div>

      {/* Filter and Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <input
            type="text"
            placeholder="Tìm theo mã đơn hàng..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto">
          {["ALL", "PAID", "PENDING", "CANCELLED"].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {st === "ALL" ? "Tất cả" : st === "PAID" ? "Đã thanh toán" : st === "PENDING" ? "Chờ thanh toán" : "Đã hủy"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-20 text-center">
          <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-slate-500">Đang tải danh sách đơn hàng...</p>
        </div>
      ) : (
        <>
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
          <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-100">
                <tr>
                  <th className="py-3 px-4">Mã đơn</th>
                  <th className="py-3 px-4">User ID</th>
                  <th className="py-3 px-4">Tổng tiền</th>
                  <th className="py-3 px-4">Thực thu</th>
                  <th className="py-3 px-4">Thời gian</th>
                  <th className="py-3 px-4">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {filteredOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900"><Link href={`/admin/orders/${o.orderCode}`} className="inline-flex items-center gap-1.5 hover:text-indigo-600">#{o.orderCode}<Eye className="h-3.5 w-3.5" /></Link></td>
                    <td className="py-3.5 px-4 font-mono text-slate-500">{o.userId}</td>
                    <td className={`py-3.5 px-4 tabular-nums ${o.totalAmount !== o.finalAmount ? "text-slate-400 line-through" : "text-slate-700"}`}>
                      {formatVND(o.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-purple-700 tabular-nums">{formatVND(o.finalAmount)}</td>
                    <td className="py-3.5 px-4 text-slate-500 tabular-nums">{new Date(o.createdAt).toLocaleString("vi-VN")}</td>
                    <td className="py-3.5 px-4">
                      {o.status === "PAID" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Đã thanh toán
                        </span>
                      ) : o.status === "PENDING" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                          <Clock className="w-3 h-3" /> Chờ thanh toán
                        </span>
                      ) : o.status === "REFUNDED" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                          Đã hoàn tiền
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200">
                          <XCircle className="w-3 h-3" /> Đã hủy
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
          </table>
        </div>
        {totalItems > pageSize && (
          <div className="flex items-center justify-between pt-2 text-xs">
            <span className="text-slate-500 tabular-nums">
              Trang {page + 1} / {Math.max(1, Math.ceil(totalItems / pageSize))} ({totalItems} đơn hàng)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 disabled:opacity-40"
              >
                Trang trước
              </button>
              <button
                type="button"
                disabled={(page + 1) * pageSize >= totalItems}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white font-semibold text-slate-700 disabled:opacity-40"
              >
                Trang sau
              </button>
            </div>
          </div>
        )}
      </>
      )}
    </div>
  );
}
