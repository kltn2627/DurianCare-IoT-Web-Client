import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cronToTime, isDaylight, schedulePayload, slotTimes, timeToCron } from "@/lib/camera/schedule";

it("converts daily times to the gateway cron and back", () => {
  expect(timeToCron("07:30")).toBe("30 7 * * *");
  expect(timeToCron("7:30")).toBeNull();
  expect(cronToTime("0 17 * * *")).toBe("17:00");
  expect(cronToTime("*/5 * * * *")).toBeNull();
});

it("keeps saved and farmer-added times next to the presets, sorted and unique", () => {
  // 07:00 and 17:00 were saved earlier but are not presets: they must stay visible (and survive a save).
  expect(slotTimes(["07:00", "17:00", "12:00"])).toEqual(["06:00", "07:00", "08:00", "10:00", "12:00", "14:00", "16:00", "17:00"]);
  expect(schedulePayload(new Set(["17:00", "07:00"]))).toEqual([
    { cron_expression: "0 7 * * *", label: "07:00", enabled: true },
    { cron_expression: "0 17 * * *", label: "17:00", enabled: true },
  ]);
  expect(isDaylight("05:30")).toBe(false);
  expect(isDaylight("17:00")).toBe(true);
});

it("live preview requests mark preview in the query, so a dropped JSON body never stores a capture", () => {
  const client = readFileSync(join(__dirname, "../lib/camera/client.ts"), "utf8");
  expect(client).toContain("&preview=1`");
  const section = readFileSync(join(__dirname, "../components/camera/CameraSection.tsx"), "utf8");
  expect(section).toContain("disabled={schedSaving || !schedLoaded");
  expect(section).not.toContain("TIME_SLOTS");
});
