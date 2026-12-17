import { authorizationClient, mergePermissions } from "@/lib/authorization/client";
import { apiFetch } from "@/lib/auth/client";

jest.mock("@/lib/auth/client", () => ({ apiFetch: jest.fn() }));
const reply = (body: unknown, status = 200) =>
  jest.mocked(apiFetch).mockResolvedValueOnce(new Response(JSON.stringify(body), { status }));

it("stores an invitation in the farm service", async () => {
  reply({ id: "i1", status: "PENDING" }, 201);
  await authorizationClient.invite("farm 1", { agronomistId: "e1", expiresAt: "2027-06-01T00:00:00Z",
    initialAllowedCultivationAreaIds: [], initialPermissions: ["READ_IOT"], message: null });
  const [url, init] = jest.mocked(apiFetch).mock.calls[0];
  expect(url).toBe("/api/v1/farms/farm%201/agronomist-invitations");
  expect(init?.method).toBe("POST");
  expect(JSON.parse(String(init?.body))).toMatchObject({ agronomistId: "e1", initialPermissions: ["READ_IOT"] });
});

it("reports a refused request instead of showing success", async () => {
  reply({ message: "Only pending invitations can be accepted" }, 409);
  await expect(authorizationClient.accept("i1")).rejects.toThrow("Lời mời này không còn hiệu lực.");
});

it("keeps permissions the screen does not show and drops unticked ones", () => {
  const next = mergePermissions(["VIEW_FARM", "CREATE_PROTOCOL", "READ_IOT"], ["VIEW_FARM", "VIEW_CARE_SCHEDULE"]);
  expect(next).toEqual(expect.arrayContaining(["VIEW_FARM", "CREATE_PROTOCOL", "VIEW_CARE_SCHEDULE"]));
  expect(next).not.toContain("READ_IOT");
});
