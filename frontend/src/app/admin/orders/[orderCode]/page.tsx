"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, CreditCard, ExternalLink, User, XCircle } from "lucide-react";
import { useEffect, useState } from "react";
import { api, getErrorMessage } from "@/lib/api";
import { formatVND } from "@/lib/utils";

type OrderItem = {
  id: number;
  courseId?: number;
  courseTitleSnapshot: string;
  thumbnailUrl?: string;
  courseSlug?: string;
  categoryName?: string;
  originalPrice: number;
  discountPercent?: number;
  discountAmount: number;
  finalPrice: number;
};
type OrderDetail = { orderCode: string; userId?: number; userEmail?: string; userFullName?: string; totalAmount: number; discountAmount: number; finalAmount: number; status: string; expiredAt?: string; createdAt?: string; updatedAt?: string; paidAt?: string; items: OrderItem[] };

function formatDate(value?: string) { return value ? new Date(value).toLocaleString("vi-VN") : "Chưa có dữ liệu"; }

function formatStatusLabel(status: string) {
  if (status === "PAID") return "Đã thanh toán";
  if (status === "PENDING") return "Chờ thanh toán";
  if (status === "CANCELLED") return "Đã hủy";
  if (status === "REFUNDED") return "Đã hoàn tiền";
  return status;
}

export default function AdminOrderDetailPage({ params }: { params: { orderCode: string } }) {
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    async function loadDetail() {
      try {
        const [response, coursesRes] = await Promise.all([
          api.get(`/services/course/api/orders/${params.orderCode}`),
          api.get("/services/course/api/courses?page=0&size=100").catch(() => ({ data: [] })),
        ]);
        const data: OrderDetail = response.data;
        const courseList = Array.isArray(coursesRes.data) ? coursesRes.data : (coursesRes.data?.content || []);
        const courseMap = new Map<number, { thumbnailUrl?: string; slug?: string; categoryName?: string }>();
        for (const c of courseList) {
          if (c?.id != null) {
            courseMap.set(Number(c.id), {
              thumbnailUrl: c.thumbnailUrl,
              slug: c.slug,
              categoryName: c.categoryName,
            });
          }
        }
        if (Array.isArray(data.items)) {
          data.items = data.items.map((it) => {
            const meta = it.courseId != null ? courseMap.get(Number(it.courseId)) : undefined;
            return {
              ...it,
              thumbnailUrl: it.thumbnailUrl || meta?.thumbnailUrl,
              courseSlug: it.courseSlug || meta?.slug,
              categoryName: it.categoryName || meta?.categoryName,
            };
          });
        }
        if (!data.userFullName && data.userId) {
          try {
            const userRes = await api.get(`/services/uaa/api/users/by-id/${data.userId}`);
            const u = userRes.data;
            const fullName = [u?.firstName, u?.lastName].filter(Boolean).join(" ").trim() || u?.login;
            data.userFullName = fullName || `User #${data.userId}`;
            data.userEmail = u?.email || data.userEmail;
          } catch {
            data.userFullName = `User #${data.userId}`;
          }
        }
        if (!cancelled) setOrder(data);
      } catch (err) {
        if (!cancelled) setError(getErrorMessage(err));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadDetail();
    return () => {
      cancelled = true;
    };
  }, [params.orderCode]);

  if (loading) return <div className="py-20 text-center text-sm text-slate-500">Đang tải chi tiết đơn hàng...</div>;
  if (error) return <div className="space-y-4"><Link href="/admin/orders" className="inline-flex items-center gap-2 text-sm text-indigo-600"><ArrowLeft className="w-4 h-4" />Quay lại danh sách</Link><div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">{error}</div></div>;
  if (!order) return <div className="py-20 text-center text-sm text-slate-500">Không tìm thấy đơn hàng.</div>;

  const statusIcon = order.status === "PAID" ? <CheckCircle2 className="h-4 w-4" /> : order.status === "PENDING" ? <Clock className="h-4 w-4" /> : <XCircle className="h-4 w-4" />;
  return (
    <div className="space-y-6">
      <Link href="/admin/orders" className="inline-flex items-center gap-2 text-sm font-semibold text-indigo-600 hover:text-indigo-800"><ArrowLeft className="w-4 h-4" />Quay lại đơn hàng</Link>
      <div><h1 className="text-2xl font-black text-slate-900">Đơn hàng #{order.orderCode}</h1><p className="mt-1 text-sm text-slate-600">Chi tiết lấy trực tiếp từ dữ liệu server.</p></div>
      <div className="grid gap-6 lg:grid-cols-[1fr_340px] items-start">
        <div className="space-y-5">
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">Khóa học trong đơn ({order.items?.length || 0})</h2>
              <span className="text-xs font-medium text-slate-500">Đơn giá &amp; ưu đãi áp dụng</span>
            </div>
            <div className="divide-y divide-slate-100">
              {order.items?.map((item) => (
                <div key={item.id} className="flex items-center justify-between gap-4 py-4 first:pt-1 last:pb-1">
                  <div className="flex items-center gap-4 min-w-0">
                    <img
                      src={item.thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800"}
                      alt={item.courseTitleSnapshot}
                      className="w-24 h-14 rounded-xl object-cover border border-slate-200 bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-bold text-slate-900 truncate">{item.courseTitleSnapshot}</p>
                        {item.categoryName && (
                          <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {item.categoryName}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 tabular-nums">
                        Giá gốc: {formatVND(item.originalPrice)} · Giảm: {formatVND(item.discountAmount)}
                      </p>
                      {item.courseSlug && (
                        <Link
                          href={`/courses/${item.courseSlug}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                        >
                          Xem khóa học <ExternalLink className="w-3 h-3" />
                        </Link>
                      )}
                    </div>
                  </div>
                  <p className="whitespace-nowrap text-base font-extrabold text-indigo-700 tabular-nums">
                    {formatVND(item.finalPrice)}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-base font-bold text-slate-900">Thông tin thanh toán &amp; đối soát</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <CreditCard className="w-4 h-4 text-indigo-600" />
                  <span>Cổng thanh toán</span>
                </div>
                <p className="font-bold text-slate-900">PayOS VietQR</p>
                <p className="text-xs text-slate-500">
                  {order.status === "PAID"
                    ? "Đã xác nhận thanh toán và kích hoạt khóa học cho học viên."
                    : order.status === "PENDING"
                      ? "Đang chờ học viên quét mã VietQR để hoàn tất."
                      : "Đơn hàng đã hết hạn hoặc bị hủy."}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-slate-100 p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <User className="w-4 h-4 text-indigo-600" />
                  <span>Tài khoản học viên</span>
                </div>
                <p className="font-bold text-slate-900">{order.userFullName || `User #${order.userId || "—"}`}</p>
                {order.userId && (
                  <Link
                    href={`/admin/users/${order.userId}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Xem hồ sơ học viên <ExternalLink className="w-3 h-3" />
                  </Link>
                )}
              </div>
            </div>
          </section>
        </div>
        <aside className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm"><h2 className="mb-4 text-base font-bold text-slate-900">Tóm tắt</h2><dl className="space-y-3 text-sm"><div><dt className="text-slate-600">Người mua</dt><dd className="font-semibold text-slate-700">{order.userFullName || `User #${order.userId || "—"}`}{order.userEmail ? (<><br /><span className="font-normal text-xs text-slate-500">{order.userEmail}</span></>) : null}</dd></div><div><dt className="text-slate-600">Trạng thái</dt><dd className={`mt-1 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold ${order.status === "PAID" ? "border-emerald-200 bg-emerald-50 text-emerald-700" : order.status === "PENDING" ? "border-amber-200 bg-amber-50 text-amber-700" : "border-rose-200 bg-rose-50 text-rose-700"}`}>{statusIcon}{formatStatusLabel(order.status)}</dd></div><div><dt className="text-slate-600">Tổng tiền</dt><dd className="font-semibold text-slate-700">{formatVND(order.totalAmount)}</dd></div><div><dt className="text-slate-600">Giảm giá</dt><dd className="font-semibold text-slate-700">{formatVND(order.discountAmount)}</dd></div><div className="border-t border-slate-100 pt-3"><dt className="text-slate-600">Thực thu</dt><dd className="text-lg font-black text-indigo-700">{formatVND(order.finalAmount)}</dd></div><div><dt className="text-slate-600">Tạo lúc</dt><dd className="text-slate-700 tabular-nums">{formatDate(order.createdAt)}</dd></div>{order.status === "PAID" ? (<div><dt className="text-slate-600">Thanh toán lúc</dt><dd className="font-semibold text-emerald-700 tabular-nums">{formatDate(order.paidAt || order.updatedAt)}</dd></div>) : (<div><dt className="text-slate-600">{order.status === "CANCELLED" ? "Hết hạn / Hủy lúc" : "Hạn thanh toán"}</dt><dd className="text-slate-700 tabular-nums">{formatDate(order.expiredAt)}</dd></div>)}</dl></aside>
      </div>
    </div>
  );
}
