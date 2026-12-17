"use client";

import { useEffect, useState } from "react";
import { Clock3, Loader2, Search, ShieldCheck, UserRoundPlus } from "lucide-react";
import { Checks, Empty, formatAuthorizationDate, Heading, Tags } from "@/components/dashboard/authorizationParts";
import {
  authorizationClient, DEFAULT_PERMISSIONS, mergePermissions, PERMISSION_OPTIONS, permissionLabels,
  type AgronomistInvitation, type AgronomistSummary, type FarmAuthorization, type FarmPermission,
} from "@/lib/authorization/client";
import { farmZoneClient } from "@/lib/cultivation/client";
import type { FarmCatalog } from "@/lib/cultivation/types";

const DURATIONS = [
  { days: 30, label: "1 tháng" }, { days: 90, label: "3 tháng" },
  { days: 180, label: "6 tháng" }, { days: 365, label: "1 năm" },
];
const buttonPrimary = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#2E5A44] px-4 py-2 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50";
const buttonDanger = "rounded-lg border border-[#e8d6cf] px-4 py-2 text-sm font-bold text-[#96523c] disabled:opacity-50";
const field = "w-full rounded-xl border border-[#dfe6df] bg-white px-4 py-3 text-sm";

const toggle = (values: string[], value: string) =>
  values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
const messageOf = (caught: unknown) =>
  caught instanceof Error && caught.message ? caught.message : "Không kết nối được máy chủ. Vui lòng thử lại.";
const loadFarm = (farmId: string) =>
  Promise.all([authorizationClient.farmInvitations(farmId), authorizationClient.farmAuthorizations(farmId)]);

export function AuthorizationManager() {
  const [farms, setFarms] = useState<FarmCatalog[]>([]);
  const [farmId, setFarmId] = useState("");
  const [engineers, setEngineers] = useState<AgronomistSummary[]>([]);
  const [invitations, setInvitations] = useState<AgronomistInvitation[]>([]);
  const [authorizations, setAuthorizations] = useState<FarmAuthorization[]>([]);
  const [query, setQuery] = useState("");
  const [engineerId, setEngineerId] = useState("");
  const [permissions, setPermissions] = useState<FarmPermission[]>(DEFAULT_PERMISSIONS);
  const [zoneIds, setZoneIds] = useState<string[]>([]);
  const [days, setDays] = useState(180);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const farm = farms.find((item) => item.id === farmId);
  const zones = (farm?.zones ?? []).filter((zone) => zone.status !== "ARCHIVED");

  useEffect(() => {
    let active = true;
    Promise.all([farmZoneClient.listFarms(), authorizationClient.searchAgronomists()])
      .then(([nextFarms, nextEngineers]) => {
        if (!active) return;
        setFarms(nextFarms);
        setEngineers(nextEngineers.filter((item) => item.eligible));
        setFarmId(nextFarms[0]?.id ?? "");
        if (!nextFarms.length) setLoading(false);
      })
      .catch((caught) => { if (active) { setError(messageOf(caught)); setLoading(false); } });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!farmId) return;
    let active = true;
    loadFarm(farmId)
      .then(([nextInvitations, nextAuthorizations]) => {
        if (active) { setInvitations(nextInvitations); setAuthorizations(nextAuthorizations); }
      })
      .catch((caught) => { if (active) setError(messageOf(caught)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [farmId]);

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await action();
      setNotice(success);
      const [nextInvitations, nextAuthorizations] = await loadFarm(farmId);
      setInvitations(nextInvitations);
      setAuthorizations(nextAuthorizations);
      return true;
    } catch (caught) {
      setError(messageOf(caught));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function invite() {
    const sent = await run(() => authorizationClient.invite(farmId, {
      agronomistId: engineerId,
      // The farm service reuses this date as the end of the granted access.
      expiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
      initialAllowedCultivationAreaIds: zoneIds,
      initialPermissions: mergePermissions([], permissions),
      message: message.trim() || `Mời bạn hỗ trợ kỹ thuật tại ${farm?.name ?? "vườn"}`,
    }), "Đã gửi lời mời. Quyền có hiệu lực khi kỹ sư chấp nhận.");
    if (sent) { setEngineerId(""); setMessage(""); }
  }

  function selectFarm(id: string) {
    setFarmId(id);
    setZoneIds([]);
    setInvitations([]);
    setAuthorizations([]);
    setNotice("");
    setError("");
  }

  const nameOf = (id: string) => engineers.find((item) => item.id === id)?.fullName ?? `Kỹ sư ${id.slice(0, 8)}`;
  const zoneText = (ids: string[]) => !ids.length || zones.every((zone) => ids.includes(zone.id))
    ? "Toàn bộ vườn"
    : zones.filter((zone) => ids.includes(zone.id)).map((zone) => zone.name).join(", ");

  const pending = invitations.filter((item) => item.status === "PENDING");
  const granted = authorizations.filter((item) => item.status === "ACTIVE");
  const stateOf = (id: string) => granted.some((item) => item.agronomistId === id) ? "Đã ủy quyền"
    : pending.some((item) => item.agronomistId === id) ? "Đang chờ" : "";
  const keyword = query.trim().toLocaleLowerCase("vi-VN");
  const matches = engineers.filter((item) => !keyword ||
    [item.fullName, item.email, item.specialization, item.provinceCity, item.workplace]
      .some((value) => value?.toLocaleLowerCase("vi-VN").includes(keyword)));

  if (loading) {
    return <p className="panel flex items-center gap-3 p-8 text-sm text-[#6d7a72]"><Loader2 className="animate-spin" size={18} /> Đang tải dữ liệu ủy quyền…</p>;
  }

  return (
    <section id="authorization" className="scroll-mt-24 space-y-6">
      {error ? <p role="alert" className="rounded-xl bg-[#f8eae5] px-5 py-4 text-sm font-semibold text-[#98533d]">{error}</p> : null}
      {notice ? <p role="status" className="rounded-xl bg-[#e8f2ea] px-5 py-4 text-sm font-semibold text-[#38704f]">{notice}</p> : null}

      <div className="grid gap-6 xl:grid-cols-[1.2fr_.8fr]">
        <article className="panel space-y-5 p-6 lg:p-8">
          <Heading icon={<UserRoundPlus size={20} />} title="Mời kỹ sư hợp tác" text="Kỹ sư phải chấp nhận lời mời thì quyền mới có hiệu lực." />
          {farms.length ? (
            <label className="block text-sm font-bold">Vườn
              <select className={`${field} mt-2 font-normal`} value={farmId} disabled={busy} onChange={(event) => selectFarm(event.target.value)}>
                {farms.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
              </select>
            </label>
          ) : <Empty text="Bạn chưa có vườn nào để ủy quyền." />}

          <div>
            <label className="relative block">
              <span className="sr-only">Tìm kỹ sư</span>
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#849087]" />
              <input className={`${field} pl-11`} placeholder="Tìm theo tên, chuyên môn, tỉnh…" value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <div className="mt-3 max-h-72 space-y-2 overflow-y-auto" role="radiogroup" aria-label="Kỹ sư">
              {matches.map((item) => {
                const state = stateOf(item.id);
                const details = [item.specialization, item.yearsExperience != null ? `${item.yearsExperience} năm kinh nghiệm` : null, item.provinceCity];
                return (
                  <label key={item.id} className={`flex items-center gap-4 rounded-xl border p-4 ${engineerId === item.id ? "border-[#2E5A44] bg-[#f1f6f2]" : "border-[#e1e6df]"} ${state ? "opacity-60" : "cursor-pointer"}`}>
                    <input type="radio" name="engineer" className="accent-[#2E5A44]" checked={engineerId === item.id} disabled={Boolean(state)} onChange={() => setEngineerId(item.id)} />
                    <span className="min-w-0 flex-1">
                      <b className="block text-sm">{item.fullName}</b>
                      <small className="block text-[13px] text-[#7f8c84]">{details.filter(Boolean).join(" • ") || "Chưa cập nhật hồ sơ"}</small>
                    </span>
                    {state ? <small className="text-[13px] font-bold text-[#7f8c84]">{state}</small> : null}
                  </label>
                );
              })}
              {!matches.length ? <Empty text={engineers.length ? "Không có kỹ sư phù hợp." : "Chưa có kỹ sư nào được duyệt trên hệ thống."} /> : null}
            </div>
          </div>

          <Checks legend="Quyền được cấp" options={PERMISSION_OPTIONS} selected={permissions} onToggle={(value) => setPermissions((current) => toggle(current, value))} />
          {zones.length ? (
            <Checks legend="Khu canh tác (không chọn = toàn bộ vườn)" options={zones.map((zone) => ({ label: zone.name, value: zone.id }))} selected={zoneIds} onToggle={(value) => setZoneIds((current) => toggle(current, value))} />
          ) : null}
          <div className="grid gap-4 sm:grid-cols-[180px_1fr]">
            <label className="text-sm font-bold">Thời hạn hợp tác
              <select className={`${field} mt-2 font-normal`} value={days} onChange={(event) => setDays(Number(event.target.value))}>
                {DURATIONS.map((item) => <option key={item.days} value={item.days}>{item.label}</option>)}
              </select>
            </label>
            <label className="text-sm font-bold">Lời nhắn
              <input className={`${field} mt-2 font-normal`} maxLength={1000} placeholder="Không bắt buộc" value={message} onChange={(event) => setMessage(event.target.value)} />
            </label>
          </div>
          <button type="button" className={buttonPrimary} disabled={busy || !farmId || !engineerId} onClick={() => void invite()}>
            {busy ? <Loader2 className="animate-spin" size={16} /> : <UserRoundPlus size={16} />} Gửi lời mời
          </button>
        </article>

        <div className="space-y-6">
          <article className="panel space-y-4 p-6">
            <Heading icon={<Clock3 size={20} />} title="Lời mời đang chờ" text="Chờ kỹ sư chấp nhận hoặc từ chối." />
            {pending.map((item) => (
              <div key={item.id} className="rounded-2xl border border-[#e1e6df] p-5">
                <b className="block text-sm">{nameOf(item.agronomistId)}</b>
                <small className="mt-1 block text-[13px] text-[#7f8c84]">{zoneText(item.initialAllowedCultivationAreaIds)} • Đến {formatAuthorizationDate(item.expiresAt)}</small>
                <Tags labels={permissionLabels(item.initialPermissions)} />
                <button type="button" className={`${buttonDanger} mt-4`} disabled={busy} onClick={() => void run(() => authorizationClient.cancelInvitation(item.id), "Đã hủy lời mời.")}>Hủy lời mời</button>
              </div>
            ))}
            {!pending.length ? <Empty text="Không có lời mời nào đang chờ." /> : null}
          </article>
          <article className="panel space-y-4 p-6">
            <Heading icon={<ShieldCheck size={20} />} title="Kỹ sư đang được ủy quyền" text="Đổi hoặc thu hồi quyền bất cứ lúc nào." />
            {granted.map((item) => (
              <AuthorizationCard
                key={`${item.id}-${item.permissions.join()}`}
                authorization={item}
                busy={busy}
                name={nameOf(item.agronomistId)}
                scope={zoneText(item.allowedCultivationAreaIds)}
                onRevoke={() => void run(() => authorizationClient.revoke(item.id), "Đã thu hồi quyền truy cập.")}
                onSave={(next) => void run(() => authorizationClient.updateAuthorization(item.id, {
                  allowedCultivationAreaIds: item.allowedCultivationAreaIds,
                  expiresAt: item.expiresAt ?? null,
                  permissions: next,
                }), "Đã cập nhật quyền.")}
              />
            ))}
            {!granted.length ? <Empty text="Chưa có kỹ sư nào được ủy quyền cho vườn này." /> : null}
          </article>
        </div>
      </div>
    </section>
  );
}

function AuthorizationCard({ authorization, busy, name, onRevoke, onSave, scope }: {
  authorization: FarmAuthorization;
  busy: boolean;
  name: string;
  onRevoke: () => void;
  onSave: (permissions: FarmPermission[]) => void;
  scope: string;
}) {
  const [selected, setSelected] = useState(authorization.permissions);
  const [confirming, setConfirming] = useState(false);
  const changed = PERMISSION_OPTIONS.some(({ value }) => selected.includes(value) !== authorization.permissions.includes(value));
  return (
    <div className="rounded-2xl border border-[#e1e6df] p-5">
      <b className="block text-sm">{name}</b>
      <small className="mb-4 mt-1 block text-[13px] text-[#7f8c84]">
        {scope} • Từ {formatAuthorizationDate(authorization.grantedAt)} đến {formatAuthorizationDate(authorization.expiresAt)}
      </small>
      <Checks legend="Quyền" options={PERMISSION_OPTIONS} selected={selected} onToggle={(value) => setSelected((current) => toggle(current, value))} />
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className={buttonPrimary} disabled={busy || !changed} onClick={() => onSave(mergePermissions(authorization.permissions, selected))}>Lưu quyền</button>
        {confirming ? (
          <>
            <button type="button" className={buttonDanger} disabled={busy} onClick={onRevoke}>Xác nhận thu hồi</button>
            <button type="button" className="px-3 py-2 text-sm font-bold text-[#6d7a72]" onClick={() => setConfirming(false)}>Giữ lại</button>
          </>
        ) : <button type="button" className={buttonDanger} disabled={busy} onClick={() => setConfirming(true)}>Thu hồi quyền</button>}
      </div>
    </div>
  );
}
