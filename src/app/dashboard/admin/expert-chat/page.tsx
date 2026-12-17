import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { AdminEngineerDirectory } from "@/components/expert-chat/AdminEngineerDirectory";

export const metadata: Metadata = {
  title: "Kỹ sư tư vấn",
  description: "Danh sách kỹ sư DurianCare đã được duyệt.",
};

export default async function ExpertChatPage() {
  return (
    <DashboardShell role="ADMIN">
      <AdminEngineerDirectory />
    </DashboardShell>
  );
}
