import type { EngineerApplicationSummary } from "@/lib/auth/types";
import type { FarmCatalog } from "@/lib/cultivation/types";
import type { IotAdminDevice } from "@/lib/iot/lifecycle";

/** GET a Gateway path such as "/api/v1/farms"; must throw on a non-2xx response. */
export type OverviewGet = (path: string) => Promise<unknown>;

export type AdminFarm = {
  id: string;
  name: string;
  location: string;
  zoneCount: number;
  areaHectares: number | null;
  active: boolean;
};

/** Only figures the backend lets an ADMIN read; a section that failed to load is null, never a demo value. */
export type AdminOverview = {
  farms: AdminFarm[] | null;
  devices: { total: number; claimed: number } | null;
  engineers: { approved: number; pending: number } | null;
  articlesInReview: number | null;
  reportedPosts: number | null;
};

async function settle<T>(work: () => Promise<T>): Promise<T | null> {
  try { return await work(); } catch { return null; }
}

function list<T>(payload: unknown): T[] {
  if (!Array.isArray(payload)) throw new Error("Unexpected response");
  return payload as T[];
}

async function totalElements(get: OverviewGet, path: string) {
  const total = ((await get(path)) as { totalElements?: unknown } | null)?.totalElements;
  if (typeof total !== "number") throw new Error("Unexpected response");
  return total;
}

function toFarm(farm: FarmCatalog): AdminFarm {
  return {
    id: farm.id,
    name: farm.name || "Trang trại chưa đặt tên",
    location: [farm.address, farm.district, farm.province].map((part) => part?.trim()).filter(Boolean).join(", "),
    zoneCount: farm.zones?.length ?? 0,
    areaHectares: farm.areaHectares ?? null,
    active: farm.status === "ACTIVE",
  };
}

export async function loadAdminOverview(get: OverviewGet): Promise<AdminOverview> {
  const [farms, devices, engineers, articlesInReview, reportedPosts] = await Promise.all([
    settle(async () => list<FarmCatalog>(await get("/api/v1/farms")).map(toFarm)),
    settle(async () => {
      const items = list<IotAdminDevice>(((await get("/api/iot/admin/devices")) as { devices?: unknown } | null)?.devices);
      return { total: items.length, claimed: items.filter((d) => d.provisioningStatus === "CLAIMED").length };
    }),
    settle(async () => {
      const items = list<EngineerApplicationSummary>(await get("/api/auth/admin/engineer-applications"));
      return {
        approved: items.filter((a) => a.status === "APPROVED").length,
        pending: items.filter((a) => a.status === "PENDING_REVIEW").length,
      };
    }),
    settle(() => totalElements(get, "/api/knowledge/admin/articles?status=REVIEW&page=0&size=1")),
    settle(() => totalElements(get, "/api/community/admin/posts?status=REPORTED&page=0&size=1")),
  ]);
  return { farms, devices, engineers, articlesInReview, reportedPosts };
}

const UNAVAILABLE = "Không tải được dữ liệu";

export function adminStatCards({ farms, devices, engineers, articlesInReview, reportedPosts }: AdminOverview) {
  const queue = [engineers?.pending ?? null, articlesInReview, reportedPosts];
  // A partial sum would understate the work left, so the total needs every queue.
  const waiting = queue.includes(null) ? null : queue.reduce<number>((sum, n) => sum + (n ?? 0), 0);
  return [
    {
      label: "Trang trại",
      value: farms ? String(farms.length) : "--",
      note: farms ? `${farms.reduce((sum, farm) => sum + farm.zoneCount, 0)} phân khu canh tác` : UNAVAILABLE,
      icon: "Warehouse",
    },
    {
      label: "Thiết bị đã kích hoạt",
      value: devices ? `${devices.claimed}/${devices.total}` : "--",
      note: !devices ? UNAVAILABLE
        : devices.total === 0 ? "Chưa đăng ký thiết bị"
        : devices.claimed === devices.total ? "Tất cả đã gắn với trang trại"
        : `${devices.total - devices.claimed} thiết bị chờ kích hoạt`,
      icon: "Radio",
    },
    {
      label: "Kỹ sư đã duyệt",
      value: engineers ? String(engineers.approved) : "--",
      note: engineers ? `${engineers.pending} hồ sơ chờ duyệt` : UNAVAILABLE,
      icon: "BadgeCheck",
    },
    {
      label: "Việc chờ xử lý",
      value: waiting === null ? "--" : String(waiting),
      note: waiting === null ? UNAVAILABLE : waiting === 0 ? "Không có việc tồn đọng" : "Hồ sơ, bài viết và báo cáo",
      icon: "ShieldAlert",
    },
  ];
}
