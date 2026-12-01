import { apiFetch } from "@/lib/auth/client";
import type { SensorChartPoint, SensorSeries } from "./series";

/** What the AI receives: per-metric summaries of exactly the series on screen. */
export type MetricSummary = {
  key: "temperature" | "humidity" | "soilMoisture";
  label: string;
  unit: string;
  avg: number | null;
  min: number | null;
  max: number | null;
  first: number | null;
  last: number | null;
  count: number;
  simulated: boolean;
};

export type SensorAnalysisRequest = {
  rangeLabel: string;
  deviceName: string | null;
  metrics: MetricSummary[];
  soilStatusCounts: SensorSeries["statusCounts"];
  sampleCount: number;
  syntheticCount: number;
};

export type SensorAnalysis = {
  summary: string;
  level: "good" | "watch" | "warn";
  findings: string[];
  recommendations: string[];
  generatedBy: "gemini" | "rules";
  /** Knowledge-base documents the AI grounded its advice on. */
  sources?: string[];
};

const round1 = (value: number) => Math.round(value * 10) / 10;

function summarize(
  points: SensorChartPoint[],
  key: MetricSummary["key"],
  label: string,
  unit: string,
  measured: (point: SensorChartPoint) => number | null,
  simulated: (point: SensorChartPoint) => number | null,
): MetricSummary | null {
  let usedSimulated = false;
  const values: number[] = [];
  for (const point of points) {
    const real = measured(point);
    const sim = simulated(point);
    // A measured value wins; a simulated one only fills a slot the device did not measure.
    const value = real ?? sim;
    if (value === null || !Number.isFinite(value)) continue;
    if (real === null) usedSimulated = true;
    values.push(value);
  }
  if (values.length === 0) return null;
  return {
    key, label, unit,
    avg: round1(values.reduce((sum, value) => sum + value, 0) / values.length),
    min: round1(Math.min(...values)),
    max: round1(Math.max(...values)),
    first: round1(values[0]),
    last: round1(values[values.length - 1]),
    count: values.length,
    simulated: usedSimulated,
  };
}

export function buildAnalysisRequest(series: SensorSeries, rangeLabel: string, deviceName: string | null): SensorAnalysisRequest | null {
  const metrics = [
    summarize(series.points, "temperature", "Nhiệt độ", "°C", (p) => p.temperature, (p) => p.syntheticTemperature),
    summarize(series.points, "humidity", "Độ ẩm không khí", "%", (p) => p.airHumidity, (p) => p.syntheticAirHumidity),
    summarize(series.points, "soilMoisture", "Độ ẩm đất", "%", (p) => p.soilMoisture, (p) => p.syntheticSoilMoisture),
  ].filter((metric): metric is MetricSummary => metric !== null);
  if (metrics.length === 0) return null;
  return {
    rangeLabel, deviceName, metrics,
    soilStatusCounts: series.statusCounts,
    sampleCount: series.sampleCount,
    syntheticCount: series.syntheticCount,
  };
}

export async function requestSensorAnalysis(body: SensorAnalysisRequest): Promise<SensorAnalysis> {
  const response = await apiFetch("/api/v1/chat/sensor-analysis", { method: "POST", body: JSON.stringify(body) });
  const payload = await response.json().catch(() => null) as { data?: SensorAnalysis } | null;
  if (!response.ok || !payload?.data?.summary) {
    throw Object.assign(new Error("Chưa phân tích được dữ liệu. Vui lòng thử lại."), { status: response.status });
  }
  return payload.data;
}
