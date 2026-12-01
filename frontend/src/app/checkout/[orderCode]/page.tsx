"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { 
  CheckCircle2, 
  Copy, 
  ArrowRight, 
  ShieldCheck, 
  Clock, 
  RotateCcw,
  Sparkles,
  QrCode
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { formatVND } from "@/lib/utils";
import { toast } from "sonner";
import QRCode from "qrcode";

export default function CheckoutPage() {
  const params = useParams();
  const orderCode = params.orderCode as string;
  const router = useRouter();

  const [order, setOrder] = useState<any>(null);
  const [payOSData, setPayOSData] = useState<any>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [isPaid, setIsPaid] = useState(false);
  const [isCancelled, setIsCancelled] = useState(false);
  const [countdownSeconds, setCountdownSeconds] = useState<number | null>(null);

  // Đếm ngược phiên thanh toán VietQR (15 phút)
  useEffect(() => {
    if (!order?.expiredAt || isPaid || isCancelled) return;

    const tick = () => {
      const diff = Math.floor((new Date(order.expiredAt).getTime() - Date.now()) / 1000);
      if (diff <= 0) {
        setCountdownSeconds(0);
        setIsCancelled(true);
        return;
      }
      setCountdownSeconds(diff);
    };

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [order?.expiredAt, isPaid, isCancelled]);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  };

  // 1. Tạo liên kết thanh toán PayOS
  useEffect(() => {
    let cancelled = false;
    async function initPayment() {
      try {
        const orderRes = await api.get(`/services/course/api/orders/${orderCode}`);
        if (cancelled) return;
        setOrder(orderRes.data);

        if (orderRes.data?.status === "PAID") {
          setIsPaid(true);
          setLoading(false);
          return;
        }

        if (orderRes.data?.status === "CANCELLED") {
          setIsCancelled(true);
          setLoading(false);
          return;
        }

        // Gọi tạo link PayOS
        const payRes = await api.post("/services/course/api/payments/payos/create-url", {
          orderCode: orderCode
        });
        if (!cancelled) {
          setPayOSData(payRes.data);
        }
      } catch (err: any) {
        if (!cancelled) {
          console.error("Lỗi khởi tạo thanh toán PayOS:", err);
          toast.error(getErrorMessage(err, "Không thể tải thông tin thanh toán"));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    if (orderCode) {
      initPayment();
    }
    return () => {
      cancelled = true;
    };
  }, [orderCode]);

  // 2. Polling kiểm tra trạng thái đơn hàng mỗi 3 giây
  useEffect(() => {
    if (isPaid || isCancelled) return;

    let inFlight = false;
    let cancelled = false;

    const interval = setInterval(async () => {
      if (inFlight || cancelled) return;
      inFlight = true;
      try {
        const res = await api.get(`/services/course/api/orders/${orderCode}`);
        if (cancelled) return;
        if (res.data?.status === "PAID") {
          setIsPaid(true);
          toast.success("Thanh toán thành công! Khóa học đã được kích hoạt.");
          clearInterval(interval);
          return;
        }
        if (res.data?.status === "CANCELLED") {
          setIsCancelled(true);
          clearInterval(interval);
          return;
        }
        const reconcileRes = await api.post(`/services/course/api/payments/payos/reconcile/${orderCode}`);
        if (cancelled) return;
        if (reconcileRes.data?.status === "PAID") {
          setIsPaid(true);
          toast.success("Thanh toán thành công! Khóa học đã được kích hoạt.");
          clearInterval(interval);
        } else if (reconcileRes.data?.status === "CANCELLED") {
          setIsCancelled(true);
          clearInterval(interval);
        }
      } catch (_e) {
        // Bỏ qua lỗi polling mạng ngắt quãng
      } finally {
        inFlight = false;
      }
    }, 3000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [orderCode, isPaid, isCancelled]);

  useEffect(() => {
    let active = true;
    const rawQr = payOSData?.qrCode;
    if (!rawQr) {
      setQrDataUrl(null);
      return;
    }
    QRCode.toDataURL(rawQr, { width: 320, margin: 1 })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch((err) => {
        console.error("Không thể tạo ảnh QR:", err);
        if (active) setQrDataUrl(null);
      });
    return () => {
      active = false;
    };
  }, [payOSData?.qrCode]);

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`Đã sao chép ${label}!`);
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-semibold text-slate-500">Đang khởi tạo cổng thanh toán tự động VietQR qua PayOS...</p>
      </div>
    );
  }

  // Màn hình thành công
  if (isPaid) {
    return (
      <div className="max-w-lg mx-auto my-16 px-4">
        <div className="p-8 bg-white rounded-3xl border border-slate-200/80 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Thanh toán thành công!</h2>
            <p className="text-xs text-slate-500">
              Mã đơn hàng <span className="font-mono font-bold text-slate-900">{orderCode}</span> đã được ghi nhận tự động. Bạn có thể vào học ngay bây giờ.
            </p>
          </div>

          <div className="pt-2 flex flex-col gap-3">
            {order?.items?.[0]?.courseSlug && (
              <button
                onClick={() => router.push(`/learning/${order.items[0].courseSlug}`)}
                className="w-full py-3.5 px-4 bg-indigo-600 hover:bg-indigo-700 active:scale-[0.97] text-white font-bold rounded-xl shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-2 text-sm"
              >
                <span>Bắt đầu học ngay</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            <Link
              href="/orders"
              className="w-full py-3 px-4 bg-slate-50 hover:bg-slate-100 active:scale-[0.97] text-slate-700 font-semibold rounded-xl text-xs transition-colors"
            >
              Xem lịch sử đơn hàng
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Màn hình đơn đã hủy / hết hạn
  if (isCancelled) {
    return (
      <div className="max-w-lg mx-auto my-16 px-4">
        <div className="p-8 bg-white rounded-3xl border border-slate-200/80 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-full flex items-center justify-center mx-auto shadow-sm">
            <Clock className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-bold text-slate-900">Đơn hàng đã hết hạn hoặc bị hủy</h2>
            <p className="text-xs text-slate-500">
              Đơn hàng <span className="font-mono font-bold text-slate-900">{orderCode}</span> đã quá thời hạn thanh toán 15 phút và tự động bị hủy để bảo đảm an toàn.
            </p>
          </div>

          <div className="pt-2">
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-md transition-all active:scale-[0.97]"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Khám phá và đặt lại khóa học</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      
      {/* Header */}
      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-semibold">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Cổng thanh toán tự động VietQR chuẩn PayOS</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-950 tracking-tight">
          Xác nhận Đơn hàng & Quét mã thanh toán
        </h1>
        <p className="text-xs text-slate-500">
          Mở ứng dụng Ngân hàng bất kỳ trên điện thoại và quét mã QR bên dưới để kích hoạt khóa học tức thì.
        </p>
      </div>

      {/* Main Grid: QR Frame (Left) + Order Details (Right) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        
        {/* Left 6 cols: QR Code Frame */}
        <div className="md:col-span-6 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm text-center space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <span className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
              <QrCode className="w-4 h-4 text-indigo-600" /> Mã VietQR thanh toán
            </span>
            <div className="flex items-center gap-1.5 text-amber-700 text-[11px] font-bold bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200/80">
              <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>
                {countdownSeconds !== null && countdownSeconds > 0
                  ? `Hết hạn sau: ${formatCountdown(countdownSeconds)}`
                  : "Đang kiểm tra..."}
              </span>
            </div>
          </div>

          {/* QR Container */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 inline-block shadow-inner">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt="Mã QR thanh toán VietQR"
                className="w-56 h-56 sm:w-64 sm:h-64 object-contain mx-auto rounded-xl"
              />
            ) : (
              <div className="w-56 h-56 sm:w-64 sm:h-64 flex flex-col items-center justify-center text-center p-4 gap-3 text-slate-500 text-xs">
                <QrCode className="w-10 h-10 text-slate-300" />
                <span>Chưa lấy được mã VietQR từ cổng thanh toán.</span>
                {payOSData?.paymentUrl && (
                  <a
                    href={payOSData.paymentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs transition-colors"
                  >
                    Mở trang thanh toán PayOS
                  </a>
                )}
              </div>
            )}
          </div>

          <div className="text-xs text-slate-500 space-y-1">
            <p className="font-semibold text-slate-800">Số tiền cần thanh toán:</p>
            <p className="text-2xl font-black text-indigo-600 tabular-nums">
              {formatVND(order?.finalAmount || 2000)}
            </p>
          </div>

          <div className="pt-2 text-[11px] text-slate-400">
            Hệ thống sẽ tự động xác nhận trong vòng 3 - 5 giây sau khi ngân hàng báo trừ tiền thành công.
          </div>
        </div>

        {/* Right 6 cols: Manual Transfer Details & Order summary */}
        <div className="md:col-span-6 space-y-5">
          
          {false && <>
          {/* Transfer Info Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 pb-2 border-b border-slate-100">
              Thông tin chuyển khoản thủ công
            </h3>

            <div className="space-y-3 text-xs">
              
              {/* Ngân hàng */}
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                <div>
                  <span className="text-slate-400 text-[11px] block">Ngân hàng thụ hưởng</span>
                  <span className="font-bold text-slate-900">{payOSData?.accountName ? "MB Bank / Vietcombank" : "Ngân hàng TMCP Quân Đội (MB)"}</span>
                </div>
              </div>

              {/* Số tài khoản */}
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                <div>
                  <span className="text-slate-400 text-[11px] block">Số tài khoản</span>
                  <span className="font-bold font-mono text-slate-900 tabular-nums text-sm">
                    {payOSData?.accountNumber || "Theo thông tin hiển thị khi quét mã"}
                  </span>
                </div>
                <button
                  onClick={() => payOSData?.accountNumber && copyToClipboard(payOSData.accountNumber, "Số tài khoản")}
                  className="px-2.5 py-1 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 rounded-lg flex items-center gap-1 transition-colors"
                >
                  <Copy className="w-3.5 h-3.5" /> Sao chép
                </button>
              </div>

              {/* Tên chủ tài khoản */}
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-xl">
                <div>
                  <span className="text-slate-400 text-[11px] block">Chủ tài khoản</span>
                  <span className="font-bold text-slate-900 uppercase">
                    {payOSData?.accountName || "Theo thông tin hiển thị khi quét mã"}
                  </span>
                </div>
              </div>

              {/* Nội dung chuyển khoản */}
              <div className="flex items-center justify-between p-2.5 bg-indigo-50/60 border border-indigo-100 rounded-xl">
                <div>
                  <span className="text-indigo-600 text-[11px] font-semibold block">Nội dung chuyển khoản (Bắt buộc)</span>
                  <span className="font-black font-mono text-indigo-950 text-sm">{orderCode}</span>
                </div>
                <button
                  onClick={() => copyToClipboard(orderCode, "Nội dung chuyển khoản")}
                  className="px-2.5 py-1 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 active:scale-[0.97] rounded-lg flex items-center gap-1 transition-all"
                >
                  <Copy className="w-3.5 h-3.5" /> Sao chép
                </button>
              </div>
            </div>
          </div>

          </>}

          {/* Course Summary Card */}
          <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-sm space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 pb-2 border-b border-slate-100">
              Khóa học trong đơn hàng
            </h3>

            {order?.items?.map((item: any) => (
              <div key={item.id} className="flex items-center justify-between text-xs py-1">
                <span className="font-semibold text-slate-800 line-clamp-1 pr-2">{item.courseTitleSnapshot}</span>
                <span className="font-bold text-slate-950 tabular-nums shrink-0">{formatVND(item.finalPrice)}</span>
              </div>
            ))}

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
              <span className="text-slate-500">Tổng thanh toán:</span>
              <span className="text-base font-black text-indigo-600 tabular-nums">
                {formatVND(order?.finalAmount || 2000)}
              </span>
            </div>
          </div>

          {/* Security guarantee */}
          <div className="flex items-center gap-2 text-xs text-slate-500 px-2">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Giao dịch mã hóa an toàn qua cổng thanh toán PayOS hợp chuẩn Ngân hàng Nhà nước.</span>
          </div>

        </div>

      </div>
    </div>
  );
}
