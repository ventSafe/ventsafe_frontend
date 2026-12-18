"use client";

import { useState } from "react";
import { AppLayout } from "@/components/layout/AppLayout";
import { useAuth } from "@/hooks/useAuth";
import {
  ShieldCheck,
  GraduationCap,
  User,
  Bell,
  Lock,
  LogOut,
  Trash2,
  AlertTriangle,
} from "lucide-react";

const SECTION = "border border-ventsafe-border rounded-ventsafe-md bg-ventsafe-card overflow-hidden mb-4";
const ROW = "flex items-center justify-between px-5 py-4 border-b border-ventsafe-border/40 last:border-0";

export default function SettingsPage() {
  const { user, anonymousName, logoutAll, deleteAccount } = useAuth();
  const role = user?.role ?? "student";
  const isCounsellor = role === "counselor";

  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [loggingOutAll, setLoggingOutAll] = useState(false);
  const [logoutAllError, setLogoutAllError] = useState<string | null>(null);

  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deletePhrase, setDeletePhrase] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

        {/* Notifications — placeholder */}
        <div className={SECTION}>
          <div className="px-5 py-3 border-b border-ventsafe-border/40 bg-ventsafe-muted/20">
            <p className="text-xs font-bold text-ventsafe-foreground/50 uppercase tracking-wider">
              Notifications
            </p>
          </div>
          <div className={ROW}>
            <div className="flex items-center gap-2.5 text-sm text-ventsafe-foreground">
              <Bell size={15} className="text-ventsafe-foreground/40" />
              Push notifications
            </div>
            <span className="text-xs text-ventsafe-foreground/30 italic">Coming soon</span>
          </div>
        </div>

        {/* Security & Sessions */}
        <div className={SECTION}>
          <div className="px-5 py-3 border-b border-ventsafe-border/40 bg-ventsafe-muted/20">
            <p className="text-xs font-bold text-ventsafe-foreground/50 uppercase tracking-wider">
              Security &amp; Sessions
            </p>
          </div>

          <div className="px-5 py-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-medium text-ventsafe-foreground">
                  <LogOut size={15} className="text-ventsafe-foreground/50" />
                  Log out from all devices
                </div>
                <p className="text-xs text-ventsafe-foreground/50 mt-1">
                  Revokes all active sessions and refresh tokens everywhere. You will need your key pair or PIN to sign back in.
                </p>
              </div>
              {!confirmLogoutAll && (
                <button
                  type="button"
                  onClick={() => {
                    setConfirmLogoutAll(true);
                    setLogoutAllError(null);
                  }}
                  className="shrink-0 px-3 py-1.5 text-xs font-medium rounded-ventsafe-sm border border-ventsafe-border text-ventsafe-foreground hover:bg-ventsafe-muted transition-colors"
                >
                  Log out all
                </button>
              )}
            </div>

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
    </AppLayout>
  );
}
