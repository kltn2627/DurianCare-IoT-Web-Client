import { cultivationMessage, scheduleRangeError } from "@/lib/cultivation/messages";

describe("cultivation messages", () => {
  it("translates known reasons and hides unknown English text", () => {
    expect(cultivationMessage("Scheduled end time must not be before start time", "x")).toBe("Thời gian hoàn thành phải sau thời gian bắt đầu.");
    expect(cultivationMessage("Completed or cancelled activity cannot be updated", "x")).toBe("Công việc đã kết thúc, không thể thay đổi.");
    expect(cultivationMessage("Some internal failure", "Thử lại")).toBe("Thử lại");
    expect(cultivationMessage("Không đủ quyền", "x")).toBe("Không đủ quyền");
  });

  it("flags an end before the start only", () => {
    expect(scheduleRangeError("2026-12-18T19:00", "2026-12-18T07:30")).toContain("07:30");
    expect(scheduleRangeError("2026-12-18T07:00", "2026-12-18T07:00")).toBe("");
    expect(scheduleRangeError("2026-12-18T07:00", "")).toBe("");
  });
});
