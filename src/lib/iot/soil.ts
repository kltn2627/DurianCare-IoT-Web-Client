/**
 * Soil probe verdict sent by the sensor firmware (>= 1.4.0). Only "OK" carries a real percentage;
 * every other status means there is NO valid soil-moisture value, whatever the raw ADC number is.
 */
export type SoilSensorStatus = "OK" | "UNCALIBRATED" | "NO_SIGNAL" | "SATURATED" | "UNSTABLE";

const NOTES: Record<Exclude<SoilSensorStatus, "OK">, string> = {
  UNCALIBRATED: "Chưa hiệu chuẩn",
  NO_SIGNAL: "Không có tín hiệu — kiểm tra dây cảm biến",
  SATURATED: "Đầu dò hở hoặc chưa cắm vào đất",
  UNSTABLE: "Tín hiệu không ổn định — kiểm tra dây cảm biến",
};

/** Shown under a simulated soil value used while the probe gives no valid reading. */
export const ESTIMATED_SOIL_NOTE = "Mô phỏng";

/** Text to show instead of a percentage, or null when the reading is valid / from older firmware. */
export function soilSensorNote(status: string | null | undefined): string | null {
  if (!status || status === "OK") return null;
  return NOTES[status as Exclude<SoilSensorStatus, "OK">] ?? "Không có dữ liệu hợp lệ";
}

/** Dry: measured on the station's probe in open air (16/12/2026). Wet: typical for this probe type, not measured. */
const SOIL_DRY_RAW = 3390;
const SOIL_WET_RAW = 1200;

/** Approximate percentage from the real signal of a working probe without calibration; null otherwise. */
export function approximateSoilPercent(status: string | null | undefined, raw: number | null | undefined): number | null {
  if (status !== "UNCALIBRATED" || typeof raw !== "number") return null;
  const percent = ((SOIL_DRY_RAW - raw) / (SOIL_DRY_RAW - SOIL_WET_RAW)) * 100;
  return Math.round(Math.min(100, Math.max(0, percent)));
}

/** Note under an approximate percentage: what it means for the soil, and that it is an estimate. */
export function approximateSoilNote(percent: number): string {
  if (percent <= 3) return "Đầu dò đang khô";
  return `Ước tính · ${percent < 60 ? "đất khô" : percent > 85 ? "đất quá ẩm" : "đất đủ ẩm"}`;
}
