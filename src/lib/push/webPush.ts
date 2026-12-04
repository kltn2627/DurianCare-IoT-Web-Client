"use client";

// Browser push through Firebase Cloud Messaging. The service worker at /firebase-messaging-sw.js shows
// notifications while the tab is closed; this module asks permission, registers the token with the
// notification-service (PUT /api/v1/notification/device-tokens, platform WEB) and shows foreground messages.
import { apiFetch } from "@/lib/auth/client";

export const FIREBASE_WEB_CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};
const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY ?? "";
const DEVICE_ID_KEY = "duriancare.webPushDeviceId";
const ENABLED_KEY = "duriancare.webPushEnabled";
const TOKEN_PATH = "/api/v1/notification/device-tokens";
const SW_PATH = "/firebase-messaging-sw.js";

export type WebPushState = "unconfigured" | "unsupported" | "denied" | "off" | "on";

export function isWebPushConfigured() {
  return Boolean(FIREBASE_WEB_CONFIG.apiKey && FIREBASE_WEB_CONFIG.projectId
    && FIREBASE_WEB_CONFIG.messagingSenderId && FIREBASE_WEB_CONFIG.appId && VAPID_KEY);
}

function storage(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

/** A stable id per browser profile, in the form the backend accepts (8–128 chars of [A-Za-z0-9_-]). */
export function webDeviceId() {
  const store = storage();
  const existing = store?.getItem(DEVICE_ID_KEY);
  if (existing && /^[A-Za-z0-9_-]{8,128}$/.test(existing)) return existing;
  const fresh = `web-${crypto.randomUUID().replace(/-/g, "")}`;
  store?.setItem(DEVICE_ID_KEY, fresh);
  return fresh;
}

export async function currentWebPushState(): Promise<WebPushState> {
  if (!isWebPushConfigured()) return "unconfigured";
  if (typeof window === "undefined" || !("Notification" in window) || !("serviceWorker" in navigator)) return "unsupported";
  const { isSupported } = await import("firebase/messaging");
  if (!(await isSupported().catch(() => false))) return "unsupported";
  if (Notification.permission === "denied") return "denied";
  return Notification.permission === "granted" && storage()?.getItem(ENABLED_KEY) === "1" ? "on" : "off";
}

async function messagingWithWorker() {
  const [{ initializeApp, getApps }, { getMessaging }] = await Promise.all([
    import("firebase/app"), import("firebase/messaging"),
  ]);
  const app = getApps()[0] ?? initializeApp(FIREBASE_WEB_CONFIG);
  const registration = await navigator.serviceWorker.register(SW_PATH, { scope: "/" });
  await navigator.serviceWorker.ready;
  return { messaging: getMessaging(app), registration };
}

async function registerToken(token: string) {
  const response = await apiFetch(TOKEN_PATH, {
    method: "PUT",
    body: JSON.stringify({ token, deviceId: webDeviceId(), platform: "WEB", appVersion: "web" }),
  });
  if (!response.ok) throw new Error("Máy chủ chưa nhận đăng ký thông báo. Vui lòng thử lại.");
}

/** Asks permission (must run from a click), gets an FCM token and registers it. */
export async function enableWebPush(): Promise<WebPushState> {
  const state = await currentWebPushState();
  if (state === "unconfigured" || state === "unsupported" || state === "denied") return state;
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";
  const { getToken } = await import("firebase/messaging");
  const { messaging, registration } = await messagingWithWorker();
  const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  if (!token) throw new Error("Trình duyệt chưa cấp mã nhận thông báo.");
  await registerToken(token);
  storage()?.setItem(ENABLED_KEY, "1");
  return "on";
}

export async function disableWebPush(): Promise<WebPushState> {
  storage()?.removeItem(ENABLED_KEY);
  await apiFetch(`${TOKEN_PATH}/${encodeURIComponent(webDeviceId())}`, { method: "DELETE" }).catch(() => null);
  try {
    const { deleteToken } = await import("firebase/messaging");
    const { messaging } = await messagingWithWorker();
    await deleteToken(messaging);
  } catch {
    // The server no longer targets this browser; a stale local token is harmless.
  }
  return "off";
}

/**
 * While push is on: refreshes the token (FCM rotates them) and shows messages that arrive with the tab open,
 * which the browser does not display by itself. Returns an unsubscribe function.
 */
export async function startWebPushSession(): Promise<() => void> {
  if ((await currentWebPushState()) !== "on") return () => {};
  const { getToken, onMessage } = await import("firebase/messaging");
  const { messaging, registration } = await messagingWithWorker();
  const token = await getToken(messaging, { vapidKey: VAPID_KEY, serviceWorkerRegistration: registration });
  if (token) await registerToken(token).catch(() => null);
  return onMessage(messaging, (payload) => {
    const title = payload.notification?.title ?? "DurianCare";
    void registration.showNotification(title, {
      body: payload.notification?.body,
      icon: "/icon.png",
      tag: payload.data?.notificationId,
      data: { targetUrl: payload.data?.targetUrl ?? "/notifications" },
    });
  });
}
