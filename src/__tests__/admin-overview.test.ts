import { adminStatCards, loadAdminOverview } from "@/lib/dashboard/adminOverview";

const ok: Record<string, unknown> = {
  "/api/v1/farms": [
    { id: "f1", ownerUserId: "u", name: "Vườn A", address: "Ấp 1", district: "Cai Lậy", province: "Tiền Giang", areaHectares: 2.5, status: "ACTIVE", zones: [{}, {}] },
    { id: "f2", ownerUserId: "u", name: "Vườn B", status: "INACTIVE", zones: [] },
  ],
  "/api/iot/admin/devices": { devices: [{ provisioningStatus: "CLAIMED" }, { provisioningStatus: "PROVISIONED" }] },
  "/api/auth/admin/engineer-applications": [{ status: "APPROVED" }, { status: "PENDING_REVIEW" }, { status: "REJECTED" }],
  "/api/knowledge/admin/articles?status=REVIEW&page=0&size=1": { articles: [], totalElements: 3 },
  "/api/community/admin/posts?status=REPORTED&page=0&size=1": { items: [], totalElements: 1 },
};
const backend = (overrides: Record<string, unknown> = {}) => async (path: string) => {
  const value = { ...ok, ...overrides }[path];
  if (value === undefined || value instanceof Error) throw value ?? new Error(`404 ${path}`);
  return value;
};

describe("admin overview (real data only)", () => {
  it("builds farms and cards from the ADMIN endpoints", async () => {
    const overview = await loadAdminOverview(backend());
    expect(overview.farms?.[0]).toEqual({ id: "f1", name: "Vườn A", location: "Ấp 1, Cai Lậy, Tiền Giang", zoneCount: 2, areaHectares: 2.5, active: true });
    expect(overview.farms?.[1]).toMatchObject({ location: "", active: false });
    expect(adminStatCards(overview).map((c) => [c.value, c.note])).toEqual([
      ["2", "2 phân khu canh tác"],
      ["1/2", "1 thiết bị chờ kích hoạt"],
      ["1", "1 hồ sơ chờ duyệt"],
      ["5", "Hồ sơ, bài viết và báo cáo"],
    ]);
  });

  it("marks a failed or malformed section as unavailable and keeps the others", async () => {
    const overview = await loadAdminOverview(backend({
      "/api/v1/farms": new Error("503"),
      "/api/iot/admin/devices": {},
      "/api/community/admin/posts?status=REPORTED&page=0&size=1": new Error("500"),
    }));
    expect(adminStatCards(overview).map((c) => c.value)).toEqual(["--", "--", "1", "--"]);
    expect(overview.articlesInReview).toBe(3);
  });
});
