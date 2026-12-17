"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BadgeCheck, LoaderCircle, Search, ShieldCheck } from "lucide-react";
import { authClient, ClientAuthError } from "@/lib/auth/client";
import type { EngineerApplicationSummary } from "@/lib/auth/types";
import { friendlyApiMessage } from "@/lib/feedback";

/** Conversations are private to the farmer and the engineer; the chat service has no ADMIN access. */
export function AdminEngineerDirectory() {
  const [engineers, setEngineers] = useState<EngineerApplicationSummary[] | null>(null);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");

  useEffect(() => {
    let active = true;
    authClient.listEngineerApplications("APPROVED")
      .then((items) => { if (active) setEngineers(items); })
      .catch((cause) => {
        if (active) setError(friendlyApiMessage(
          cause instanceof ClientAuthError ? { status: cause.status, message: cause.message } : null,
          "auth", "Không thể tải danh sách kỹ sư."));
      });
    return () => { active = false; };
  }, []);

  const keyword = query.trim().toLocaleLowerCase("vi");
  const visible = (engineers ?? []).filter((item) =>
    [item.fullName, item.specialization, item.workplace].some((text) => text?.toLocaleLowerCase("vi").includes(keyword)));

  return (
    <div className="space-y-6">
      <section className="grid-pattern overflow-hidden rounded-[24px] bg-[#294f3b] p-7 text-white">
        <h1 className="text-2xl font-bold tracking-tight !text-white sm:text-3xl">Kỹ sư tư vấn</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#d0ddd4]">
          Danh sách kỹ sư có hồ sơ đã được duyệt để tư vấn cho nhà vườn.
        </p>
      </section>

      <section className="flex items-start gap-3 rounded-[20px] border border-[#dce5dc] bg-[#f8faf7] p-5">
        <ShieldCheck size={18} className="mt-0.5 shrink-0 text-[#2E5A44]" />
        <p className="text-sm leading-6 text-neutral-600">
          Chủ vườn và kỹ sư kết nối trực tiếp với nhau. Nội dung trò chuyện chỉ hai bên xem được, quản trị viên không đọc và không phân công hội thoại.
        </p>
      </section>

      <section className="panel p-5 sm:p-7">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-extrabold text-neutral-900">
            Kỹ sư đã duyệt{engineers ? ` (${engineers.length})` : ""}
          </h2>
          <label className="relative block sm:w-72">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input value={query} onChange={(event) => setQuery(event.target.value)} aria-label="Tìm kỹ sư" placeholder="Tìm tên, chuyên môn, nơi công tác"
              className="h-10 w-full rounded-xl border border-neutral-200 bg-neutral-50 pl-9 pr-3 text-sm outline-none focus-visible:border-[#5d806b] focus-visible:ring-4 focus-visible:ring-[#2E5A4414]" />
          </label>
        </header>
        <div className="mt-5">
          {error ? <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>
            : !engineers ? <p role="status" className="flex items-center gap-2 text-sm text-neutral-500"><LoaderCircle size={16} className="animate-spin" />Đang tải…</p>
            : engineers.length === 0 ? <p className="text-sm text-neutral-500">Chưa có kỹ sư nào được duyệt. Xem <Link href="/dashboard/admin#engineer-approvals" className="font-bold text-[#2E5A44] underline">hồ sơ chờ duyệt</Link>.</p>
            : visible.length === 0 ? <p className="text-sm text-neutral-500">Không có kỹ sư phù hợp với từ khóa.</p>
            : <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {visible.map((item) => (
                <article key={item.applicationId} className="rounded-2xl border border-[#e2e7e0] p-5">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-neutral-900">
                    <BadgeCheck size={16} className="shrink-0 text-[#39704f]" />{item.fullName}
                  </h3>
                  <p className="mt-2 text-sm font-semibold text-[#2E5A44]">{item.specialization}</p>
                  <p className="mt-1 text-sm text-neutral-500">{item.workplace}</p>
                  <p className="mt-1 text-sm text-neutral-500">{item.yearsExperience} năm kinh nghiệm</p>
                </article>
              ))}
            </div>}
        </div>
      </section>
    </div>
  );
}
