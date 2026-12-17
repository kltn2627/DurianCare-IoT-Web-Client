import type { Metadata } from "next";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { EngineerAuthorizationPanel } from "@/components/dashboard/EngineerAuthorizationPanel";

export const metadata: Metadata = { title: "Vườn được ủy quyền" };

export default function EngineerAuthorizationPage() {
  return (
    <DashboardShell role="ENGINEER">
      <EngineerAuthorizationPanel />
    </DashboardShell>
  );
}
