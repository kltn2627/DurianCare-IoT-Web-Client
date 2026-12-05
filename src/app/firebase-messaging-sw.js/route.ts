import { SDK_VERSION } from "firebase/app";

// Served at /firebase-messaging-sw.js. A file in public/ could not read the NEXT_PUBLIC_FIREBASE_* values,
// so the worker is generated here; the compat scripts match the installed SDK version.
export const dynamic = "force-static";

const config = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ?? "",
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "",
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID ?? "",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID ?? "",
};

export function GET() {
  const body = `/* DurianCare web push service worker */
importScripts("https://www.gstatic.com/firebasejs/${SDK_VERSION}/firebase-app-compat.js");
importScripts("https://www.gstatic.com/firebasejs/${SDK_VERSION}/firebase-messaging-compat.js");

const config = ${JSON.stringify(config)};
if (config.apiKey && config.projectId) {
  firebase.initializeApp(config);
  // Messages with a notification block are shown by the SDK itself while no tab is focused.
  firebase.messaging();
}

// Opens the page the notification points to (FCM only adds its own link for https origins).
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const data = event.notification.data || {};
  const fcm = data.FCM_MSG || {};
  const target = data.targetUrl || (fcm.data && fcm.data.targetUrl) || "/notifications";
  const url = new URL(target, self.location.origin).href;
  event.waitUntil((async () => {
    const windows = await clients.matchAll({ type: "window", includeUncontrolled: true });
    for (const client of windows) {
      if (client.url.startsWith(self.location.origin) && "focus" in client) {
        await client.focus();
        if ("navigate" in client) await client.navigate(url);
        return;
      }
    }
    await clients.openWindow(url);
  })());
});
`;
  return new Response(body, {
    headers: {
      "content-type": "application/javascript; charset=utf-8",
      "cache-control": "no-cache",
      "service-worker-allowed": "/",
    },
  });
}
