"use client";

import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Eye, Loader2, Sparkles } from "lucide-react";
import { buildAnalysisRequest, requestSensorAnalysis, type SensorAnalysis } from "@/lib/iot/analysis";
import type { SensorSeries } from "@/lib/iot/series";

const LEVELS = {
  good: { icon: CheckCircle2, label: "Ổn định", tone: "bg-[#e9f3ec] text-[#2E5A44]" },
  watch: { icon: Eye, label: "Cần theo dõi", tone: "bg-[#fff6db] text-[#8a6810]" },
  warn: { icon: AlertTriangle, label: "Cần xử lý", tone: "bg-red-50 text-red-700" },
} as const;

/** "Phân tích dữ liệu AI": the AI reads the chart currently on screen (selected range and device). */
export function SensorAiAnalysis({ series, rangeLabel, deviceName }: {
  series: SensorSeries;
  rangeLabel: string;
  deviceName: string | null;
}) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<SensorAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analyzedRange, setAnalyzedRange] = useState<string | null>(null);

  // A new range or device means the old reading no longer describes the chart.
  useEffect(() => { setResult(null); setError(null); }, [rangeLabel, deviceName]);

  const analyze = async () => {
    const body = buildAnalysisRequest(series, rangeLabel, deviceName);
    if (!body) { setError("Chưa có dữ liệu trong khoảng thời gian này để phân tích."); return; }
    setBusy(true);
    setError(null);
    try {
      setResult(await requestSensorAnalysis(body));
      setAnalyzedRange(rangeLabel);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Chưa phân tích được dữ liệu.");
    } finally {
      setBusy(false);
    }
  };

  const level = result ? LEVELS[result.level] : null;
  return (
    <div className="mt-8 rounded-2xl border border-[#dfe8e0] bg-gradient-to-br from-[#f4f9f5] to-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-xl bg-[#2E5A44] text-white"><Sparkles size={18} /></span>
          <div>
            <h3 className="text-[14px] font-extrabold text-[#263a2f]">Phân tích dữ liệu bằng AI</h3>
            <p className="text-[12px] text-[#66756c]">AI đọc biểu đồ đang xem ({rangeLabel}) và đưa ra nhận xét, khuyến nghị.</p>
          </div>
        </div>
        <button type="button" onClick={analyze} disabled={busy}
          className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#2E5A44] px-5 text-[13px] font-bold text-white disabled:opacity-60">
          {busy ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}
          {busy ? "AI đang phân tích…" : result ? "Phân tích lại" : "Phân tích dữ liệu AI"}
        </button>
      </div>
      {error ? <p role="alert" className="mt-4 rounded-xl bg-[#fff6db] px-4 py-3 text-[13px] font-bold text-[#6d5619]">{error}</p> : null}
      {result && level ? (
        <div className="mt-5 grid gap-4">
          <div className="flex flex-wrap items-start gap-3">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-extrabold ${level.tone}`}>
              <level.icon size={14} />{level.label}
            </span>
            <p className="min-w-0 flex-1 text-[14px] font-semibold leading-6 text-[#263a2f]">{result.summary}</p>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-white p-4">
              <h4 className="mb-2 text-[12px] font-extrabold uppercase text-[#536259]">Nhận xét</h4>
              <ul className="grid gap-2 text-[13px] leading-5 text-[#3c4a42]">
                {result.findings.map((item) => <li key={item} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#4b9666]" />{item}</li>)}
              </ul>
            </div>
            <div className="rounded-xl bg-white p-4">
              <h4 className="mb-2 text-[12px] font-extrabold uppercase text-[#536259]">Khuyến nghị</h4>
              <ul className="grid gap-2 text-[13px] leading-5 text-[#3c4a42]">
                {result.recommendations.map((item) => <li key={item} className="flex gap-2"><span className="mt-2 size-1.5 shrink-0 rounded-full bg-[#D6A928]" />{item}</li>)}
              </ul>
            </div>
          </div>
          {result.sources?.length
            ? <p className="text-[11px] text-[#536259]">Tài liệu tham khảo: {result.sources.map((source) => source.replace(/\.(md|pdf|docx|txt)$/i, "")).join(", ")}</p>
            : null}
          <p className="text-[11px] text-[#7d8a82]">
            {result.generatedBy === "gemini" ? "Phân tích bởi Gemini" : "Phân tích theo ngưỡng canh tác"} · dữ liệu {analyzedRange ?? rangeLabel}
            {series.syntheticCount > 0 ? " · bao gồm dữ liệu bổ sung" : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}
