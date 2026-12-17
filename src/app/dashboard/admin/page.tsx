import type { Metadata } from "next";
import { connection } from "next/server";
import { AdminDashboardLive } from "@/components/dashboard/AdminDashboardLive";
import { DashboardShell } from "@/components/dashboard/DashboardShell";

export const metadata: Metadata = { title: "Trung tâm quản trị" };

export default async function AdminDashboardPage() {
  await connection(); // the date must be today's, not the build's
  return (
    <DashboardShell role="ADMIN">
      <div className="space-y-8">
        <AdminDashboardLive nowIso={new Date().toISOString()} />
      </div>
    </DashboardShell>
  );
}
