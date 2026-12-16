"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Star, Clock, User, Users, ArrowRight } from "lucide-react";
import { formatVND, formatDuration } from "@/lib/utils";

export interface Course {
  id: number;
  title: string;
  slug: string;
  subtitle?: string;
  price: number;
  salePrice?: number | null;
  discountPercent?: number | null;
  promotionEndAt?: string | null;
  level: string;
  thumbnailUrl?: string;
  totalDurationSeconds?: number;
  averageRating?: number;
  totalReviews?: number;
  totalStudents?: number;
  studentCount?: number;
  instructorName?: string;
  categoryId?: number;
  categoryName?: string;
}

interface CourseCardProps {
  course: Course;
}

const LEVEL_MAP: Record<string, { label: string; badgeClass: string }> = {
  BEGINNER: {
    label: "Cơ bản",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200/80",
  },
  INTERMEDIATE: {
    label: "Trung cấp",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200/80",
  },
  ADVANCED: {
    label: "Nâng cao",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200/80",
  },
  ALL_LEVELS: {
    label: "Mọi cấp độ",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200/80",
  },
};

export function CourseCard({ course }: CourseCardProps) {
  const rating = Number(course.averageRating || 5.0).toFixed(1);
  const reviewsCount = course.totalReviews || 0;
  const levelInfo = LEVEL_MAP[course.level] || {
    label: course.level.replace("_", " "),
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  };

  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    setNowMs(Date.now());
  }, [course.promotionEndAt]);

  const isFree = course.price === 0;
  const isPromoExpired = Boolean(nowMs !== null && course.promotionEndAt && new Date(course.promotionEndAt).getTime() <= nowMs);
  const hasDiscount = Boolean(course.salePrice && course.salePrice < course.price && !isPromoExpired);
  const discountPercent = course.discountPercent || (hasDiscount && course.salePrice ? Math.round(((course.price - course.salePrice) / course.price) * 100) : 0);

  const getRemainingPromoText = (endAt?: string | null) => {
    if (!endAt || nowMs === null) return null;
    const diff = new Date(endAt).getTime() - nowMs;
    if (diff <= 0) return null;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    if (days >= 1) return `Ưu đãi còn ${days} ngày`;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `Ưu đãi còn ${hours}h ${mins}m`;
  };

  const promoRemaining = hasDiscount && course.promotionEndAt ? getRemainingPromoText(course.promotionEndAt) : null;

  return (
    <article className="group bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-sm hover:shadow-xl hover:shadow-slate-900/5 hover:border-blue-300/80 transition-all duration-300 flex flex-col h-full">
      {/* Thumbnail Aspect 16:9 */}
      <Link 
        href={`/courses/${course.slug}`} 
        className="relative aspect-video overflow-hidden bg-slate-100 block"
      >
        <img
          src={course.thumbnailUrl || "https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=800&auto=format&fit=crop&q=80"}
          alt={course.title}
          loading="lazy"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
        
        {/* Top Level Badge */}
        <div className="absolute top-3 left-3 pointer-events-none">
          <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full border shadow-xs backdrop-blur-md ${levelInfo.badgeClass}`}>
            {levelInfo.label}
          </span>
        </div>

        {/* Promo Countdown Badge on Thumbnail Bottom */}
        {promoRemaining && (
          <div className="absolute bottom-2.5 left-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-950/85 backdrop-blur-md text-amber-300 border border-amber-400/25 text-xs font-medium shadow-md pointer-events-none">
            <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>{promoRemaining}</span>
          </div>
        )}
      </Link>

      {/* Content Body */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div className="space-y-2.5">
          {/* Category Tag & Rating Row */}
          <div className="flex items-center justify-between gap-2 text-xs">
            {course.categoryName ? (
              <span className="font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-100">
                {course.categoryName}
              </span>
            ) : <span />}
            <div className="flex items-center text-amber-500">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              <span className="font-bold text-slate-800 ml-1 tabular-nums">{rating}</span>
              <span className="text-slate-400 text-xs ml-1">({reviewsCount})</span>
            </div>
          </div>

          {/* Title */}
          <Link href={`/courses/${course.slug}`} className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded">
            <h3 className="font-bold text-slate-900 text-base leading-snug line-clamp-2 group-hover:text-blue-600 transition-colors">
              {course.title}
            </h3>
          </Link>

          {/* Subtitle / Description snapshot */}
          {course.subtitle && (
            <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
              {course.subtitle}
            </p>
          )}
        </div>

        {/* Footer Meta */}
        <div className="pt-4 mt-4 border-t border-slate-100/80">
          <div className="flex items-center justify-between text-xs text-slate-500 mb-3.5">
            <div className="flex items-center gap-1.5 min-w-0 pr-2">
              <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="truncate text-slate-600">{course.instructorName || "Codemy Instructor"}</span>
            </div>
            {course.totalDurationSeconds ? (
              <div className="flex items-center gap-1 shrink-0 tabular-nums text-slate-500 font-medium">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>{formatDuration(course.totalDurationSeconds)}</span>
              </div>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mb-3.5">
            <Users className="w-3.5 h-3.5 text-slate-400" />
            <span>{(course.studentCount ?? course.totalStudents ?? 0).toLocaleString("vi-VN")} học viên</span>
          </div>

          {/* Pricing & CTA */}
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-xs uppercase tracking-wider text-slate-400 font-semibold">Học phí</span>
                {hasDiscount && discountPercent > 0 && (
                  <span className="text-xs font-bold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                    -{discountPercent}%
                  </span>
                )}
              </div>
              <div className="flex items-baseline gap-2">
                <span className={`text-lg font-black tracking-tight tabular-nums ${isFree ? "text-emerald-600" : "text-slate-950"}`}>
                  {isFree
                    ? "Miễn phí"
                    : hasDiscount
                    ? formatVND(course.salePrice!)
                    : formatVND(course.price)}
                </span>
                {hasDiscount && (
                  <span className="text-xs text-slate-400 line-through tabular-nums">
                    {formatVND(course.price)}
                  </span>
                )}
              </div>
            </div>

            <Link
              href={`/courses/${course.slug}`}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 bg-blue-50/80 hover:bg-blue-600 hover:text-white px-3.5 py-2 rounded-xl transition-all active:scale-[0.97] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 shrink-0"
            >
              <span>Chi tiết</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
