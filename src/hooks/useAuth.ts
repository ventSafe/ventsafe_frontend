import { useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/useAuthStore";
import {
  logout as logoutApi,
  logoutAllDevices as logoutAllApi,
  revokeDeviceSession as revokeDeviceApi,
  deleteMyAccount as deleteAccountApi,
} from "@/lib/auth";
import { STORAGE_KEYS } from "@/config/constants";

// ─── Safe localStorage helper ─────────────────────────────────────────────────

function safeLS(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// ─── useAuth hook ─────────────────────────────────────────────────────────────

export function useAuth() {
  const router = useRouter();
  const {
    user,
    isAuthenticated,
    isLoading,
    isInitialized,
    setUser,
    clearAuth,
  } = useAuthStore();

  // Gender — from Zustand user object first, then localStorage fallbacks
  const gender = (user?.gender ??
    safeLS(STORAGE_KEYS.GENDER) ??
    safeLS("ventsafe-signup-gender") ??
    safeLS("ventsafe-counsellor-gender") ??
    "male") as "male" | "female";

  // Anonymous name — from Zustand user object first (set by /auth/me), then localStorage
  const anonymousName =
    user?.anonymousName ??
    safeLS("ventsafe-anon-name") ??
    safeLS("ventsafe-counsellor-anon-name") ??
    "Anonymous";

  // Auth token — only available in browser; empty string on server
  const token = safeLS(STORAGE_KEYS.AUTH_TOKEN) ?? "";

  // ── Logout ──────────────────────────────────────────────────────────────────

  const logout = useCallback(async () => {
    // Save current page so the login page can redirect back after re-login
    if (typeof window !== "undefined") {
      const currentPath = window.location.pathname;
      const SKIP = ["/login", "/login/counsellor", "/signup", "/signup/counsellor", "/welcome", "/"];
      if (!SKIP.some((p) => currentPath.startsWith(p))) {
        localStorage.setItem("ventsafe-redirect-after-login", currentPath);
      }
    }

    try {
      await logoutApi();
    } catch {
      // API call failed — still proceed with local logout
    }

    clearAuth();

    // Full page reload so AuthProvider re-runs checkAuth from a clean state
    window.location.href = "/login";
  }, [clearAuth]);

  const logoutAll = useCallback(async () => {
    const res = await logoutAllApi();
    if (!res.success) {
      return {
        success: false,
        error: res.error || res.message || "Failed to log out from all devices.",
      };
    }

    if (typeof window !== "undefined") {
      localStorage.removeItem("ventsafe-redirect-after-login");
    }

    clearAuth();
    window.location.href = "/login";
    return { success: true };
  }, [clearAuth]);

  const logoutDevice = useCallback(async (sessionId: string) => {
    const res = await revokeDeviceApi(sessionId);
    if (!res.success) {
      return {
        success: false,
        revokedCurrentSession: false,
        error: res.error || res.message || "Failed to log out from device.",
      };
    }

    const revokedCurrent = !!res.data?.revokedCurrentSession;
    if (revokedCurrent) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("ventsafe-redirect-after-login");
      }
      clearAuth();
      window.location.href = "/login";
    }

    return { success: true, revokedCurrentSession: revokedCurrent };
  }, [clearAuth]);

  const deleteAccount = useCallback(async () => {
    const currentRole = user?.role;
    const res = await deleteAccountApi();
    if (!res.success) {
      return {
        success: false,
        error: res.error || res.message || "Failed to delete account.",
      };
    }

    clearAuth();
    if (typeof window !== "undefined") {
      localStorage.removeItem("ventsafe-redirect-after-login");
      if (currentRole === "counselor" || currentRole === "counsellor_pending") {
        localStorage.removeItem("ventsafe-counsellor-public-key");
      } else {
        localStorage.removeItem("ventsafe-signup-public-key");
      }
    }

    window.location.href = "/welcome";
    return { success: true };
  }, [clearAuth, user?.role]);

  return {
    user,
    isAuthenticated,
    isLoading,
    isInitialized,
    gender,
    anonymousName,
    token,
    logout,
    logoutAll,
    logoutDevice,
    deleteAccount,
    setUser,
  };
}
