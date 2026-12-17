"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUpRight, ClipboardCheck, LoaderCircle, MapPinned, RefreshCcw } from "lucide-react";
import { AdminManagement } from "@/components/dashboard/AdminManagement";
import { StatCards } from "@/components/dashboard/StatCards";
import { apiFetch } from "@/lib/auth/client";
import { adminStatCards, loadAdminOverview, type AdminOverview } from "@/lib/dashboard/adminOverview";
import { formatVietnamDate } from "@/lib/time/vietnamClock";

async function browserGet(path: string) {
  const response = await apiFetch(path, { cache: "no-store" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json();
}

export function AdminDashboardLive({ nowIso }: { nowIso: string }) {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const requestSeq = useRef(0);

  const refresh = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    const next = await loadAdminOverview(browserGet); // sections fail independently
    if (seq !== requestSeq.current) return;
    setOverview(next);
    setLoading(false);
  }, []);

  useEffect(() => {
    queueMicrotask(() => void refresh());
    const onVisible = () => { if (document.visibilityState === "visible") void refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  const queue = [
    { label: "Hồ sơ kỹ sư chờ duyệt", href: "/dashboard/admin#engineer-approvals", count: overview?.engineers?.pending },
    { label: "Bài kiến thức chờ duyệt", href: "/dashboard/admin/knowledge", count: overview?.articlesInReview },
    { label: "Bài cộng đồng bị báo cáo", href: "/dashboard/community", count: overview?.reportedPosts },
    { label: "Thiết bị chờ kích hoạt", href: "/dashboard/admin/devices",
      count: overview?.devices ? overview.devices.total - overview.devices.claimed : null },
  ];

  return (
    <>
      <section id="overview" className="grid-pattern scroll-mt-24 overflow-hidden rounded-[24px] bg-[#213f30] p-8 text-white lg:flex lg:items-center lg:justify-between lg:p-10">
        <div>
          <p className="text-sm font-extrabold tracking-[1.5px] text-[#EED56D]">DURIANCARE • {formatVietnamDate(new Date(nowIso))}</p>
          <h1 className="mt-4 text-2xl font-extrabold tracking-[-1px] !text-white sm:text-3xl">Trung tâm quản trị</h1>
          <p className="mt-2 max-w-2xl text-sm leading-5 text-[#cbd9cf]">Theo dõi trang trại, thiết bị, đội ngũ kỹ sư và nội dung cần kiểm duyệt.</p>
        </div>
        <button type="button" onClick={() => void refresh()} disabled={loading}
          className="mt-7 inline-flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.08] px-5 py-3 text-sm font-bold transition hover:bg-white/[.14] disabled:opacity-60 lg:mt-0">
          {loading ? <LoaderCircle size={16} className="animate-spin text-[#EED56D]" /> : <RefreshCcw size={16} className="text-[#EED56D]" />}
          {loading ? "Đang tải" : "Làm mới"}
        </button>
      </section>

      {overview ? <StatCards items={adminStatCards(overview)} /> : <Loading />}

      <section className="grid gap-7 xl:grid-cols-[1fr_.85fr]">
        <article className="panel p-7 lg:p-8">
          <h2 className="flex items-center gap-4 text-[15px] font-bold">
            <span className="grid size-10 place-items-center rounded-xl bg-[#e9f0ea] text-[#2E5A44]"><MapPinned size={20} /></span>
            Trang trại trong hệ thống
          </h2>
          <div className="mt-6 max-h-[420px] space-y-3 overflow-y-auto">
            {!overview ? <Loading />
              : !overview.farms ? <p role="alert" className="text-sm font-semibold text-red-700">Không tải được danh sách trang trại. Hãy bấm Làm mới.</p>
              : overview.farms.length === 0 ? <p className="text-sm text-neutral-500">Chưa có trang trại nào.</p>
              : overview.farms.map((farm) => (
                <div key={farm.id} className="flex items-start justify-between gap-5 rounded-2xl border border-[#e2e7e0] p-4">
                  <span className="min-w-0">
                    <b className="block text-sm">{farm.name}</b>
                    <small className="mt-1 block text-sm text-[#6f7c74]">{farm.location || "Chưa có địa chỉ"}</small>
                    <small className="mt-1 block text-sm text-[#6f7c74]">
                      {farm.zoneCount} phân khu{farm.areaHectares === null ? "" : ` • ${farm.areaHectares.toLocaleString("vi-VN")} ha`}
                    </small>
                  </span>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-[13px] font-bold ${farm.active ? "bg-[#e9f2ea] text-[#39704f]" : "bg-neutral-100 text-neutral-600"}`}>
                    {farm.active ? "Đang hoạt động" : "Tạm ngưng"}
                  </span>
                </div>
              ))}
          </div>
        </article>

        <article className="panel p-7 lg:p-8">
          <h2 className="flex items-center gap-4 text-[15px] font-bold">
            <span className="grid size-10 place-items-center rounded-xl bg-[#fbf2cb] text-[#795e11]"><ClipboardCheck size={20} /></span>
            Việc cần xử lý
          </h2>
          <div className="mt-6 space-y-3">
            {queue.map((item) => (
              <Link key={item.label} href={item.href}
                className="group flex items-center gap-4 rounded-2xl border border-[#e2e7e0] p-4 transition hover:border-[#b7c8ba] hover:bg-[#f8faf7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2E5A44]/40">
                <span className="flex-1 text-sm font-semibold">{item.label}</span>
                <b className="text-sm">{!overview ? "…" : item.count ?? "Không tải được"}</b>
                <ArrowUpRight size={16} className="text-[#829087] group-hover:text-[#2E5A44]" />
              </Link>
            ))}
          </div>
        </article>
      </section>

      <AdminManagement onReviewed={refresh} />
    </>
  );
}

function Loading() {
  return <p role="status" className="flex items-center gap-2 text-sm text-neutral-500"><LoaderCircle size={16} className="animate-spin" />Đang tải dữ liệu…</p>;
}
