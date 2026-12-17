import { apiFetch } from "@/lib/auth/client";

export type FarmPermission = string;

export type AgronomistSummary = {
  eligible: boolean;
  email?: string | null;
  fullName: string;
  id: string;
  provinceCity?: string | null;
  specialization?: string | null;
  workplace?: string | null;
  yearsExperience?: number | null;
};

export type AgronomistInvitation = {
  agronomistId: string;
  createdAt: string;
  expiresAt?: string | null;
  farmId: string;
  id: string;
  initialAllowedCultivationAreaIds: string[];
  initialPermissions: FarmPermission[];
  message?: string | null;
  ownerId: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED" | "EXPIRED";
};

export type FarmAuthorization = {
  agronomistId: string;
  allowedCultivationAreaIds: string[];
  expiresAt?: string | null;
  farmId: string;
  grantedAt?: string | null;
  id: string;
  permissions: FarmPermission[];
  status: "ACTIVE" | "REVOKED" | "EXPIRED";
};

export type AuthorizedFarm = {
  allowedCultivationAreaIds: string[];
  authorizationId: string;
  expiresAt?: string | null;
  farmId: string;
  farmName?: string | null;
  grantedAt?: string | null;
  permissions: FarmPermission[];
  status: FarmAuthorization["status"];
};

/** Always granted: the basic scope every cooperating engineer gets. */
export const BASE_PERMISSIONS: FarmPermission[] = ["VIEW_FARM", "VIEW_CULTIVATION_AREA", "CHAT_WITH_OWNER"];

/** Only the permissions that the backend really checks. */
export const PERMISSION_OPTIONS: Array<{ label: string; value: FarmPermission }> = [
  { label: "Xem lịch chăm sóc", value: "VIEW_CARE_SCHEDULE" },
  { label: "Tạo lịch chăm sóc", value: "CREATE_CARE_SCHEDULE" },
  { label: "Cập nhật lịch chăm sóc", value: "UPDATE_CARE_SCHEDULE" },
  { label: "Xem số liệu IoT", value: "READ_IOT" },
  { label: "Cấu hình thiết bị IoT", value: "CONFIGURE_DEVICE" },
];
export const DEFAULT_PERMISSIONS: FarmPermission[] = ["VIEW_CARE_SCHEDULE", "READ_IOT"];

/** Applies the checkbox choice without dropping permissions this screen does not show. */
export function mergePermissions(current: FarmPermission[], selected: FarmPermission[]): FarmPermission[] {
  const shown = new Set(PERMISSION_OPTIONS.map((option) => option.value));
  return [...new Set([
    ...BASE_PERMISSIONS,
    ...current.filter((value) => !shown.has(value)),
    ...selected.filter((value) => shown.has(value)),
  ])];
}

export function permissionLabels(permissions: FarmPermission[]): string[] {
  return PERMISSION_OPTIONS.filter((option) => permissions.includes(option.value)).map((option) => option.label);
}

const ERROR_MESSAGES: Record<string, string> = {
  "A pending invitation already exists for this agronomist and farm": "Đã có lời mời đang chờ kỹ sư này trả lời.",
  "This agronomist already has active authorization for the farm": "Kỹ sư này đã được ủy quyền cho vườn.",
  "This farm is already authorized for the agronomist": "Bạn đã được ủy quyền cho vườn này.",
  "Only pending invitations can be accepted": "Lời mời này không còn hiệu lực.",
  "Only pending and non-expired invitations can be accepted": "Lời mời này không còn hiệu lực.",
  "Only pending invitations can be rejected": "Lời mời này không còn hiệu lực.",
  "Only pending invitations can be cancelled": "Lời mời này đã được trả lời hoặc đã hết hạn.",
  "Only active authorizations can be updated": "Quyền này đã hết hiệu lực.",
  "Only active authorizations can be revoked": "Quyền này đã hết hiệu lực.",
  "Agronomist is not eligible for invitation": "Tài khoản kỹ sư này chưa đủ điều kiện nhận lời mời.",
  "Agronomist was not found": "Không tìm thấy kỹ sư.",
};

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await apiFetch(path, {
    method,
    cache: "no-store",
    ...(body === undefined ? {} : { body: JSON.stringify(body), headers: { "content-type": "application/json" } }),
  });
  const payload = await response.json().catch(() => null);
  if (!response.ok) {
    const message = typeof payload?.message === "string" ? ERROR_MESSAGES[payload.message] : undefined;
    throw new Error(message ?? (response.status === 401
      ? "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."
      : `Không thực hiện được yêu cầu (mã ${response.status}). Vui lòng thử lại.`));
  }
  return payload as T;
}

const enc = encodeURIComponent;

export const authorizationClient = {
  searchAgronomists: () => request<AgronomistSummary[]>("/api/v1/agronomists"),
  farmInvitations: (farmId: string) =>
    request<AgronomistInvitation[]>(`/api/v1/farms/${enc(farmId)}/agronomist-invitations`),
  farmAuthorizations: (farmId: string) =>
    request<FarmAuthorization[]>(`/api/v1/farms/${enc(farmId)}/agronomist-authorizations`),
  invite: (farmId: string, body: {
    agronomistId: string;
    expiresAt: string;
    initialAllowedCultivationAreaIds: string[];
    initialPermissions: FarmPermission[];
    message: string | null;
  }) => request<AgronomistInvitation>(`/api/v1/farms/${enc(farmId)}/agronomist-invitations`, "POST", body),
  cancelInvitation: (id: string) => request<unknown>(`/api/v1/agronomist-invitations/${enc(id)}`, "DELETE"),
  updateAuthorization: (id: string, body: {
    allowedCultivationAreaIds: string[];
    expiresAt: string | null;
    permissions: FarmPermission[];
  }) => request<FarmAuthorization>(`/api/v1/farm-authorizations/${enc(id)}`, "PATCH", body),
  revoke: (id: string) => request<unknown>(`/api/v1/farm-authorizations/${enc(id)}`, "DELETE"),
  myInvitations: () => request<AgronomistInvitation[]>("/api/v1/me/agronomist-invitations"),
  myFarms: () => request<AuthorizedFarm[]>("/api/v1/me/authorized-farms"),
  accept: (id: string) => request<FarmAuthorization>(`/api/v1/agronomist-invitations/${enc(id)}/accept`, "POST"),
  reject: (id: string) => request<AgronomistInvitation>(`/api/v1/agronomist-invitations/${enc(id)}/reject`, "POST", {}),
};
