import { initializeApp, getApps, getApp, FirebaseApp } from "firebase/app";
import { getMessaging, getToken, onMessage, Messaging } from "firebase/messaging";
import { API_BASE_URL, STORAGE_KEYS } from "@/config/constants";

const PUSH_ENABLED_KEY = "ventsafe-push-enabled";
const FCM_TOKEN_KEY = "ventsafe-fcm-token";

function getFirebaseWebConfig() {
  return {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || "",
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || "",
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "",
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || "",
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || "",
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || "",
  };
}

function getVapidKey(): string {
  return process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || "";
}

export function isFirebaseWebConfigured(): boolean {
  const cfg = getFirebaseWebConfig();
  return !!(
    cfg.apiKey &&
    cfg.projectId &&
    cfg.messagingSenderId &&
    cfg.appId &&
    getVapidKey()
  );
}

export function isPushSupportedInBrowser(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

export function isPushOptedIn(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(PUSH_ENABLED_KEY) === "true";
}

export function getStoredFcmToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(FCM_TOKEN_KEY);
}

function getOrCreateFirebaseApp(): FirebaseApp | null {
  if (!isFirebaseWebConfigured()) return null;
  const cfg = getFirebaseWebConfig();
  return getApps().length > 0 ? getApp() : initializeApp(cfg);
}

function buildServiceWorkerUrl(): string {
  const cfg = getFirebaseWebConfig();
  const qs = new URLSearchParams({
    apiKey: cfg.apiKey,
    authDomain: cfg.authDomain,
    projectId: cfg.projectId,
    storageBucket: cfg.storageBucket,
    messagingSenderId: cfg.messagingSenderId,
    appId: cfg.appId,
  });
  return `/firebase-messaging-sw.js?${qs.toString()}`;
}

function getDeviceLabel(): string {
  if (typeof navigator === "undefined") return "Web browser";
  const ua = navigator.userAgent;
  if (ua.includes("Edg/")) return "Edge Web";
  if (ua.includes("Chrome/")) return "Chrome Web";
  if (ua.includes("Firefox/")) return "Firefox Web";
  if (ua.includes("Safari/")) return "Safari Web";
  return "Web browser";
}

export async function fetchBackendPushStatus(
  authToken: string,
): Promise<{ firebaseEnabled: boolean; registeredDevices: number } | null> {
  try {
    const res = await fetch(`${API_BASE_URL}/chat/device-token/status`, {
      headers: { Authorization: `Bearer ${authToken}` },
      credentials: "include",
    });
    if (!res.ok) return null;
    return (await res.json()) as {
      firebaseEnabled: boolean;
      registeredDevices: number;
    };
  } catch {
    return null;
  }
}

export async function registerPushNotifications(authToken: string): Promise<{
  success: boolean;
  fcmToken?: string;
  error?: string;
}> {
  if (!isPushSupportedInBrowser()) {
    return {
      success: false,
      error: "Push notifications are not supported by this browser.",
    };
  }

  if (!isFirebaseWebConfigured()) {
    return {
      success: false,
      error:
        "Firebase Web Push environment keys (NEXT_PUBLIC_FIREBASE_* and VAPID_KEY) are not configured yet.",
    };
  }

  try {
    const permission =
      Notification.permission === "granted"
        ? "granted"
        : await Notification.requestPermission();

    if (permission !== "granted") {
      return {
        success: false,
        error:
          permission === "denied"
            ? "Notifications are blocked in your browser site settings."
            : "Notification permission was dismissed.",
      };
    }

    const app = getOrCreateFirebaseApp();
    if (!app) {
      return { success: false, error: "Firebase app could not initialize." };
    }

    const swReg = await navigator.serviceWorker.register(buildServiceWorkerUrl());
    const messaging: Messaging = getMessaging(app);
    const fcmToken = await getToken(messaging, {
      vapidKey: getVapidKey(),
      serviceWorkerRegistration: swReg,
    });

    if (!fcmToken) {
      return {
        success: false,
        error: "Could not obtain an FCM device token from Firebase.",
      };
    }

    const res = await fetch(`${API_BASE_URL}/chat/device-token`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${authToken}`,
      },
      credentials: "include",
      body: JSON.stringify({
        fcmToken,
        deviceName: getDeviceLabel(),
      }),
    });

    if (!res.ok) {
      return {
        success: false,
        error: "Failed to save device token on server.",
      };
    }

    localStorage.setItem(FCM_TOKEN_KEY, fcmToken);
    localStorage.setItem(PUSH_ENABLED_KEY, "true");
    return { success: true, fcmToken };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to enable push notifications.",
    };
  }
}

export async function unregisterPushNotifications(
  authToken?: string,
  keepPreference = false,
): Promise<{ success: boolean; error?: string }> {
  const tokenToSend = authToken || localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN) || "";
  const storedFcm = getStoredFcmToken();

  try {
    if (tokenToSend) {
      await fetch(`${API_BASE_URL}/chat/device-token`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${tokenToSend}`,
        },
        credentials: "include",
        body: JSON.stringify(storedFcm ? { fcmToken: storedFcm } : {}),
      });
    }

    if (typeof window !== "undefined") {
      localStorage.removeItem(FCM_TOKEN_KEY);
      if (!keepPreference) {
        localStorage.setItem(PUSH_ENABLED_KEY, "false");
      }
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to disable push notifications.",
    };
  }
}

export function subscribeForegroundMessages(
  onNotify: (payload: { title: string; body: string; url: string }) => void,
): () => void {
  if (
    !isPushSupportedInBrowser() ||
    !isFirebaseWebConfigured() ||
    Notification.permission !== "granted"
  ) {
    return () => {};
  }

  try {
    const app = getOrCreateFirebaseApp();
    if (!app) return () => {};
    const messaging = getMessaging(app);
    return onMessage(messaging, (payload) => {
      onNotify({
        title: payload.notification?.title || "New message on VentSafe",
        body: payload.notification?.body || "You have an unread message.",
        url: payload.data?.url || "/chat",
      });
    });
  } catch {
    return () => {};
  }
}
