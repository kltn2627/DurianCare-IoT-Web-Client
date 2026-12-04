"use client";

import { useEffect, useState } from "react";
import { BellOff, BellRing, LoaderCircle } from "lucide-react";
import { currentWebPushState, disableWebPush, enableWebPush, type WebPushState } from "@/lib/push/webPush";

const HINTS: Record<WebPushState, string> = {
  unconfigured: "Thông báo đẩy chưa được cấu hình trên máy chủ.",
  unsupported: "Trình duyệt này không hỗ trợ thông báo đẩy.",
  denied: "Bạn đã chặn thông báo. Mở cài đặt trang (biểu tượng ổ khóa) để cho phép lại.",
  off: "Nhận cảnh báo IoT và tin mới ngay cả khi đã đóng tab.",
  on: "Đang bật thông báo đẩy trên trình duyệt này.",
};

/** Row in the notification panel that turns browser push on or off for this browser. */
export function WebPushToggle() {
  const [state, setState] = useState<WebPushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => { void currentWebPushState().then(setState).catch(() => setState("unsupported")); }, []);

  if (state === null || state === "unconfigured") return null;

  const toggle = async () => {
    setBusy(true);
    setError(null);
    try {
      setState(state === "on" ? await disableWebPush() : await enableWebPush());
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Chưa bật được thông báo đẩy.");
    } finally {
      setBusy(false);
    }
  };

  const canToggle = state === "on" || state === "off";
  return (
    <div className="flex items-start justify-between gap-3 border-b border-neutral-100 px-4 py-3">
      <div className="min-w-0">
        <p className="flex items-center gap-2 text-sm font-semibold text-neutral-800">
          {state === "on" ? <BellRing size={15} className="text-emerald-700" /> : <BellOff size={15} className="text-neutral-500" />}
          Thông báo đẩy
        </p>
        <p className="mt-0.5 text-xs text-neutral-500">{error ?? HINTS[state]}</p>
      </div>
      {canToggle ? (
        <button type="button" onClick={() => void toggle()} disabled={busy} aria-pressed={state === "on"}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-60 ${
            state === "on" ? "border border-neutral-200 text-neutral-700" : "bg-[#2E5A44] text-white"}`}>
          {busy ? <LoaderCircle size={13} className="animate-spin" /> : null}
          {state === "on" ? "Tắt" : "Bật"}
        </button>
      ) : null}
    </div>
  );
}
