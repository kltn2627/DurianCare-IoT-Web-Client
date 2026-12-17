/** The cultivation service answers in English; users must see the reason in Vietnamese. */
const REASONS: Array<[RegExp, string]> = [
  [/scheduled end time must not be before start time/i, "Thời gian hoàn thành phải sau thời gian bắt đầu."],
  [/completion time must not be before start time/i, "Thời gian kết thúc phải sau thời gian bắt đầu."],
  [/expected harvest date must not be before start date/i, "Ngày thu hoạch dự kiến phải sau ngày bắt đầu."],
  [/effective-to date must not be before/i, "Ngày hết hiệu lực phải sau ngày có hiệu lực."],
  [/sample collection time cannot be in the future/i, "Thời điểm lấy mẫu không được ở tương lai."],
  [/chemical treatment requires at least one agricultural input/i, "Công việc phun thuốc phải chọn ít nhất một vật tư."],
  [/at least one agricultural input usage is required|agricultural input usage is required/i, "Loại công việc này cần ghi ít nhất một vật tư đã dùng."],
  [/prohibited agricultural input/i, "Vật tư này bị cấm sử dụng."],
  [/inactive agricultural input/i, "Vật tư này đã ngừng sử dụng."],
  [/expired agricultural input batch/i, "Lô vật tư đã hết hạn."],
  [/only verified agricultural inputs/i, "Chỉ được dùng vật tư đã xác minh."],
  [/quantity used must be positive/i, "Số lượng vật tư phải lớn hơn 0."],
  [/activity must be approved before execution|must be pending approval/i, "Công việc này cần được phê duyệt trước."],
  [/(completed|cancelled).*activity cannot be/i, "Công việc đã kết thúc, không thể thay đổi."],
  [/harvest date is before earliest safe harvest date|harvest precedes safe phi/i, "Chưa đến ngày thu hoạch an toàn."],
];

const VIETNAMESE = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;

export function cultivationMessage(message: string, fallback: string) {
  const known = REASONS.find(([pattern]) => pattern.test(message));
  if (known) return known[1];
  return VIETNAMESE.test(message) ? message : fallback;
}

const formatLocal = (value: string) =>
  new Date(value).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric", hour12: false });

/** Both values come from datetime-local inputs. Shows 24-hour times because SA/CH is easily mixed up. */
export function scheduleRangeError(start: string, end: string) {
  if (!start || !end || new Date(end) >= new Date(start)) return "";
  return `“Hoàn thành trước” (${formatLocal(end)}) đang sớm hơn “Bắt đầu” (${formatLocal(start)}). Kiểm tra lại ngày và SA/CH.`;
}
