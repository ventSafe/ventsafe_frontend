"use client";

import { useState, useRef, useEffect } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { ForgotPinModal } from "@/components/shared/ForgotPinModal";
import { useAuth } from "@/hooks/useAuth";
import { ActiveSession, getActiveSessions } from "@/lib/auth";
import { getStoredKeysForRole } from "@/lib/blockchain/keys";
import {
  fetchBackendPushStatus,
  isFirebaseWebConfigured,
  isPushOptedIn,
  isPushSupportedInBrowser,
  registerPushNotifications,
  unregisterPushNotifications,
} from "@/lib/firebase/messaging";
import {
  ShieldCheck,
  GraduationCap,
  User,
  Bell,
  Lock,
  KeyRound,
  LogOut,
  Trash2,
  AlertTriangle,
  ChevronDown,
  Monitor,
  Smartphone,
  X,
} from "lucide-react";

const SECTION = "border border-ventsafe-border rounded-ventsafe-md bg-ventsafe-card overflow-hidden mb-4";
const ROW = "flex items-center justify-between px-5 py-4 border-b border-ventsafe-border/40 last:border-0";

export default function SettingsPage() {
  const { user, anonymousName, token, logoutAll, logoutDevice, deleteAccount } = useAuth();
  const role = user?.role ?? "student";
  const isCounsellor = role === "counselor" || role === "counsellor_pending";
  const keyRole: "student" | "counselor" = isCounsellor ? "counselor" : "student";

  const [pushSupported, setPushSupported] = useState(false);
  const [firebaseConfigured, setFirebaseConfigured] = useState(true);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [pushStatusText, setPushStatusText] = useState<string | null>(null);
  const [pushError, setPushError] = useState<string | null>(null);
  const [registeredDeviceCount, setRegisteredDeviceCount] = useState<number>(0);

  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [hasLocalEncryptedKey, setHasLocalEncryptedKey] = useState(false);
  const [pinUpdatedNotice, setPinUpdatedNotice] = useState<string | null>(null);

  const [logoutMenuOpen, setLogoutMenuOpen] = useState(false);
  const logoutMenuRef = useRef<HTMLDivElement>(null);

  const [showDevices, setShowDevices] = useState(false);
  const [sessions, setSessions] = useState<ActiveSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [deviceNotice, setDeviceNotice] = useState<string | null>(null);

  const [selectedSession, setSelectedSession] = useState<ActiveSession | null>(null);
  const [loggingOutDevice, setLoggingOutDevice] = useState(false);
  const [deviceModalError, setDeviceModalError] = useState<string | null>(null);

  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [logoutAllError, setLogoutAllError] = useState<string | null>(null);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        logoutMenuRef.current &&
        !logoutMenuRef.current.contains(event.target as Node)
      ) {
        setLogoutMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    const supported = isPushSupportedInBrowser();
    const configured = isFirebaseWebConfigured();
    setPushSupported(supported);
    setFirebaseConfigured(configured);

    const granted =
      typeof Notification !== "undefined" && Notification.permission === "granted";
    setPushEnabled(isPushOptedIn() && granted && configured);

    if (token) {
      void fetchBackendPushStatus(token).then((status) => {
        if (status) {
          setRegisteredDeviceCount(status.registeredDevices);
        }
      });
    }
  }, [token]);

  const handleTogglePush = async () => {
    if (!token) return;
    setPushBusy(true);
    setPushError(null);
    setPushStatusText(null);

    if (pushEnabled) {
      const res = await unregisterPushNotifications(token, false);
      setPushBusy(false);
      if (res.success) {
        setPushEnabled(false);
        setRegisteredDeviceCount((c) => Math.max(0, c - 1));
        setPushStatusText("Push notifications disabled for this device.");
      } else {
        setPushError(res.error || "Could not disable push notifications.");
      }
      return;
    }

    const res = await registerPushNotifications(token);
    setPushBusy(false);
    if (res.success) {
      setPushEnabled(true);
      setRegisteredDeviceCount((c) => Math.max(1, c));
      setPushStatusText("Push notifications active for offline messages.");
    } else {
      setPushError(res.error || "Could not enable push notifications.");
    }
  };

  const loadActiveSessions = async () => {
    setLoadingSessions(true);
    setSessionsError(null);
    const res = await getActiveSessions();
    setLoadingSessions(false);
    if (res.success && res.data?.sessions) {
      setSessions(res.data.sessions);
    } else {
      setSessionsError(res.error ?? res.message ?? "Could not load active devices.");
    }
  };

  const handleOpenDevicePicker = () => {
    setLogoutMenuOpen(false);
    setConfirmLogoutAll(false);
    setShowDevices(true);
    setDeviceNotice(null);
    void loadActiveSessions();
  };

  const handleConfirmLogoutSingleDevice = async () => {
    if (!selectedSession) return;
    setLoggingOutDevice(true);
    setDeviceModalError(null);
    const res = await logoutDevice(selectedSession.id);
    if (!res.success) {
      setDeviceModalError(res.error ?? "Failed to log out from this device.");
      setLoggingOutDevice(false);
      return;
    }
    if (!res.revokedCurrentSession) {
      const removedLabel = selectedSession.deviceLabel;
      setSessions((prev) => prev.filter((s) => s.id !== selectedSession.id));
      setSelectedSession(null);
      setLoggingOutDevice(false);
      setDeviceNotice(`Logged out from ${removedLabel}.`);
    }
  };

  const handleLogoutAll = async () => {
    setLoggingOutAll(true);
    setLogoutAllError(null);
    const res = await logoutAll();
    if (!res.success) {
      setLogoutAllError(res.error ?? "Failed to log out from all devices.");
      setLoggingOutAll(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deletePhrase.trim() !== "DELETE") return;
    setDeletingAccount(true);
    setDeleteError(null);
    const res = await deleteAccount();
    if (!res.success) {
      setDeleteError(res.error ?? "Failed to delete account.");
      setDeletingAccount(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-xl mx-auto px-4 sm:px-6 py-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-ventsafe-foreground">Settings</h1>
          <p className="text-sm text-ventsafe-foreground/50 mt-1">
            Manage your VentSafe account preferences.
          </p>
        </div>

        {/* Profile */}
        <div className={SECTION}>
          <div className="flex items-center gap-3 px-5 py-4 bg-ventsafe-muted/30 border-b border-ventsafe-border/40">
            <div className="w-12 h-12 rounded-full bg-ventsafe-foreground text-ventsafe-background flex items-center justify-center text-lg font-bold shrink-0">
              {(anonymousName || "A").charAt(0).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-semibold text-ventsafe-foreground">
                {anonymousName}
              </p>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold mt-0.5 ${
                  isCounsellor
                    ? "bg-ventsafe-navy text-white"
                    : "bg-ventsafe-muted text-ventsafe-navy"
                }`}
              >
                {isCounsellor ? (
                  <><ShieldCheck size={9} /> Counsellor</>
                ) : (
                  <><GraduationCap size={9} /> Student</>
                )}
              </span>
            </div>
          </div>

          <div className={ROW}>
            <div className="flex items-center gap-2.5 text-sm text-ventsafe-foreground">
              <User size={15} className="text-ventsafe-foreground/40" />
              Anonymous name
            </div>
            <span className="text-sm text-ventsafe-foreground/50 truncate max-w-[160px]">
              {anonymousName}
            </span>
          </div>

          <div className={ROW}>
            <div className="flex items-center gap-2.5 text-sm text-ventsafe-foreground">
              <ShieldCheck size={15} className="text-ventsafe-foreground/40" />
              Account role
            </div>
            <span className="text-sm text-ventsafe-foreground/50 capitalize">
              {isCounsellor ? "Counsellor" : "Student"}
            </span>
          </div>
        </div>

        {/* Notifications */}
        <div className={SECTION}>
          <div className="px-5 py-3 border-b border-ventsafe-border/40 bg-ventsafe-muted/20">
            <p className="text-xs font-bold text-ventsafe-foreground/50 uppercase tracking-wider">
              Notifications
            </p>
          </div>
          <div className="px-5 py-4 space-y-2">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2.5 text-sm font-medium text-ventsafe-foreground">
                  <Bell size={15} className="text-ventsafe-foreground/50" />
                  Push notifications
                </div>
                <p className="text-xs text-ventsafe-foreground/50 mt-1">
                  Receive private alerts when someone sends you an encrypted message while you are offline.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="text-[11px] font-medium text-ventsafe-foreground/60">
                  {pushEnabled ? "On" : "Off"}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={pushEnabled}
                  aria-label="Toggle push notifications"
                  disabled={pushBusy || !pushSupported}
                  onClick={() => void handleTogglePush()}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full p-0.5 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ventsafe-navy/50 focus-visible:ring-offset-2 disabled:opacity-50 ${
                    pushEnabled
                      ? "bg-emerald-600"
                      : "bg-slate-300 dark:bg-slate-700"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 rounded-full bg-white border border-slate-300/80 shadow-sm transition-transform ${
                      pushEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            </div>

            {!firebaseConfigured && (
              <p className="text-[11px] text-amber-600">
                Web push keys (NEXT_PUBLIC_FIREBASE_API_KEY, PROJECT_ID, MESSAGING_SENDER_ID, APP_ID, VAPID_KEY) must be set in .env.local to activate browser tokens.
              </p>
            )}

            {registeredDeviceCount > 0 && (
              <p className="text-[11px] text-ventsafe-foreground/50">
                {registeredDeviceCount} device{registeredDeviceCount === 1 ? "" : "s"} registered for offline alerts.
              </p>
            )}

            {pushStatusText && (
              <p className="text-xs text-emerald-600">{pushStatusText}</p>
            )}
            {pushError && (
              <p className="text-xs text-red-500">{pushError}</p>
            )}
          </div>
        </div>

        {/* Security & Sessions */}
        <div className="border border-ventsafe-border rounded-ventsafe-md bg-ventsafe-card mb-4">
          <div className="px-5 py-3 border-b border-ventsafe-border/40 bg-ventsafe-muted/20 rounded-t-ventsafe-md">
            <p className="text-xs font-bold text-ventsafe-foreground/50 uppercase tracking-wider">
              Security &amp; Sessions
            </p>
          </div>

          <div className="px-5 py-4 border-b border-ventsafe-border/40">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-ventsafe-foreground">
                  <KeyRound size={15} className="text-ventsafe-foreground/50" />
                  Security PIN
                </div>
                <p className="text-xs text-ventsafe-foreground/50 mt-1">
                  Change your 4-digit unlock PIN on this device or recover it with your saved key pair.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const stored = getStoredKeysForRole(keyRole);
                  setHasLocalEncryptedKey(!!stored.encryptedPrivateKey);
                  setPinUpdatedNotice(null);
                  setPinModalOpen(true);
                }}
                className="shrink-0 px-3 py-1.5 text-xs font-medium rounded-ventsafe-sm border border-ventsafe-border text-ventsafe-foreground hover:bg-ventsafe-muted transition-colors"
              >
                Change PIN
              </button>
            </div>
            {pinUpdatedNotice && (
              <p className="text-xs text-emerald-600 mt-2">{pinUpdatedNotice}</p>
            )}
          </div>

          <div className="px-5 py-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-ventsafe-foreground">
                  <LogOut size={15} className="text-ventsafe-foreground/50" />
                  Device sessions
                </div>
                <p className="text-xs text-ventsafe-foreground/50 mt-1">
                  Log out from a specific logged-in device or revoke all active sessions everywhere.
                </p>
              </div>

              <div className="relative shrink-0" ref={logoutMenuRef}>
                <button
                  type="button"
                  onClick={() => setLogoutMenuOpen((open) => !open)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-ventsafe-sm border border-ventsafe-border text-ventsafe-foreground hover:bg-ventsafe-muted transition-colors"
                >
                  Log out options
                  <ChevronDown
                    size={13}
                    className={`transition-transform ${logoutMenuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {logoutMenuOpen && (
                  <div className="absolute right-0 top-full mt-1.5 w-60 bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-md shadow-lg z-30 overflow-hidden">
                    <button
                      type="button"
                      onClick={handleOpenDevicePicker}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs text-ventsafe-foreground hover:bg-ventsafe-muted transition-colors border-b border-ventsafe-border/40"
                    >
                      <Monitor size={14} className="text-ventsafe-navy shrink-0" />
                      <span>Log out from a particular device</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setLogoutMenuOpen(false);
                        setShowDevices(false);
                        setConfirmLogoutAll(true);
                        setLogoutAllError(null);
                      }}
                      className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left text-xs text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <LogOut size={14} className="shrink-0" />
                      <span>Log out from all devices</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Active devices picker */}
            {showDevices && (
              <div className="mt-4 pt-3 border-t border-ventsafe-border/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-ventsafe-foreground">
                    Logged-in devices
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowDevices(false)}
                    className="text-[11px] text-ventsafe-foreground/50 hover:text-ventsafe-foreground"
                  >
                    Hide
                  </button>
                </div>

                {loadingSessions ? (
                  <p className="text-xs text-ventsafe-foreground/50 py-2">
                    Loading active devices...
                  </p>
                ) : sessionsError ? (
                  <p className="text-xs text-red-500 py-1">{sessionsError}</p>
                ) : sessions.length === 0 ? (
                  <p className="text-xs text-ventsafe-foreground/50 py-2">
                    No active device sessions found.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {sessions.map((session) => {
                      const isMobile =
                        session.userAgent?.includes("Mobile") ||
                        session.userAgent?.includes("Android") ||
                        session.userAgent?.includes("iPhone");
                      return (
                        <button
                          key={session.id}
                          type="button"
                          onClick={() => {
                            setSelectedSession(session);
                            setDeviceModalError(null);
                          }}
                          className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-ventsafe-sm border border-ventsafe-border/70 hover:border-ventsafe-navy/60 hover:bg-ventsafe-muted/40 transition-colors text-left"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-ventsafe-muted flex items-center justify-center shrink-0">
                              {isMobile ? (
                                <Smartphone size={15} className="text-ventsafe-navy" />
                              ) : (
                                <Monitor size={15} className="text-ventsafe-navy" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-ventsafe-foreground truncate">
                                  {session.deviceLabel}
                                </span>
                                {session.isCurrent && (
                                  <span className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    This device
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-ventsafe-foreground/50 truncate mt-0.5">
                                {session.ipAddress ? `IP ${session.ipAddress} · ` : ""}
                                Signed in {new Date(session.createdAt).toLocaleString()}
                              </p>
                            </div>
                          </div>
                          <span className="text-[11px] font-medium text-red-600 shrink-0">
                            Log out
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {deviceNotice && (
                  <p className="text-xs text-emerald-600">{deviceNotice}</p>
                )}

                <div className="pt-1 flex items-center justify-between border-t border-ventsafe-border/30">
                  <span className="text-[11px] text-ventsafe-foreground/50">
                    Want to sign out everywhere instead?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmLogoutAll(true);
                      setLogoutAllError(null);
                    }}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Log out from all devices
                  </button>
                </div>
              </div>
            )}

            {confirmLogoutAll && (
              <div className="mt-3 pt-3 border-t border-ventsafe-border/40 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-ventsafe-foreground/70">
                  End all active sessions on every device?
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={loggingOutAll}
                    onClick={() => setConfirmLogoutAll(false)}
                    className="px-3 py-1.5 text-xs rounded-ventsafe-sm border border-ventsafe-border text-ventsafe-foreground hover:bg-ventsafe-muted disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={loggingOutAll}
                    onClick={() => void handleLogoutAll()}
                    className="px-3 py-1.5 text-xs font-medium rounded-ventsafe-sm bg-ventsafe-navy text-white hover:opacity-90 disabled:opacity-50"
                  >
                    {loggingOutAll ? "Logging out..." : "Confirm log out all"}
                  </button>
                </div>
              </div>
            )}

            {logoutAllError && (
              <p className="text-xs text-red-500 mt-2">{logoutAllError}</p>
            )}
          </div>
        </div>

        {/* Danger Zone */}
        <div className="border border-red-200 rounded-ventsafe-md bg-ventsafe-card overflow-hidden mb-4">
          <div className="px-5 py-3 border-b border-red-200/70 bg-red-50/50 flex items-center gap-2">
            <AlertTriangle size={13} className="text-red-500" />
            <p className="text-xs font-bold text-red-600 uppercase tracking-wider">
              Danger Zone
            </p>
          </div>

          <div className="px-5 py-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-ventsafe-foreground">
                  <Trash2 size={15} className="text-red-500" />
                  Delete account permanently
                </div>
                <p className="text-xs text-ventsafe-foreground/50 mt-1">
                  Permanently erase your anonymous identity, posts, comments, mood logs, and chat history. This action cannot be undone.
                </p>
              </div>
              {!confirmDeleteOpen && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDeleteOpen(true);
                    setDeleteError(null);
                    setDeletePhrase("");
                  }}
                  className="shrink-0 px-3 py-1.5 text-xs font-medium rounded-ventsafe-sm bg-red-500 text-white hover:bg-red-600 transition-colors"
                >
                  Delete account
                </button>
              )}
            </div>

            {confirmDeleteOpen && (
              <div className="mt-3 pt-3 border-t border-red-200/60 space-y-2.5">
                <p className="text-xs text-ventsafe-foreground/70">
                  Type <span className="font-mono font-semibold text-red-600">DELETE</span> to permanently delete your account:
                </p>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={deletePhrase}
                    onChange={(e) => setDeletePhrase(e.target.value)}
                    placeholder="Type DELETE to confirm"
                    className="flex-1 border border-ventsafe-border rounded-ventsafe-sm px-3 py-1.5 text-xs focus:outline-none focus:border-red-500"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={deletingAccount}
                      onClick={() => {
                        setConfirmDeleteOpen(false);
                        setDeletePhrase("");
                        setDeleteError(null);
                      }}
                      className="px-3 py-1.5 text-xs rounded-ventsafe-sm border border-ventsafe-border text-ventsafe-foreground hover:bg-ventsafe-muted disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={deletingAccount || deletePhrase.trim() !== "DELETE"}
                      onClick={() => void handleDeleteAccount()}
                      className="px-3 py-1.5 text-xs font-medium rounded-ventsafe-sm bg-red-600 text-white hover:bg-red-700 disabled:opacity-40"
                    >
                      {deletingAccount ? "Deleting..." : "Delete forever"}
                    </button>
                  </div>
                </div>
                {deleteError && (
                  <p className="text-xs text-red-500">{deleteError}</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Privacy */}
        <div className={SECTION}>
          <div className="px-5 py-3 border-b border-ventsafe-border/40 bg-ventsafe-muted/20">
            <p className="text-xs font-bold text-ventsafe-foreground/50 uppercase tracking-wider">
              Privacy
            </p>
          </div>
          <div className={ROW}>
            <div className="flex items-center gap-2.5 text-sm text-ventsafe-foreground">
              <Lock size={15} className="text-ventsafe-foreground/40" />
              Zero-knowledge encryption
            </div>
            <span className="text-xs text-ventsafe-navy font-medium">Active</span>
          </div>
        </div>

        <p className="text-center text-xs text-ventsafe-foreground/30 pt-2">
          VentSafe — your safe space, always anonymous.
        </p>
      </div>

      {/* Confirm single-device logout modal */}
      {selectedSession && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs px-4">
          <div className="w-full max-w-sm bg-ventsafe-card border border-ventsafe-border rounded-ventsafe-lg shadow-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                  <LogOut size={16} className="text-red-600" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-ventsafe-foreground">
                    Log out from this device?
                  </h2>
                  <p className="text-xs text-ventsafe-foreground/50">
                    {selectedSession.deviceLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={loggingOutDevice}
                onClick={() => setSelectedSession(null)}
                className="text-ventsafe-foreground/40 hover:text-ventsafe-foreground p-1"
              >
                <X size={15} />
              </button>
            </div>

            <div className="rounded-ventsafe-sm bg-ventsafe-muted/40 border border-ventsafe-border/50 px-3.5 py-2.5 text-xs space-y-1">
              <p className="text-ventsafe-foreground font-medium">
                {selectedSession.isCurrent
                  ? "This is your current device. Logging out will sign you out immediately."
                  : "That device will be signed out and will need to unlock again with keys or PIN."}
              </p>
              {selectedSession.ipAddress && (
                <p className="text-ventsafe-foreground/50">
                  IP: {selectedSession.ipAddress}
                </p>
              )}
              <p className="text-ventsafe-foreground/50">
                Signed in: {new Date(selectedSession.createdAt).toLocaleString()}
              </p>
            </div>

            {deviceModalError && (
              <p className="text-xs text-red-500">{deviceModalError}</p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={loggingOutDevice}
                onClick={() => setSelectedSession(null)}
                className="px-3.5 py-2 text-xs rounded-ventsafe-sm border border-ventsafe-border text-ventsafe-foreground hover:bg-ventsafe-muted disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={loggingOutDevice}
                onClick={() => void handleConfirmLogoutSingleDevice()}
                className="px-3.5 py-2 text-xs font-medium rounded-ventsafe-sm bg-red-600 text-white hover:bg-red-700 disabled:opacity-50"
              >
                {loggingOutDevice ? "Logging out..." : "Log out device"}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Change / Recover PIN Modal */}
      <ForgotPinModal
        isOpen={pinModalOpen}
        role={keyRole}
        mode={hasLocalEncryptedKey ? "change" : "recover"}
        defaultPublicKey={user?.publicKey ?? ""}
        onClose={() => setPinModalOpen(false)}
        onRecovered={() => {
          setPinModalOpen(false);
          setPinUpdatedNotice(
            "Your 4-digit PIN has been updated on this device.",
          );
        }}
      />
    </AppLayout>
  );
}
