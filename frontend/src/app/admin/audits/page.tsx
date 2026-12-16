"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import { api, getErrorMessage } from "@/lib/api";
import { toast } from "sonner";

interface AuditEventItem {
  timestamp: string;
  principal: string;
  type: string;
  data?: {
    remoteAddress?: string;
    sessionId?: string;
    message?: string;
    type?: string;
    [key: string]: unknown;
  };
}

type EventTypeFilter = "ALL" | "AUTHENTICATION_SUCCESS" | "AUTHENTICATION_FAILURE";

const PAGE_SIZE = 10;

function formatDateInput(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDefaultDateRange(): { from: string; to: string } {
  const now = new Date();
  const weekAgo = new Date(now);
  weekAgo.setDate(now.getDate() - 7);
  return {
    from: formatDateInput(weekAgo),
    to: formatDateInput(now),
  };
}

function formatDateTime(ts: string): string {
  if (!ts) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} ${pad(d.getDate())}/${pad(
    d.getMonth() + 1
  )}/${d.getFullYear()}`;
}

function getEventBadgeMeta(type: string) {
  if (type === "AUTHENTICATION_SUCCESS") {
    return {
      label: "Đăng nhập thành công",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (type === "AUTHENTICATION_FAILURE") {
    return {
      label: "Đăng nhập thất bại",
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    };
  }
  if (type === "USER_REGISTERED" || type === "USER_CREATED") {
    return {
      label: type === "USER_REGISTERED" ? "Đăng ký tài khoản" : "Tạo tài khoản",
      cls: "bg-indigo-50 text-indigo-700 border-indigo-200",
    };
  }
  if (type === "USER_STATUS_CHANGED") {
    return {
      label: "Đổi trạng thái tài khoản",
      cls: "bg-amber-50 text-amber-700 border-amber-200",
    };
  }
  if (type === "USER_DELETED") {
    return {
      label: "Xóa tài khoản",
      cls: "bg-rose-50 text-rose-700 border-rose-200",
    };
  }
  if (type === "PASSWORD_CHANGED" || type === "PASSWORD_RESET") {
    return {
      label: type === "PASSWORD_CHANGED" ? "Đổi mật khẩu" : "Đặt lại mật khẩu",
      cls: "bg-sky-50 text-sky-700 border-sky-200",
    };
  }
  return {
    label: type || "Sự kiện hệ thống",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  };
}

export default function AdminAuditsPage() {
  const defaultRange = useMemo(() => getDefaultDateRange(), []);

  const [events, setEvents] = useState<AuditEventItem[]>([]);
  const [totalServerCount, setTotalServerCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [keyword, setKeyword] = useState("");
  const [typeFilter, setTypeFilter] = useState<EventTypeFilter>("ALL");
  const [fromDate, setFromDate] = useState(defaultRange.from);
  const [toDate, setToDate] = useState(defaultRange.to);
  const [page, setPage] = useState(1);

  const [selectedEvent, setSelectedEvent] = useState<AuditEventItem | null>(null);

  const fetchAudits = useCallback(
    async (showToast = false) => {
      if (showToast) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      try {
        const nextDay = new Date(`${toDate}T00:00:00`);
        nextDay.setDate(nextDay.getDate() + 1);
        const pad = (n: number) => String(n).padStart(2, "0");
        const toDateParam = Number.isNaN(nextDay.getTime())
          ? toDate
          : `${nextDay.getFullYear()}-${pad(nextDay.getMonth() + 1)}-${pad(nextDay.getDate())}`;
        const res = await api.get(
          `/services/uaa/management/audits?fromDate=${encodeURIComponent(fromDate)}&toDate=${encodeURIComponent(
            toDateParam
          )}&page=${Math.max(0, page - 1)}&size=${PAGE_SIZE}&sort=id,desc`
        );
        const list: AuditEventItem[] = Array.isArray(res.data) ? res.data : res.data?.content || [];
        list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        const rawHeader = res.headers?.["x-total-count"];
        const headerTotal = rawHeader != null && rawHeader !== "" ? Number(rawHeader) : NaN;
        setTotalServerCount(Number.isFinite(headerTotal) && headerTotal >= list.length ? headerTotal : list.length);
        setEvents(list);
        if (showToast) {
          toast.success("Đã cập nhật dữ liệu mới nhất.");
        }
      } catch (err) {
        toast.error(getErrorMessage(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fromDate, toDate, page]
  );

  useEffect(() => {
    if (fromDate && toDate) {
      fetchAudits(false);
    }
  }, [fetchAudits, fromDate, toDate]);

  useEffect(() => {
    setPage(1);
  }, [fromDate, toDate]);

  const filteredEvents = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return events.filter((ev) => {
      const matchType = typeFilter === "ALL" || ev.type === typeFilter;
      if (!matchType) return false;
      if (!q) return true;
      const principal = (ev.principal || "").toLowerCase();
      const ip = String(ev.data?.remoteAddress || "").toLowerCase();
      return principal.includes(q) || ip.includes(q);
    });
  }, [events, keyword, typeFilter]);

  const stats = useMemo(() => {
    const total = totalServerCount ?? events.length;
    const success = events.filter((e) => e.type === "AUTHENTICATION_SUCCESS").length;
    const failure = events.filter((e) => e.type === "AUTHENTICATION_FAILURE").length;
    const uniquePrincipals = new Set(events.map((e) => e.principal).filter(Boolean)).size;
    return { total, success, failure, uniquePrincipals };
  }, [events, totalServerCount]);

  const totalPages = Math.max(1, Math.ceil((totalServerCount ?? filteredEvents.length) / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = filteredEvents;

  const resetFilters = () => {
    const range = getDefaultDateRange();
    setKeyword("");
    setTypeFilter("ALL");
    setFromDate(range.from);
    setToDate(range.to);
    setPage(1);
  };

  const kpiCards = [
    {
      label: "Tổng sự kiện",
      value: stats.total,
      icon: Activity,
      bg: "bg-indigo-50",
      fg: "text-indigo-600",
    },
    {
      label: "Đăng nhập thành công",
      value: stats.success,
      icon: CheckCircle2,
      bg: "bg-emerald-50",
      fg: "text-emerald-600",
    },
    {
      label: "Đăng nhập thất bại",
      value: stats.failure,
      icon: AlertTriangle,
      bg: "bg-rose-50",
      fg: "text-rose-600",
    },
    {
      label: "Tài khoản hoạt động",
      value: stats.uniquePrincipals,
      icon: Users,
      bg: "bg-amber-50",
      fg: "text-amber-600",
    },
  ];

  const totalForPaging = totalServerCount ?? filteredEvents.length;
  const startIdx = filteredEvents.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = filteredEvents.length === 0 ? 0 : Math.min((safePage - 1) * PAGE_SIZE + filteredEvents.length, totalForPaging);

  return (
    <div className="space-y-4">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black text-slate-900 tracking-tight">
            Nhật ký Bảo mật &amp; Xác thực
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Theo dõi lịch sử đăng nhập, cảnh báo sai mật khẩu và truy vết IP từ dịch vụ UAA.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchAudits(true)}
          disabled={refreshing}
          className="inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-sm transition-colors disabled:opacity-60 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          <span>Làm mới dữ liệu</span>
        </button>
      </header>

      {/* KPI Cards */}
      <section aria-label="Chỉ số tổng quan" className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {kpiCards.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className="bg-white rounded-xl border border-slate-200/80 shadow-sm px-4 py-3 flex items-center gap-3"
            >
              <span
                aria-hidden="true"
                className={`w-9 h-9 rounded-lg ${k.bg} ${k.fg} flex items-center justify-center shrink-0`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <span className="block text-[11px] font-semibold text-slate-500 truncate">{k.label}</span>
                <span className="block text-xl font-extrabold text-slate-900 tabular-nums leading-tight">
                  {k.value}
                </span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Filters */}
      <section
        aria-label="Bộ lọc"
        className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-3 flex flex-col lg:flex-row lg:items-center gap-2.5"
      >
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            id="audit-search"
            type="search"
            aria-label="Tìm theo tài khoản hoặc địa chỉ IP"
            placeholder="Tìm theo tài khoản hoặc địa chỉ IP..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            id="audit-from"
            type="date"
            aria-label="Từ ngày"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="h-9 px-2.5 text-xs tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
          <span className="text-xs text-slate-400">–</span>
          <input
            id="audit-to"
            type="date"
            aria-label="Đến ngày"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="h-9 px-2.5 text-xs tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { key: "ALL", label: "Tất cả" },
              { key: "AUTHENTICATION_SUCCESS", label: "Thành công" },
              { key: "AUTHENTICATION_FAILURE", label: "Thất bại" },
            ] as const
          ).map((chip) => {
            const active = typeFilter === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                aria-pressed={active}
                onClick={() => setTypeFilter(chip.key)}
                className={`h-9 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                  active
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Table / Cards */}
      <section
        aria-label="Danh sách sự kiện"
        className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden"
      >
        {loading ? (
          <div className="p-6 space-y-4">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4 animate-pulse">
                <div className="w-36 h-4 bg-slate-200 rounded" />
                <div className="w-28 h-4 bg-slate-200 rounded" />
                <div className="flex-1 h-4 bg-slate-200 rounded" />
              </div>
            ))}
          </div>
        ) : pageRows.length === 0 ? (
          <div className="py-14 px-6 flex flex-col items-center text-center gap-2.5">
            <span
              aria-hidden="true"
              className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center"
            >
              <ShieldCheck className="w-7 h-7" />
            </span>
            <h2 className="text-base font-extrabold text-slate-900">Không có sự kiện nào</h2>
            <p className="text-sm text-slate-600 max-w-sm">
              Không tìm thấy nhật ký trong khoảng ngày đã chọn. Hãy mở rộng khoảng thời gian hoặc bỏ bớt bộ lọc.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-2 h-10 px-4 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors"
            >
              Đặt lại bộ lọc
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4">Thời gian</th>
                    <th className="py-2.5 px-4">Tài khoản</th>
                    <th className="py-2.5 px-4">Loại sự kiện</th>
                    <th className="py-2.5 px-4">Địa chỉ IP</th>
                    <th className="py-2.5 px-4">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {pageRows.map((ev, idx) => {
                    const meta = getEventBadgeMeta(ev.type);
                    const ip = ev.data?.remoteAddress || "—";
                    const detailMsg =
                      ev.data?.message ||
                      ev.data?.type ||
                      (ev.type === "AUTHENTICATION_SUCCESS"
                        ? "Xác thực tài khoản thành công"
                        : ev.type === "AUTHENTICATION_FAILURE"
                          ? "Sai thông tin đăng nhập"
                          : "—");
                    return (
                      <tr key={`${ev.timestamp}-${ev.principal}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                          {formatDateTime(ev.timestamp)}
                        </td>
                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                          {ev.principal || "—"}
                        </td>
                        <td className="py-2.5 px-4">
                          <span
                            title={ev.type}
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${meta.cls}`}
                          >
                            {meta.label}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {ip}
                        </td>
                        <td className="py-2.5 px-4">
                          <div className="flex items-center justify-between gap-3">
                            <span className="text-xs text-slate-600 truncate max-w-[240px]">
                              {detailMsg}
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedEvent(ev)}
                              className="text-xs font-bold text-indigo-700 hover:underline whitespace-nowrap"
                            >
                              Xem JSON
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {pageRows.map((ev, idx) => {
                const meta = getEventBadgeMeta(ev.type);
                const ip = ev.data?.remoteAddress || "—";
                const detailMsg =
                  ev.data?.message ||
                  ev.data?.type ||
                  (ev.type === "AUTHENTICATION_SUCCESS"
                    ? "Xác thực tài khoản thành công"
                    : ev.type === "AUTHENTICATION_FAILURE"
                      ? "Sai thông tin đăng nhập"
                      : "—");
                return (
                  <div key={`${ev.timestamp}-${ev.principal}-${idx}`} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-slate-900 truncate">{ev.principal || "—"}</span>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full border text-xs font-bold ${meta.cls}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-slate-500">{ev.type}</div>
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="tabular-nums">{formatDateTime(ev.timestamp)}</span>
                      <span className="font-mono">{ip}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <span className="text-xs text-slate-600 truncate">{detailMsg}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className="text-xs font-bold text-indigo-700 hover:underline shrink-0"
                      >
                        Xem JSON
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-t border-slate-200 bg-white">
          <span className="text-xs text-slate-600 tabular-nums">
            Hiển thị {startIdx}–{endIdx} / {filteredEvents.length} sự kiện gần nhất
            {totalServerCount !== null && totalServerCount > events.length ? ` (trong tổng ${totalServerCount})` : ""}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-9 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Trước
            </button>
            <span className="text-xs text-slate-600 tabular-nums min-w-[52px] text-center">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="h-9 px-3.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Sau
            </button>
          </div>
        </div>
      </section>

      {/* Detail Modal */}
      {selectedEvent && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4"
          onClick={() => setSelectedEvent(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Chi tiết sự kiện"
            className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-extrabold text-slate-900">Chi tiết sự kiện</h2>
              <button
                type="button"
                aria-label="Đóng"
                onClick={() => setSelectedEvent(null)}
                className="w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <dl className="grid grid-cols-[120px_1fr] gap-y-3 gap-x-4 text-sm">
              <dt className="text-slate-500">Thời gian</dt>
              <dd className="font-semibold text-slate-900 tabular-nums">
                {formatDateTime(selectedEvent.timestamp)}
              </dd>

              <dt className="text-slate-500">Tài khoản</dt>
              <dd className="font-semibold text-slate-900">{selectedEvent.principal || "—"}</dd>

              <dt className="text-slate-500">Loại sự kiện</dt>
              <dd className="space-y-1">
                <span
                  className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-bold ${
                    getEventBadgeMeta(selectedEvent.type).cls
                  }`}
                >
                  {getEventBadgeMeta(selectedEvent.type).label}
                </span>
                <div className="font-mono text-[11px] text-slate-500">{selectedEvent.type}</div>
              </dd>

              <dt className="text-slate-500">Địa chỉ IP</dt>
              <dd className="font-mono text-xs text-slate-800">
                {selectedEvent.data?.remoteAddress || "—"}
              </dd>

              <dt className="text-slate-500">Chế độ phiên</dt>
              <dd className="font-mono text-xs text-slate-800 break-all">
                {selectedEvent.data?.sessionId || "Stateless (OAuth2 JWT)"}
              </dd>
            </dl>

            <div className="space-y-2">
              <span className="block text-xs font-bold text-slate-700">Dữ liệu gốc (data)</span>
              <pre className="font-mono text-xs bg-slate-900 text-slate-100 rounded-xl p-4 overflow-x-auto whitespace-pre-wrap break-all">
                {JSON.stringify(selectedEvent.data || {}, null, 2)}
              </pre>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedEvent(null)}
                className="h-10 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition-colors"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
