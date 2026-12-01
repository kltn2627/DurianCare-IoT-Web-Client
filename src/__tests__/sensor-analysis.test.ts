import { buildAnalysisRequest } from "@/lib/iot/analysis";
import { ownerStatCards, type OwnerOverview } from "@/lib/dashboard/ownerOverview";
import { EMPTY_SERIES, type SensorChartPoint, type SensorSeries } from "@/lib/iot/series";

const point = (overrides: Partial<SensorChartPoint>): SensorChartPoint => ({
  at: "2026-12-01T00:00:00.000Z", airHumidity: null, measuredCount: 1, soilMoisture: null, syntheticAirHumidity: null,
  syntheticCount: 0, syntheticSoilMoisture: null, syntheticTemperature: null, temperature: null, ...overrides,
});

describe("AI chart analysis request", () => {
  it("summarizes each metric on screen and flags simulated soil", () => {
    const series: SensorSeries = {
      ...EMPTY_SERIES, sampleCount: 3, syntheticCount: 2,
      points: [
        point({ temperature: 28, airHumidity: 80, syntheticSoilMoisture: 70 }),
        point({ temperature: 31, airHumidity: 84, syntheticSoilMoisture: 74 }),
        point({ temperature: 30, airHumidity: 82, soilMoisture: 72 }),
      ],
    };
    const body = buildAnalysisRequest(series, "7 Ngày qua", "esp32-01")!;
    expect(body.rangeLabel).toBe("7 Ngày qua");
    expect(body.metrics.map((metric) => metric.key)).toEqual(["temperature", "humidity", "soilMoisture"]);
    expect(body.metrics[0]).toMatchObject({ avg: 29.7, min: 28, max: 31, first: 28, last: 30, simulated: false });
    expect(body.metrics[2]).toMatchObject({ avg: 72, simulated: true, count: 3 });
  });

  it("returns null when the range has no data", () => {
    expect(buildAnalysisRequest(EMPTY_SERIES, "Hôm nay", null)).toBeNull();
  });
});

describe("dashboard soil card", () => {
  const overview = (devices: OwnerOverview["devices"]): OwnerOverview => ({
    signedOut: false, farms: [], trees: 0, zones: 0, alerts: 0, devices,
  });
  const device = (extra: object) => ({
    cultivationAreaId: null, deviceUid: "esp32-01", farmId: "f", id: "d", lastSeenAt: null, name: "Trạm", status: "ACTIVE", telemetryState: "HAS_TELEMETRY",
    latestTelemetry: { soilMoisture: null, soilStatus: "UNSTABLE" } as never, ...extra,
  });

  it("shows the backend fill value as stable when the probe gives none", () => {
    const card = ownerStatCards(overview([device({ estimatedSoilMoisture: { value: 72.8, unit: "%", measuredAt: null, source: "SYNTHETIC_BACKFILL" } })]))[2];
    expect(card.value).toBe("73%");
    expect(card.note).toBe("Trong ngưỡng tối ưu");
  });

  it("keeps the probe-fault note when there is no simulated value either", () => {
    expect(ownerStatCards(overview([device({})]))[2].note).toBe("Đầu dò đất đo không ổn định — kiểm tra dây cảm biến");
  });
});
