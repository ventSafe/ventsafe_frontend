/**
 * AuthProvider
 * Wraps the entire app. Calls checkAuth() once on mount so every
 * page knows immediately whether the user is logged in or not.
 */

"use client";

import { useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { toast } from "sonner";
import { useAuthStore } from "@/store/useAuthStore";
import { API_BASE_URL, STORAGE_KEYS } from "@/config/constants";
import {
  isFirebaseWebConfigured,
  isPushOptedIn,
  registerPushNotifications,
  subscribeForegroundMessages,
} from "@/lib/firebase/messaging";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const checkAuth = useAuthStore((s) => s.checkAuth);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Send heartbeat immediately on load if authenticated
    const sendHeartbeat = () => {
      const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
      if (token) {
        fetch(`${API_BASE_URL}/auth/heartbeat`, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
      }
    };

    sendHeartbeat(); // Fire once immediately
    // Then fire every 60 seconds
    const interval = setInterval(sendHeartbeat, 60000);

    return () => clearInterval(interval);
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) return;
    if (!isPushOptedIn() || !isFirebaseWebConfigured()) return;
    if (typeof Notification === "undefined" || Notification.permission !== "granted") {
      return;
    }

    const token = localStorage.getItem(STORAGE_KEYS.AUTH_TOKEN);
    if (token) {
      void registerPushNotifications(token);
    }

    const unsubscribe = subscribeForegroundMessages(({ title, body, url }) => {
      if (pathname?.startsWith("/chat")) return;
      toast.info(title, {
        description: body,
        action: {
          label: "Open Chat",
          onClick: () => router.push(url || "/chat"),
        },
      });
    });

    return () => unsubscribe();
  }, [isAuthenticated, pathname, router]);

  return <>{children}</>;
}
