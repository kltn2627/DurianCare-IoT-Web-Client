// Daily auto-capture times <-> the gateway's cron expressions ("M H * * *", Vietnam time).

export const PRESET_TIMES = ["06:00", "08:00", "10:00", "12:00", "14:00", "16:00"] as const;
export const MAX_SCHEDULE_SLOTS = 12;
/** Outside this window the camera sees too little light for a useful picture. */
export const DAYLIGHT = { from: "06:00", to: "18:00" } as const;

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const DAILY_CRON = /^(\d{1,2}) (\d{1,2}) \* \* \*$/;

export function timeToCron(time: string): string | null {
  const match = TIME.exec(time.trim());
  return match ? `${Number(match[2])} ${Number(match[1])} * * *` : null;
}

/** "HH:MM" for a daily cron, or null for any other expression (kept as is, never shown as a slot). */
export function cronToTime(cron: string): string | null {
  const match = DAILY_CRON.exec(cron.trim());
  if (!match) return null;
  const minute = Number(match[1]);
  const hour = Number(match[2]);
  if (minute > 59 || hour > 23) return null;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

export function isDaylight(time: string) {
  return time >= DAYLIGHT.from && time <= DAYLIGHT.to;
}

/** Preset times plus every saved or added time, sorted and without duplicates. */
export function slotTimes(extra: Iterable<string>): string[] {
  return [...new Set([...PRESET_TIMES, ...extra])].filter((time) => TIME.test(time)).sort();
}

export function schedulePayload(selected: Iterable<string>) {
  return [...new Set(selected)]
    .filter((time) => TIME.test(time))
    .sort()
    .map((time) => ({ cron_expression: timeToCron(time)!, label: time, enabled: true }));
}
