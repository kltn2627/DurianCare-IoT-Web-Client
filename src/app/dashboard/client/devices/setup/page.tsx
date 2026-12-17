import type { Metadata } from "next";
import Link from "next/link";
import { Camera, CheckCircle2, KeyRound, Plug, RotateCcw, Wifi } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = { title: "Hướng dẫn kết nối thiết bị" };

/** Devices reach the backend only through this address; it must match the API domain of the deployment. */
const DEVICE_SERVER_URL = "https://api.duriancare.io.vn/iot";

const STEPS = [
  {
    icon: Plug,
    title: "Cắm nguồn thiết bị",
    body: "Cắm nguồn 5 V cho trạm cảm biến hoặc camera. Thiết bị mới phát Wi-Fi cài đặt ngay; thiết bị đã dùng ở mạng khác tự phát sau khoảng 4–5 phút không vào được Wi-Fi cũ.",
  },
  {
    icon: Wifi,
    title: "Vào Wi-Fi “DurianCare-Setup-XXXX”",
    body: "Dùng điện thoại kết nối Wi-Fi có tên DurianCare-Setup- và 4 ký tự cuối địa chỉ thiết bị. Trang cài đặt tự mở; nếu không, mở trình duyệt tới http://192.168.4.1.",
  },
  {
    icon: KeyRound,
    title: "Nhập Wi-Fi vườn và mã nhận",
    body: `Bấm Configure WiFi, chọn Wi-Fi 2,4 GHz và nhập mật khẩu. Ô “Server URL” phải là ${DEVICE_SERVER_URL} (không có dấu / ở cuối); nếu đã điền sẵn thì giữ nguyên, không xóa. Ô “Mã nhận”: thiết bị mới nhập mã 10 ký tự (dạng ABCDE-12345); thiết bị chỉ đổi Wi-Fi thì để trống. Bấm Save: thiết bị khởi động lại.`,
  },
  {
    icon: CheckCircle2,
    title: "Thiết bị tự xuất hiện",
    body: "Với thiết bị mới, nhập cùng mã nhận ở mục “Thêm thiết bị” (trang Cảm biến IoT) để gắn vào vườn, chỉ một lần. Thiết bị đã gắn vườn thì không cần thêm lại: vào được mạng mới là tự Online sau khoảng 1 phút.",
  },
];

export default function DeviceSetupPage() {
  return (
    <DashboardShell role="OWNER">
      <section className="mx-auto max-w-3xl space-y-6">
        <header className="space-y-1">
          <h1 className="text-xl font-bold text-[#1a2a20]">Hướng dẫn kết nối thiết bị</h1>
          <p className="text-[13px] leading-relaxed text-[#536259]">
            Áp dụng cho trạm cảm biến ESP32 và camera ESP32-CAM. Thiết bị tự tìm máy chủ DurianCare (trong mạng của
            vườn hoặc trên internet); ảnh và số đo luôn xem qua ứng dụng, không cần biết địa chỉ của thiết bị.
          </p>
        </header>

        <ol className="space-y-3">
          {STEPS.map((step, index) => (
            <li key={step.title} className="flex gap-4 rounded-2xl border border-[#e8ece7] bg-white p-4">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf4ec] text-[#2E5A44]">
                <step.icon size={20} />
              </div>
              <div className="space-y-1">
                <p className="text-[14px] font-semibold text-[#1a2a20]">
                  {index + 1}. {step.title}
                </p>
                <p className="text-[13px] leading-relaxed text-[#536259]">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-[13px] leading-relaxed text-amber-900">
          <p className="flex items-center gap-2 font-semibold">
            <RotateCcw size={16} /> Đổi sang Wi-Fi khác
          </p>
          <p>
            <b>Cách nên dùng:</b> tắt Wi-Fi cũ (hoặc mang thiết bị ra khỏi vùng phủ sóng), cắm nguồn và chờ 4–5 phút. Thiết
            bị tự phát Wi-Fi “DurianCare-Setup-XXXX” trong 10 phút; làm lại bước 2 và 3. Mã kích hoạt cũ vẫn còn hiệu lực trong
            thiết bị nên không cần mã mới.
          </p>
          <p>
            <b>Xóa hết để cài lại:</b> khi thiết bị đang có nguồn, bấm rồi thả nút <b>EN/RST</b>, ngay sau đó bấm giữ nút{" "}
            <b>BOOT</b> (camera: <b>IO0</b>) đủ 5 giây. Không giữ BOOT trong lúc cắm nguồn hoặc bấm RST: mạch sẽ vào chế độ nạp
            chương trình và không chạy. Cách này xóa cả khóa của thiết bị, nên cần quản trị viên bấm “Cấp mã kích hoạt lại” ở
            trang Thiết bị IoT.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 text-[13px] font-semibold">
          <Link href="/dashboard/client/sensors" className="rounded-xl bg-[#2E5A44] px-4 py-2 text-white hover:bg-[#264d3b]">
            Thêm thiết bị bằng mã nhận
          </Link>
          <Link href="/dashboard/client/camera" className="inline-flex items-center gap-2 rounded-xl border border-[#2E5A44] px-4 py-2 text-[#2E5A44] hover:bg-[#edf7f1]">
            <Camera size={15} /> Xem camera
          </Link>
        </div>
      </section>
    </DashboardShell>
  );
}
