"use client";

import { useEffect, useState } from "react";
import { Check, Loader2, MailOpen, ShieldCheck, X } from "lucide-react";
import { Empty, formatAuthorizationDate, Heading, Tags } from "@/components/dashboard/authorizationParts";
import { authorizationClient, permissionLabels, type AgronomistInvitation, type AuthorizedFarm } from "@/lib/authorization/client";

const load = () => Promise.all([authorizationClient.myInvitations(), authorizationClient.myFarms()]);

export function EngineerAuthorizationPanel() {
  const [invitations, setInvitations] = useState<AgronomistInvitation[]>([]);
  const [farms, setFarms] = useState<AuthorizedFarm[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let active = true;
    load()
      .then(([nextInvitations, nextFarms]) => {
        if (active) { setInvitations(nextInvitations); setFarms(nextFarms); }
      })
      .catch((caught: Error) => { if (active) setError(caught.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function answer(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
      const [nextInvitations, nextFarms] = await load();
      setInvitations(nextInvitations);
      setFarms(nextFarms);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Không kết nối được máy chủ. Vui lòng thử lại.");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return <p className="panel flex items-center gap-3 p-8 text-sm text-[#6d7a72]"><Loader2 className="animate-spin" size={18} /> Đang tải lời mời…</p>;
  }

  return (
    <section className="space-y-6">
      {error ? <p role="alert" className="rounded-xl bg-[#f8eae5] px-5 py-4 text-sm font-semibold text-[#98533d]">{error}</p> : null}
      {notice ? <p role="status" className="rounded-xl bg-[#e8f2ea] px-5 py-4 text-sm font-semibold text-[#38704f]">{notice}</p> : null}
      <div className="grid gap-6 xl:grid-cols-2">
        <article className="panel space-y-4 p-6">
          <Heading icon={<MailOpen size={20} />} title="Lời mời hợp tác" text="Chấp nhận để được truy cập vườn theo quyền chủ vườn cấp." />
          {invitations.map((item) => (
            <div key={item.id} className="rounded-2xl border border-[#e1e6df] p-5">
              <b className="block text-sm">{item.message || "Lời mời hỗ trợ vườn"}</b>
              <small className="mt-1 block text-[13px] text-[#7f8c84]">
                Gửi ngày {formatAuthorizationDate(item.createdAt)} • Thời hạn đến {formatAuthorizationDate(item.expiresAt)}
              </small>
              <Tags labels={permissionLabels(item.initialPermissions)} />
              <div className="mt-4 flex gap-3">
                <button type="button" disabled={busy} onClick={() => void answer(() => authorizationClient.accept(item.id), "Đã chấp nhận. Bạn có thể truy cập vườn này.")} className="inline-flex items-center gap-2 rounded-lg bg-[#2E5A44] px-4 py-2 text-sm font-bold text-white disabled:opacity-50"><Check size={15} /> Chấp nhận</button>
                <button type="button" disabled={busy} onClick={() => void answer(() => authorizationClient.reject(item.id), "Đã từ chối lời mời.")} className="inline-flex items-center gap-2 rounded-lg border border-[#ead9d2] px-4 py-2 text-sm font-bold text-[#96543e] disabled:opacity-50"><X size={15} /> Từ chối</button>
              </div>
            </div>
          ))}
          {!invitations.length ? <Empty text="Bạn chưa có lời mời nào." /> : null}
        </article>
        <article className="panel space-y-4 p-6">
          <Heading icon={<ShieldCheck size={20} />} title="Vườn được ủy quyền" text="Các vườn bạn đang được phép hỗ trợ." />
          {farms.map((item) => (
            <div key={item.authorizationId} className="rounded-2xl border border-[#e1e6df] p-5">
              <b className="block text-sm">{item.farmName || `Vườn ${item.farmId.slice(0, 8)}`}</b>
              <small className="mt-1 block text-[13px] text-[#7f8c84]">
                Từ {formatAuthorizationDate(item.grantedAt)} đến {formatAuthorizationDate(item.expiresAt)}
              </small>
              <Tags labels={permissionLabels(item.permissions)} />
            </div>
          ))}
          {!farms.length ? <Empty text="Bạn chưa được ủy quyền vườn nào." /> : null}
        </article>
      </div>
    </section>
  );
}
