"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { useChatStore, type MessageStatus } from "@/store/chatStore";
import { initializeSocket, getSocket } from "@/lib/socket";
import { GradientOrb } from "@/components/shared/GradientOrb";
import {
  Users, FileText, Lock, X, CheckCircle, ArrowLeft, Send,
  Settings, BarChart3, Megaphone, Info, ChevronRight, ChevronDown,
  ShieldCheck, Loader2, Archive, RotateCcw, Flag, Search
} from "lucide-react";
import { encryptMessage, decryptMessage, encryptSelfNote, decryptSelfNote } from "@/lib/crypto/e2ee";
import { decryptPrivateKey } from "@/lib/blockchain/keys";
import { API_BASE_URL } from "@/config/constants";
import { useVaultStore } from "@/store/useVaultStore";
import {
  resolvePersistedMessageStatus,
  withDateDividers,
  ChatTickIcon,
  formatChatDateLabel,
  useMarkSessionRead,
  useTypingEmitter,
  ReportSessionModal,
  submitSessionReport,
  ChatOptionsMenu,
  ChatPrivacyInfoModal,
  ChatSearchBar,
} from "@/components/chat/chatHelpers";

// ─── Types ────────────────────────────────────────────────────────────────────

interface FollowerInsights {
  total_followers: number;
  online_followers: number;
}

// ─── Modal Components ─────────────────────────────────────────────────────────

function VaultModal({
  title = "Unlock Clinical Suite",
  subtitle,
  buttonLabel = "Unlock Workspace",
  onUnlock,
  onClose,
}: {
  title?: string;
  subtitle?: string;
  buttonLabel?: string;
  onUnlock: (key: string) => void;
  onClose: () => void;
}) {
  const [pin, setPin] = useState(["", "", "", ""]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const refs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)];

  const handleDigit = (i: number, val: string) => {
    if (!val) { const next = [...pin]; next[i] = ""; setPin(next); return; }
    const digits = val.replace(/\D/g, "");
    if (!digits) return;
    const next = [...pin];
    if (digits.length > 1) {
      for (let j = 0; j < digits.length && i + j < 4; j++) next[i + j] = digits[j];
      setPin(next); refs[Math.min(i + digits.length, 3)].current?.focus(); return;
    }
    next[i] = digits.slice(-1);
    setPin(next);
    if (i < 3) refs[i + 1].current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent, i: number) => {
    if (e.key === "Backspace" && !pin[i] && i > 0) refs[i - 1].current?.focus();
  };

  const handleUnlock = async () => {
    const pinStr = pin.join("");
    if (pinStr.length < 4) { setError("Enter all 4 digits."); return; }
    setError(""); setLoading(true);
    try {
      const encKey = localStorage.getItem("ventsafe-counsellor-encrypted-key") ||
        localStorage.getItem("ventsafe-encrypted-private-key");
      if (!encKey) throw new Error("No encrypted key found. Log out and log back in.");
      const privKey = await decryptPrivateKey(encKey, pinStr);
      onUnlock(privKey);
    } catch {
      setError("Wrong PIN. This is the 4-digit PIN you created during registration.");
      setPin(["", "", "", ""]);
      setTimeout(() => refs[0].current?.focus(), 50);
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.9, y: 20 }}
        className="relative bg-ventsafe-card border border-ventsafe-border rounded-2xl p-8 w-full max-w-sm shadow-2xl"
      >
        <button onClick={onClose} className="absolute top-4 right-4 text-ventsafe-foreground/50 hover:text-ventsafe-foreground transition-colors">
          <X size={20} />
        </button>
        <div className="flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-indigo-50 border border-indigo-100 flex items-center justify-center">
            <ShieldCheck size={24} className="text-indigo-600" />
          </div>
          <div className="text-center">
            <h2 className="text-xl font-bold text-ventsafe-foreground mb-1">{title}</h2>
            <p className="text-sm text-ventsafe-foreground/65 leading-relaxed">
              {subtitle ? (
                subtitle
              ) : (
                <>
                  Enter your <span className="text-indigo-600 font-semibold">4-digit registration PIN</span> to
                  access sensitive chat data and private observations.
                </>
              )}
            </p>
          </div>
          <div className="flex gap-3">
            {pin.map((d, i) => (
              <input
                key={i}
                ref={refs[i]}
                type="password"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleDigit(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(e, i)}
                className="w-12 h-12 text-center text-2xl font-bold bg-ventsafe-muted border border-ventsafe-border rounded-lg text-ventsafe-foreground focus:outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-50 transition-all"
              />
            ))}
          </div>
          {error && (
            <p className="text-red-500 text-xs text-center bg-red-50 border border-red-100 rounded-lg px-4 py-2 w-full">
              {error}
            </p>
          )}
          <button
            onClick={handleUnlock}
            disabled={loading || pin.join("").length < 4}
            className="w-full bg-slate-900 hover:bg-slate-800 disabled:bg-slate-200 disabled:text-slate-400 text-white font-semibold py-3 rounded-xl transition-all shadow-lg active:scale-[0.98]"
          >
            {loading ? <Loader2 className="animate-spin mx-auto" size={20} /> : buttonLabel}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

function InsightsModal({ insights, onClose }: { insights: FollowerInsights | null, onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }}
        className="bg-ventsafe-card rounded-2xl p-6 w-full max-w-sm shadow-2xl border border-ventsafe-border"
      >
        <div className="flex justify-between items-center mb-6">
          <h3 className="font-bold text-ventsafe-foreground flex items-center gap-2">
            <BarChart3 size={18} className="text-indigo-600" />
            Follower Insights
          </h3>
          <button onClick={onClose} className="text-ventsafe-foreground/50 hover:text-ventsafe-foreground"><X size={20} /></button>
        </div>

        {!insights ? (
          <div className="flex justify-center p-8"><Loader2 className="animate-spin text-indigo-600" /></div>
        ) : (
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 bg-ventsafe-muted rounded-xl border border-ventsafe-border">
              <p className="text-xs text-ventsafe-foreground/65 font-medium uppercase mb-1">Total Followers</p>
              <p className="text-3xl font-black text-ventsafe-foreground">{insights.total_followers}</p>
            </div>
            <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-100">
              <p className="text-xs text-emerald-700 font-medium uppercase mb-1">Online Now</p>
              <p className="text-3xl font-black text-emerald-700">{insights.online_followers}</p>
            </div>
          </div>
        )}
        <p className="text-[10px] text-ventsafe-foreground/60 mt-6 text-center leading-relaxed">
          Follower insights are aggregated and anonymized. You cannot see individual student identities unless they initiate a chat.
        </p>
      </motion.div>
    </motion.div>
  );
}

function BroadcastModal({ onClose, onSend }: { onClose: () => void, onSend: (text: string) => void }) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
        className="bg-ventsafe-card rounded-2xl p-6 w-full max-w-md shadow-2xl border border-ventsafe-border"
      >
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-ventsafe-foreground flex items-center gap-2">
            <Megaphone size={18} className="text-amber-500" />
            Broadcast professional Tip
          </h3>
          <button onClick={onClose} className="text-ventsafe-foreground/50 hover:text-ventsafe-foreground"><X size={20} /></button>
        </div>
        <p className="text-xs text-ventsafe-foreground/65 mb-4">
          Broadcasts are sent to all your followers' feeds as a "Professional Tip".
          This is a great way to share inspiration or mental health strategies.
        </p>
        <textarea
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Remember to take deep breaths during exam week..."
          className="w-full h-32 bg-ventsafe-muted border border-ventsafe-border rounded-xl p-4 text-sm focus:outline-none focus:border-amber-400 focus:ring-4 focus:ring-amber-50"
        />
        <div className="mt-4 flex gap-3">
          <button onClick={onClose} className="flex-1 px-4 py-2 text-sm font-medium text-ventsafe-foreground/70">Cancel</button>
          <button
            disabled={!text.trim() || sending}
            onClick={async () => {
              setSending(true);
              await onSend(text);
              setSending(false);
              onClose();
            }}
            className="flex-[2] bg-amber-500 hover:bg-amber-600 disabled:bg-slate-200 text-white font-bold py-2.5 rounded-xl transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2"
          >
            {sending ? <Loader2 className="animate-spin" size={16} /> : <><Send size={16} /> Broadcast Now</>}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}

interface SavedNoteEntry {
  id: string;
  student_id: string;
  encrypted_note: string;
  created_at: string;
  updated_at: string;
  student_name: string;
  student_online: boolean;
  session_id: string | null;
  session_status: "active" | "archived" | "blocked" | null;
  decryptedText?: string;
  decryptError?: boolean;
}

function SavedNotesModal({
  token,
  unlockedPrivKey,
  onRequestUnlock,
  onOpenSession,
  onClose,
}: {
  token: string | null;
  unlockedPrivKey: string | null;
  onRequestUnlock: () => void;
  onOpenSession: (note: SavedNoteEntry) => void;
  onClose: () => void;
}) {
  const [notes, setNotes] = useState<SavedNoteEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`${API_BASE_URL}/chat/notes`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then(async (data) => {
        if (cancelled) return;
        const rows: SavedNoteEntry[] = data.notes || [];
        if (!unlockedPrivKey) {
          setNotes(rows);
          return;
        }
        const decryptedRows = await Promise.all(
          rows.map(async (row) => {
            try {
              const decryptedText = await decryptSelfNote(row.encrypted_note, unlockedPrivKey);
              return { ...row, decryptedText };
            } catch {
              return { ...row, decryptError: true };
            }
          })
        );
        if (!cancelled) setNotes(decryptedRows);
      })
      .catch(() => {
        if (!cancelled) setError("Could not load saved clinical notes.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token, unlockedPrivKey]);

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
    >
      <motion.div
        initial={{ scale: 0.95, y: 16 }} animate={{ scale: 1, y: 0 }} exit={{ scale: 0.95, y: 16 }}
        className="bg-ventsafe-card rounded-2xl w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl border border-ventsafe-border overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-ventsafe-border flex items-center justify-between bg-ventsafe-muted/30">
          <div>
            <h3 className="font-bold text-ventsafe-foreground flex items-center gap-2 text-base">
              <FileText size={18} className="text-indigo-600" />
              Saved Clinical Notes Vault
            </h3>
            <p className="text-xs text-ventsafe-foreground/60 mt-0.5">
              Access your encrypted client notes anytime, including for closed cases.
            </p>
          </div>
          <button onClick={onClose} className="text-ventsafe-foreground/60 hover:text-ventsafe-foreground p-1 cursor-pointer">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto clinic-scroll p-6 space-y-4">
          {!unlockedPrivKey && (
            <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Lock size={18} className="text-indigo-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-indigo-950">Vault is locked</p>
                  <p className="text-xs text-indigo-800/80">
                    Enter your 4-digit registration PIN to decrypt and read your saved clinical notes.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onRequestUnlock}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                Enter PIN
              </button>
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="animate-spin text-indigo-600" size={24} />
            </div>
          ) : error ? (
            <p className="text-sm text-red-500 text-center py-8">{error}</p>
          ) : notes.length === 0 ? (
            <div className="text-center py-12">
              <FileText size={40} className="text-ventsafe-foreground/25 mx-auto mb-3" />
              <p className="text-sm font-semibold text-ventsafe-foreground/80">No saved clinical notes yet</p>
              <p className="text-xs text-ventsafe-foreground/60 mt-1">
                Open a student session and click Notes in the header to save encrypted observations.
              </p>
            </div>
          ) : (
            notes.map((note) => (
              <div
                key={note.id}
                className="border border-ventsafe-border rounded-2xl p-4 bg-ventsafe-muted/25 space-y-3"
              >
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <GradientOrb fingerprint={note.session_id || note.student_id} size={30} />
                    <div>
                      <p className="text-sm font-bold text-ventsafe-foreground">{note.student_name}</p>
                      <p className="text-[11px] text-ventsafe-foreground/60">
                        Updated {formatChatDateLabel(note.updated_at)} at{" "}
                        {new Date(note.updated_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        note.session_status === "archived"
                          ? "bg-amber-100 text-amber-800 border border-amber-200"
                          : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                      }`}
                    >
                      {note.session_status === "archived" ? "Closed Case" : "Active Case"}
                    </span>
                    {note.session_id && (
                      <button
                        type="button"
                        onClick={() => onOpenSession(note)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer transition-colors"
                      >
                        Open Case
                      </button>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-ventsafe-card border border-ventsafe-border/70 text-sm text-ventsafe-foreground/85 whitespace-pre-wrap leading-relaxed">
                  {!unlockedPrivKey ? (
                    <span className="text-ventsafe-foreground/50 italic">
                      🔒 Locked — enter your PIN above to decrypt this clinical note.
                    </span>
                  ) : note.decryptError ? (
                    <span className="text-red-500 text-xs">Unable to decrypt note with current key.</span>
                  ) : (
                    note.decryptedText
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

export function ClinicUI({ initialStudentId }: { initialStudentId?: string | null }) {
  const router = useRouter();
  const { user, token, anonymousName } = useAuth();
  const {
    activeSessionId,
    sessions,
    messages,
    isTyping,
    setActiveSession,
    setSessions,
    updateSessionStatus,
    setMessages,
    addOptimisticMessage,
    updateMessageStatus,
    setMessagePlaintext,
  } = useChatStore();
  const [inputText, setInputText] = useState("");
  const [privateNote, setPrivateNote] = useState("");
  const [notesOpen, setNotesOpen] = useState(false);
  const [showSavedNotes, setShowSavedNotes] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showClosedCases, setShowClosedCases] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [loadingNote, setLoadingNote] = useState(false);
  const [savingNote, setSavingNote] = useState(false);
  const [noteSavedAt, setNoteSavedAt] = useState<string | null>(null);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [unlockedClosedIds, setUnlockedClosedIds] = useState<string[]>([]);
  const [pinPrompt, setPinPrompt] = useState<
    | null
    | { mode: "workspace" }
    | { mode: "saved_notes" }
    | { mode: "closed_case"; sessionId: string; reopenAfter?: boolean; openNotesAfter?: boolean }
  >(null);
  const [showInsights, setShowInsights] = useState(false);
  const [showBroadcast, setShowBroadcast] = useState(false);
  const [insightsData, setInsightsData] = useState<FollowerInsights | null>(null);
  // ── Vault key from in-memory Zustand store (survives client nav, wiped on page reload) ──
  const { unlockedPrivKey, unlock: unlockVault, lock: lockVault } = useVaultStore();
  const [followers, setFollowers] = useState<{ id: string; anonymous_name: string; is_online: boolean; public_key: string }[]>([]);
  const [counsellorTier, setCounsellorTier] = useState<"volunteer" | "professional">("volunteer");
  const [sessionsLoaded, setSessionsLoaded] = useState(false);
  const [followersLoaded, setFollowersLoaded] = useState(false);
  const handledStudentRef = useRef<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const handleFollowerClick = async (f: { id: string; anonymous_name: string; is_online: boolean; public_key: string }) => {
    try {
      const res = await fetch(`${API_BASE_URL}/chat/sessions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ targetUserId: f.id })
      });
      const data = await res.json();
      if (data.session) {
        const sessionId = data.session.id;
        const existing = sessions.find(s => s.id === sessionId);
        if (!existing) {
          setSessions([...sessions, {
            id: sessionId,
            other_user_id: f.id,
            status: data.session.status || "active",
            updated_at: new Date().toISOString(),
            anonymous_name: f.anonymous_name,
            public_key: f.public_key,
            is_online: f.is_online
          }]);
        }
        handleSelectSession({
          id: sessionId,
          status: existing?.status || data.session.status || "active",
        });
      }
    } catch (err) {
      console.error("Failed to init session", err);
    }
  };

  // Fetch chat history when active session changes
  useEffect(() => {
    if (!activeSessionId || !token) return;
    fetch(`${API_BASE_URL}/chat/sessions/${activeSessionId}/messages`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => {
        if (data.messages) {
          const mapped = data.messages.map((m: any) => ({
            id: m.id,
            session_id: m.session_id,
            sender_id: m.sender_id,
            encrypted_blob: m.encrypted_blob,
            wrapped_aes_key_sender: m.wrapped_aes_key_sender,
            wrapped_aes_key_recipient: m.wrapped_aes_key_recipient,
            delivered_at: m.delivered_at,
            read_at: m.read_at,
            created_at: m.created_at,
            status: resolvePersistedMessageStatus(m),
          }));

          const otherMessages = useChatStore.getState().messages.filter(m => m.session_id !== activeSessionId);
          setMessages([...otherMessages, ...mapped]);
        }
      })
      .catch(err => console.error("Failed to fetch chat history", err));
  }, [activeSessionId, token, setMessages]);

  // Mark incoming unread messages as read whenever the active session has unread messages
  useMarkSessionRead(activeSessionId, messages, token, user?.id);

  // Init socket — retry if token wasn't available on first render, and sync followers presence
  useEffect(() => {
    const handlePresence = ({ userId, is_online }: { userId: string; is_online: boolean }) => {
      setFollowers((prev) =>
        prev.map((f) => (f.id === userId ? { ...f, is_online } : f))
      );
    };

    let activeSock = initializeSocket();
    if (activeSock) {
      activeSock.on("user_presence", handlePresence);
      return () => {
        activeSock?.off("user_presence", handlePresence);
      };
    }

    const timer = setTimeout(() => {
      activeSock = initializeSocket();
      activeSock?.on("user_presence", handlePresence);
    }, 500);

    return () => {
      clearTimeout(timer);
      activeSock?.off("user_presence", handlePresence);
    };
  }, [token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Fetch active chat sessions (students this counsellor has chatted with)
  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE_URL}/chat/sessions`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => {
        if (data.sessions) {
          setSessions(data.sessions.map((s: any) => ({
            id: s.id,
            other_user_id: s.other_user_id,
            status: s.status || "active",
            updated_at: s.updated_at || new Date().toISOString(),
            anonymous_name: s.anonymous_name,
            public_key: s.public_key,
            is_online: s.is_online
          })));
        }
      })
      .catch(() => { })
      .finally(() => setSessionsLoaded(true));
  }, [token, setSessions]);

  // Fetch followers (students following this counsellor) + sync live presence
  useEffect(() => {
    if (!token) return;
    fetch(`${API_BASE_URL}/counsellors/followers/list`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => { if (data.success && data.data?.followers) setFollowers(data.data.followers); })
      .catch(() => { })
      .finally(() => setFollowersLoaded(true));

    fetch(`${API_BASE_URL}/counsellors/status`, {
      headers: { Authorization: `Bearer ${token}` }
    })
      .then(r => r.json())
      .then(data => {
        if (data.success && data.data?.tier === "professional") {
          setCounsellorTier("professional");
        } else {
          setCounsellorTier("volunteer");
        }
      })
      .catch(() => { });
  }, [token]);

  // Auto-open or initialize student session when navigated via /chat?student=<id>
  useEffect(() => {
    if (!initialStudentId || !token || !sessionsLoaded) return;
    if (handledStudentRef.current === initialStudentId) return;

    const existing = sessions.find(
      (s) => s.other_user_id === initialStudentId || s.target_user_id === initialStudentId
    );
    if (existing) {
      handledStudentRef.current = initialStudentId;
      if (existing.status === "archived" && !unlockedClosedIds.includes(existing.id)) {
        setPinPrompt({ mode: "closed_case", sessionId: existing.id });
      } else {
        setActiveSession(existing.id);
      }
      router.replace("/chat");
      return;
    }

    if (!followersLoaded) return;

    handledStudentRef.current = initialStudentId;
    const follower = followers.find((f) => f.id === initialStudentId);
    if (follower) {
      void handleFollowerClick(follower).finally(() => {
        router.replace("/chat");
      });
      return;
    }

    // Fallback: initialize session directly and refresh sessions list
    fetch(`${API_BASE_URL}/chat/sessions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ targetUserId: initialStudentId }),
    })
      .then((r) => r.json())
      .then(async (data) => {
        if (!data.session) return;
        const listRes = await fetch(`${API_BASE_URL}/chat/sessions`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const listData = await listRes.json();
        if (listData.sessions) {
          setSessions(
            listData.sessions.map((s: any) => ({
              id: s.id,
              other_user_id: s.other_user_id,
              status: s.status || "active",
              updated_at: s.updated_at || new Date().toISOString(),
              anonymous_name: s.anonymous_name,
              public_key: s.public_key,
              is_online: s.is_online,
            }))
          );
        }
        setActiveSession(data.session.id);
      })
      .catch((err) => console.error("Failed to open student chat from URL:", err))
      .finally(() => {
        router.replace("/chat");
      });
  }, [
    initialStudentId,
    token,
    sessionsLoaded,
    followersLoaded,
    sessions,
    followers,
    unlockedClosedIds,
    setActiveSession,
    setSessions,
    router,
  ]);

  // Fetch & decrypt counsellor's private note for active session
  useEffect(() => {
    let cancelled = false;
    setPrivateNote("");
    setNoteSavedAt(null);
    setNoteError(null);

    if (!activeSessionId || !token || !unlockedPrivKey) return;

    setLoadingNote(true);
    fetch(`${API_BASE_URL}/chat/sessions/${activeSessionId}/notes`, {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then(async (data) => {
        if (cancelled) return;
        if (data.note?.encrypted_note) {
          const decrypted = await decryptSelfNote(data.note.encrypted_note, unlockedPrivKey);
          if (!cancelled) {
            setPrivateNote(decrypted);
            setNoteSavedAt(data.note.updated_at || null);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          console.error("Failed to load clinical note:", err);
          setNoteError("Could not load saved clinical note.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingNote(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeSessionId, token, unlockedPrivKey]);

  // Decrypt messages when vault is unlocked
  useEffect(() => {
    if (!unlockedPrivKey) return;
    messages.forEach(async (msg) => {
      if (msg.plaintext || !msg.encrypted_blob || !msg.wrapped_aes_key_sender) return;
      try {
        const session = sessions.find((s) => s.id === msg.session_id);
        if (!session) return;
        const wrappedKey = msg.sender_id === user?.id ? msg.wrapped_aes_key_sender : msg.wrapped_aes_key_recipient;
        const text = await decryptMessage(wrappedKey, msg.encrypted_blob, unlockedPrivKey, session.public_key);
        setMessagePlaintext(msg.id, text);
      } catch (err) { console.warn("Decrypt failed:", msg.id, err); }
    });
  }, [unlockedPrivKey, messages, sessions, user?.id, setMessagePlaintext]);

  const fetchInsights = async () => {
    if (!token) return;
    setShowInsights(true);
    try {
      const r = await fetch(`${API_BASE_URL}/counsellors/followers`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const d = await r.json();
      if (d.success) setInsightsData(d.data);
    } catch { }
  };

  const activeSession = sessions.find((s) => s.id === activeSessionId);
  const { emitTyping, emitStopTyping } = useTypingEmitter(
    activeSession?.other_user_id || activeSession?.target_user_id
  );

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || !activeSession || !unlockedPrivKey) return;
    emitStopTyping();
    // Derive own public key from localStorage as fallback if user.publicKey is undefined
    const myPublicKey = user?.publicKey ||
      localStorage.getItem("ventsafe-public-key") ||
      localStorage.getItem("ventsafe-counsellor-public-key") ||
      localStorage.getItem("ventsafe-signup-public-key");
    if (!myPublicKey) {
      console.error("Cannot send: own public key not available");
      return;
    }

    const optimisticId = `optimistic-${Date.now()}`;
    const messageText = inputText;
    setInputText("");

    // 1. Optimistic message — show immediately with 'sending' status
    addOptimisticMessage({
      id: optimisticId,
      session_id: activeSession.id,
      sender_id: user?.id || "",
      encrypted_blob: "",
      wrapped_aes_key_sender: "",
      wrapped_aes_key_recipient: "",
      read_at: null,
      created_at: new Date().toISOString(),
      status: "sending",
      plaintext: messageText,
    });

    try {
      const { encryptedBlob, wrappedAesKeySender, wrappedAesKeyRecipient } = await encryptMessage(
        messageText,
        unlockedPrivKey,
        activeSession.public_key
      );

      // IMPORTANT: receiverId must be the student's USER ID (other_user_id),
      // NOT the chat session UUID. The backend routes to `user:<userId>` rooms.
      const receiverUserId = activeSession.other_user_id || activeSession.target_user_id;
      if (!receiverUserId) {
        console.error("Cannot send: receiver user ID unknown for session", activeSession.id);
        updateMessageStatus(optimisticId, "failed");
        return;
      }

      const sock = getSocket();
      if (!sock?.connected) {
        console.error("Socket not connected — cannot send message");
        updateMessageStatus(optimisticId, "failed");
        return;
      }

      sock.emit(
        "send_message",
        {
          // receiverId must be the actual user UUID, not the session UUID
          receiverId: receiverUserId,  // ← student's USER ID, not session ID
          messagePayload: {
            session_id: activeSession.id,
            encryptedBlob,
            wrappedAesKeySender,
            wrappedAesKeyRecipient,
          },
        },
        (ack: { status: string; id?: string }) => {
          if (ack?.status === "delivered") {
            updateMessageStatus(optimisticId, "delivered", ack.id);
          } else if (ack?.status === "error") {
            updateMessageStatus(optimisticId, "failed");
          } else {
            updateMessageStatus(optimisticId, "sent", ack?.id);
          }
        }
      );
    } catch (err) {
      console.error("Encryption failed:", err);
      updateMessageStatus(optimisticId, "failed");
    }
  };

  const handleBroadcast = async (content: string) => {
    if (!token) return;
    try {
      await fetch(`${API_BASE_URL}/posts`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          content,
          category: 'counsellor_tip',
          privacy: 'public'
        })
      });
    } catch { }
  };

  const handleSaveNote = async () => {
    if (!activeSessionId || !token || !unlockedPrivKey || !privateNote.trim()) return;
    setSavingNote(true);
    setNoteError(null);
    try {
      const encryptedNote = await encryptSelfNote(privateNote, unlockedPrivKey);
      const res = await fetch(`${API_BASE_URL}/chat/sessions/${activeSessionId}/notes`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ encryptedNote }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save note");
      }
      setNoteSavedAt(data.note?.updated_at || new Date().toISOString());
    } catch (err) {
      console.error("Failed to save clinical note:", err);
      setNoteError(err instanceof Error ? err.message : "Failed to save note.");
    } finally {
      setSavingNote(false);
    }
  };

  const handleToggleSessionStatus = async (sessionId: string, nextStatus: "active" | "archived") => {
    if (!token) return;
    setUpdatingStatus(true);
    try {
      const res = await fetch(`${API_BASE_URL}/chat/sessions/${sessionId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = await res.json();
      if (res.ok && data.session) {
        updateSessionStatus(sessionId, data.session.status);
        if (nextStatus === "archived") {
          setShowClosedCases(true);
          setUnlockedClosedIds((prev) => prev.filter((id) => id !== sessionId));
          setNotesOpen(false);
          if (activeSessionId === sessionId) {
            setActiveSession(null);
          }
        }
      }
    } catch (err) {
      console.error("Failed to update case status:", err);
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleSelectSession = (session: { id: string; status: string }, openNotesAfter = false) => {
    if (session.status === "archived" && !unlockedClosedIds.includes(session.id)) {
      setPinPrompt({ mode: "closed_case", sessionId: session.id, openNotesAfter });
      return;
    }
    setActiveSession(session.id);
    if (openNotesAfter) setNotesOpen(true);
  };

  const handlePinSuccess = async (privKey: string) => {
    unlockVault(privKey);
    const currentPrompt = pinPrompt;
    setPinPrompt(null);
    if (!currentPrompt) return;

    if (currentPrompt.mode === "saved_notes") {
      setShowSavedNotes(true);
      return;
    }

    if (currentPrompt.mode === "closed_case") {
      setUnlockedClosedIds((prev) =>
        prev.includes(currentPrompt.sessionId) ? prev : [...prev, currentPrompt.sessionId]
      );
      setActiveSession(currentPrompt.sessionId);
      if (currentPrompt.openNotesAfter) {
        setNotesOpen(true);
      }
      if (currentPrompt.reopenAfter) {
        await handleToggleSessionStatus(currentPrompt.sessionId, "active");
      }
    }
  };

  const activeCases = sessions.filter((s) => s.status !== "archived");
  const closedCases = sessions.filter((s) => s.status === "archived");
  const activeSessionMessages = activeSession
    ? withDateDividers(
        messages.filter(
          (m) =>
            m.session_id === activeSession.id &&
            (!searchQuery.trim() ||
              (m.plaintext || "").toLowerCase().includes(searchQuery.trim().toLowerCase()))
        )
      )
    : [];

  return (
    <div className="flex h-screen bg-ventsafe-muted text-ventsafe-foreground font-sans overflow-hidden">

      {/* ── MODALS ── */}
      <AnimatePresence>
        {pinPrompt && (
          <VaultModal
            title={
              pinPrompt.mode === "saved_notes"
                ? "Unlock Saved Clinical Notes"
                : pinPrompt.mode === "closed_case"
                ? "Unlock Closed Case"
                : "Unlock Clinical Suite"
            }
            subtitle={
              pinPrompt.mode === "saved_notes"
                ? "Enter your 4-digit registration PIN to decrypt and view your saved clinical notes."
                : pinPrompt.mode === "closed_case"
                ? "This case is closed and locked. Enter your 4-digit registration PIN to unlock it."
                : undefined
            }
            buttonLabel={
              pinPrompt.mode === "saved_notes"
                ? "View Saved Notes"
                : pinPrompt.mode === "closed_case"
                ? pinPrompt.reopenAfter
                  ? "Unlock & Reopen Case"
                  : "Unlock Closed Case"
                : "Unlock Workspace"
            }
            onUnlock={(pk) => { void handlePinSuccess(pk); }}
            onClose={() => setPinPrompt(null)}
          />
        )}
        {showInsights && (
          <InsightsModal insights={insightsData} onClose={() => setShowInsights(false)} />
        )}
        {showBroadcast && (
          <BroadcastModal onClose={() => setShowBroadcast(false)} onSend={handleBroadcast} />
        )}
        {showSavedNotes && (
          <SavedNotesModal
            token={token}
            unlockedPrivKey={unlockedPrivKey}
            onRequestUnlock={() => setPinPrompt({ mode: "saved_notes" })}
            onOpenSession={(note) => {
              if (note.session_id) {
                setShowSavedNotes(false);
                handleSelectSession(
                  { id: note.session_id, status: note.session_status || "active" },
                  true
                );
                if (note.session_status === "archived") {
                  setShowClosedCases(true);
                }
              }
            }}
            onClose={() => setShowSavedNotes(false)}
          />
        )}
        {showReportModal && activeSession && token && (
          <ReportSessionModal
            sessionName={activeSession.anonymous_name}
            theme="clinic"
            onSubmit={(reason) => submitSessionReport(activeSession.id, token, reason)}
            onClose={() => setShowReportModal(false)}
          />
        )}
        {showPrivacyInfo && activeSession && (
          <ChatPrivacyInfoModal
            anonymousName={activeSession.anonymous_name}
            isOnline={activeSession.is_online}
            caseStatus={activeSession.status}
            theme="clinic"
            onReport={() => setShowReportModal(true)}
            onClose={() => setShowPrivacyInfo(false)}
          />
        )}
      </AnimatePresence>

      {/* ── SIDEBAR ── */}
      <div className={`w-full md:w-72 bg-ventsafe-card border-r border-ventsafe-border flex-col shrink-0 shadow-sm z-20 ${activeSessionId ? "hidden md:flex" : "flex"}`}>
        <div className="p-6 border-b border-ventsafe-border">
          <button onClick={() => router.push('/vent-space')} className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-ventsafe-foreground/60 hover:text-indigo-600 transition-colors mb-4">
            <ArrowLeft size={14} /> Back to Vent Space
          </button>
          <h1 className="text-xl font-black tracking-tighter text-ventsafe-foreground mb-1">
            VentSafe <span className="text-indigo-600">Clinic</span>
          </h1>
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-ventsafe-foreground/60 font-bold uppercase tracking-widest">
              Workspace ID: {user?.id.slice(0, 8)}
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto clinic-scroll py-4">
          <div className="px-4 mb-6">
            <h3 className="text-[10px] font-bold text-ventsafe-foreground/60 uppercase tracking-[0.2em] mb-3 px-2">
              Active Cases ({activeCases.length})
            </h3>
            <div className="space-y-1">
              {activeCases.map(s => (
                <button
                  key={s.id}
                  onClick={() => setActiveSession(s.id)}
                  className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center gap-3 transition-all ${activeSessionId === s.id
                    ? 'bg-indigo-50 border border-indigo-200 shadow-sm'
                    : 'hover:bg-ventsafe-muted text-ventsafe-foreground/80'
                    }`}
                >
                  <GradientOrb fingerprint={s.id} size={30} />
                  <div className="flex-1 min-w-0">
                    <p className={`text-sm font-semibold truncate ${activeSessionId === s.id ? 'text-indigo-950' : 'text-ventsafe-foreground/90'}`}>
                      {s.anonymous_name}
                    </p>
                    <p className="text-[11px] text-ventsafe-foreground/60 font-medium">
                      {s.is_online ? '🟢 Online' : '⚫ Offline'}
                    </p>
                  </div>
                  {isTyping[s.id] && <Loader2 className="animate-spin text-indigo-500" size={12} />}
                </button>
              ))}
              {activeCases.length === 0 && (
                <div className="px-2 py-6 text-center bg-ventsafe-muted/50 rounded-2xl border border-dashed border-ventsafe-border">
                  <p className="text-xs text-ventsafe-foreground/60 italic">No active cases</p>
                </div>
              )}
            </div>

            {closedCases.length > 0 && (
              <div className="mt-4">
                <button
                  type="button"
                  onClick={() => setShowClosedCases((prev) => !prev)}
                  className="w-full flex items-center justify-between px-2 py-1.5 text-[10px] font-bold text-ventsafe-foreground/60 hover:text-ventsafe-foreground uppercase tracking-[0.18em] cursor-pointer"
                >
                  <span>Closed Cases ({closedCases.length})</span>
                  {showClosedCases ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
                </button>
                {showClosedCases && (
                  <div className="space-y-1 mt-1.5">
                    {closedCases.map(s => {
                      const isUnlocked = unlockedClosedIds.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          onClick={() => handleSelectSession(s)}
                          className={`w-full text-left px-3 py-2 rounded-xl flex items-center gap-3 transition-all opacity-85 hover:opacity-100 ${activeSessionId === s.id
                            ? 'bg-amber-50 border border-amber-200 shadow-sm opacity-100'
                            : 'hover:bg-ventsafe-muted text-ventsafe-foreground/75'
                            }`}
                        >
                          <GradientOrb fingerprint={s.id} size={26} />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold truncate text-ventsafe-foreground/85">{s.anonymous_name}</p>
                            <p className="text-[10px] text-amber-700 font-medium flex items-center gap-1">
                              {!isUnlocked && <Lock size={9} />}
                              {isUnlocked ? 'Closed (Unlocked)' : 'Closed · PIN Locked'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="px-4 border-t border-ventsafe-border pt-6 mb-6">
            <h3 className="text-[10px] font-bold text-ventsafe-foreground/60 uppercase tracking-[0.2em] mb-3 px-2">
              <Users size={12} className="inline mr-1" />Followers ({followers.length})
            </h3>
            <div className="space-y-1">
              {followers.length === 0 ? (
                <div className="px-2 py-4 text-center bg-ventsafe-muted/50 rounded-2xl border border-dashed border-ventsafe-border">
                  <p className="text-xs text-ventsafe-foreground/60 italic">No followers yet</p>
                </div>
              ) : (
                followers.map(f => (
                  <button
                    key={f.id}
                    onClick={() => handleFollowerClick(f)}
                    className="w-full text-left px-3 py-2 rounded-xl flex items-center gap-3 hover:bg-ventsafe-muted transition-all cursor-pointer"
                  >
                    <GradientOrb fingerprint={f.id} size={26} />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-ventsafe-foreground/90 truncate">{f.anonymous_name}</p>
                      <p className="text-[10px] text-ventsafe-foreground/60 font-medium">{f.is_online ? '🟢 Online' : '⚫ Offline'}</p>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="px-4 border-t border-ventsafe-border pt-6 space-y-1">
            <h3 className="text-[10px] font-bold text-ventsafe-foreground/60 uppercase tracking-[0.2em] mb-3 px-2">Professional Tools</h3>
            <button
              onClick={() => setPinPrompt({ mode: "saved_notes" })}
              className="w-full flex items-center gap-3 text-sm font-semibold text-ventsafe-foreground/80 hover:text-indigo-600 hover:bg-indigo-50 px-3 py-3 rounded-xl transition-all"
            >
              <FileText size={18} /> Saved Clinical Notes
            </button>
            <button
              onClick={fetchInsights}
              className="w-full flex items-center gap-3 text-sm font-semibold text-ventsafe-foreground/80 hover:text-indigo-600 hover:bg-indigo-50 px-3 py-3 rounded-xl transition-all"
            >
              <BarChart3 size={18} /> Follower Insights
            </button>
            <button
              onClick={() => setShowBroadcast(true)}
              className="w-full flex items-center gap-3 text-sm font-semibold text-ventsafe-foreground/80 hover:text-amber-600 hover:bg-amber-50 px-3 py-3 rounded-xl transition-all"
            >
              <Megaphone size={18} /> Broadcast Tip
            </button>
          </div>
        </nav>

        {/* Profile Section */}
        <div className="p-4 bg-ventsafe-muted/50 border-t border-ventsafe-border mt-auto">
          <div className="flex items-center gap-3 p-3 bg-ventsafe-card rounded-2xl shadow-sm border border-ventsafe-border mb-2">
            <GradientOrb fingerprint={user?.publicKey || "clinic"} size={36} />
            <div className="min-w-0">
              <p className="text-sm font-bold text-ventsafe-foreground truncate">{anonymousName}</p>
              <p className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full inline-block ${counsellorTier === 'professional' ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'
                }`}>
                {counsellorTier === 'professional' ? 'Professional' : 'Volunteer'}
              </p>
            </div>
          </div>
          <div className="flex gap-1">
            <button onClick={() => router.push('/settings')} className="flex-1 flex items-center justify-center gap-2 py-2 text-[11px] font-bold text-ventsafe-foreground/70 hover:text-indigo-600 hover:bg-ventsafe-card rounded-xl transition-all">
              <Settings size={14} /> Settings
            </button>
            <button onClick={() => setPinPrompt({ mode: "workspace" })} className="flex-1 flex items-center justify-center gap-2 py-2 text-[11px] font-bold text-ventsafe-foreground/70 hover:text-indigo-600 hover:bg-ventsafe-card rounded-xl transition-all">
              <Lock size={14} /> {unlockedPrivKey ? 'Secure' : 'Unlock'}
            </button>
          </div>
        </div>
      </div>

      {/* ── MAIN AREA ── */}
      <div className={`flex-1 flex-col bg-ventsafe-card relative ${!activeSessionId ? "hidden md:flex" : "flex"}`}>
        {activeSession ? (
          <>
            {/* Header */}
            <div className="h-20 border-b border-ventsafe-border flex items-center px-4 md:px-8 justify-between shrink-0 bg-ventsafe-card/90 backdrop-blur-md sticky top-0 z-30 gap-3">
              <div className="flex items-center gap-3 md:gap-4 min-w-0">
                <button onClick={() => setActiveSession(null)} className="md:hidden p-1.5 -ml-2 text-ventsafe-foreground/60 hover:text-ventsafe-foreground transition-colors">
                  <ArrowLeft size={20} />
                </button>
                <div className="shrink-0">
                  <GradientOrb fingerprint={activeSession.id} size={44} pulse={activeSession.is_online} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg md:text-xl font-black text-ventsafe-foreground tracking-tight truncate">{activeSession.anonymous_name}</h2>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold uppercase shrink-0 ${
                        activeSession.status === "archived"
                          ? "bg-amber-100 text-amber-800 border-amber-200"
                          : "bg-emerald-50 text-emerald-700 border-emerald-200"
                      }`}
                    >
                      {activeSession.status === "archived" ? "Closed Case" : "Active Case"}
                    </span>
                  </div>
                  <p className="text-xs text-ventsafe-foreground/65 font-medium flex items-center gap-1.5 mt-0.5 truncate">
                    <span className={`shrink-0 w-2 h-2 rounded-full ${activeSession.is_online ? "bg-emerald-500 animate-pulse" : "bg-slate-400"}`} />
                    <span className="truncate">{activeSession.is_online ? "Online" : "Offline"}</span>
                    {isTyping[activeSession.id] && <span className="italic text-indigo-600 ml-1 md:ml-2">typing...</span>}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <div className="hidden lg:block px-3 py-1.5 rounded-full bg-ventsafe-muted text-ventsafe-foreground/75 text-[10px] font-bold uppercase tracking-widest border border-ventsafe-border">
                  Double-Blind Secure Session
                </div>
                <button
                  type="button"
                  onClick={() => setNotesOpen((prev) => !prev)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
                    notesOpen
                      ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                      : "bg-ventsafe-card text-ventsafe-foreground/85 border-ventsafe-border hover:border-indigo-400 hover:text-indigo-600"
                  }`}
                >
                  <FileText size={14} />
                  <span>Notes</span>
                  {privateNote.trim() && (
                    <span className={`w-1.5 h-1.5 rounded-full ${notesOpen ? "bg-amber-300" : "bg-indigo-500"}`} />
                  )}
                </button>
                <ChatOptionsMenu
                  theme="clinic"
                  items={[
                    {
                      label: "Case & Privacy Info",
                      icon: <Info size={14} />,
                      onClick: () => setShowPrivacyInfo(true),
                    },
                    {
                      label: searchOpen ? "Close Search" : "Search Messages",
                      icon: <Search size={14} />,
                      onClick: () => {
                        setSearchOpen((prev) => !prev);
                        if (searchOpen) setSearchQuery("");
                      },
                    },
                    {
                      label: notesOpen ? "Hide Clinical Notes" : "Open Clinical Notes",
                      icon: <FileText size={14} />,
                      onClick: () => setNotesOpen((prev) => !prev),
                    },
                    unlockedPrivKey
                      ? {
                          label: "Lock Vault",
                          icon: <Lock size={14} className="text-amber-600" />,
                          onClick: () => {
                            lockVault();
                            setNotesOpen(false);
                            setSearchOpen(false);
                            setSearchQuery("");
                          },
                        }
                      : {
                          label: "Unlock Vault",
                          icon: <Lock size={14} className="text-indigo-600" />,
                          onClick: () => setPinPrompt({ mode: "workspace" }),
                        },
                    activeSession.status === "archived"
                      ? {
                          label: "Reopen Case",
                          icon: <RotateCcw size={14} className="text-emerald-600" />,
                          disabled: updatingStatus,
                          onClick: () => void handleToggleSessionStatus(activeSession.id, "active"),
                        }
                      : {
                          label: "Close Case",
                          icon: <Archive size={14} className="text-amber-600" />,
                          disabled: updatingStatus,
                          onClick: () => void handleToggleSessionStatus(activeSession.id, "archived"),
                        },
                    {
                      label: "Report Session",
                      icon: <Flag size={14} />,
                      danger: true,
                      onClick: () => setShowReportModal(true),
                    },
                  ]}
                />
              </div>
            </div>

            {searchOpen && (
              <ChatSearchBar
                theme="clinic"
                query={searchQuery}
                onChange={setSearchQuery}
                matchCount={activeSessionMessages.length}
                onClose={() => {
                  setSearchOpen(false);
                  setSearchQuery("");
                }}
              />
            )}

            {/* Chat Body */}
            <div className="flex-1 overflow-y-auto clinic-scroll p-6 md:p-8 space-y-4 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] bg-[size:32px_32px]">
              {!unlockedPrivKey ? (
                <div className="flex flex-col items-center justify-center h-full">
                  <Lock size={48} className="text-ventsafe-foreground/30 mb-4" />
                  <h3 className="font-bold text-ventsafe-foreground">Workspace is Locked</h3>
                  <p className="text-sm text-ventsafe-foreground/65 max-w-xs text-center mt-2">
                    Messages are end-to-end encrypted. Use your PIN to unlock the workspace and decrypt the clinical conversation.
                  </p>
                  <button onClick={() => setPinPrompt({ mode: "workspace" })} className="mt-6 bg-slate-900 text-white px-6 py-2.5 rounded-full font-bold text-sm shadow-xl active:scale-95 transition-all cursor-pointer">
                    Unlock Clinical Workspace
                  </button>
                </div>
              ) : (
                <>
                  {activeSessionMessages.map(({ message: msg, dateLabel }) => (
                    <React.Fragment key={msg.id}>
                      {dateLabel && (
                        <div className="flex justify-center my-3">
                          <span className="px-3 py-1 rounded-full bg-ventsafe-muted border border-ventsafe-border text-[11px] font-semibold text-ventsafe-foreground/70 shadow-xs">
                            {dateLabel}
                          </span>
                        </div>
                      )}
                      <motion.div
                        initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                        className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className={`max-w-[85%] md:max-w-md px-5 py-3.5 shadow-sm rounded-3xl border ${
                          msg.sender_id === user?.id
                            ? 'bg-indigo-600 text-white rounded-tr-none border-indigo-500'
                            : 'bg-ventsafe-card text-ventsafe-foreground/90 rounded-tl-none border-ventsafe-border'
                        } ${msg.status === 'failed' ? 'opacity-60' : ''}`}>
                          <p className="text-sm leading-relaxed">{msg.plaintext || (unlockedPrivKey ? "Decrypting..." : "[Encrypted]")}</p>
                          <div className={`flex items-center gap-1 mt-2 ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}>
                            <p className={`text-[10px] font-semibold uppercase ${msg.sender_id === user?.id ? 'text-indigo-100/90' : 'text-ventsafe-foreground/60'}`}>
                              {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                            {msg.sender_id === user?.id && <ChatTickIcon status={msg.status} theme="clinic" />}
                          </div>
                          {msg.status === 'failed' && <p className="text-[10px] text-red-200 mt-0.5">Failed to send.</p>}
                        </div>
                      </motion.div>
                    </React.Fragment>
                  ))}
                  <div ref={messagesEndRef} />
                </>
              )}
            </div>

            {/* Input / Closed Banner */}
            <div className="p-6 border-t border-ventsafe-border bg-ventsafe-card shrink-0">
              {activeSession.status === "archived" ? (
                <div className="flex items-center justify-between gap-4 px-5 py-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                  <p className="text-xs sm:text-sm font-medium text-amber-900">
                    This case is closed. You can still review messages and Clinical Notes, or reopen it to send messages.
                  </p>
                  <button
                    type="button"
                    disabled={updatingStatus}
                    onClick={() => void handleToggleSessionStatus(activeSession.id, "active")}
                    className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    Reopen Case
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSendMessage} className="relative group">
                  <input
                    disabled={!unlockedPrivKey}
                    type="text"
                    value={inputText}
                    onChange={(e) => {
                      setInputText(e.target.value);
                      emitTyping();
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && inputText.trim() && unlockedPrivKey) {
                        e.preventDefault();
                        void handleSendMessage(e as unknown as React.FormEvent);
                      }
                    }}
                    placeholder={unlockedPrivKey ? "Write a professional message..." : "Unlock workspace to participate..."}
                    className="w-full bg-ventsafe-muted border border-ventsafe-border rounded-2xl pl-6 pr-16 py-4 text-sm text-ventsafe-foreground placeholder:text-ventsafe-foreground/45 focus:outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 transition-all shadow-inner disabled:opacity-50"
                  />
                  <button
                    disabled={!unlockedPrivKey || !inputText.trim()}
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-11 h-11 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white flex items-center justify-center transition-all shadow-lg shadow-indigo-200 group-focus-within:scale-105 active:scale-95"
                  >
                    <Send size={18} />
                  </button>
                </form>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-12 text-center">
            <div className="w-20 h-20 rounded-3xl bg-ventsafe-muted border border-ventsafe-border flex items-center justify-center mb-6">
              <ShieldCheck size={40} className="text-indigo-500" />
            </div>
            <h3 className="text-xl font-black text-ventsafe-foreground tracking-tight">Select a Clinical Case</h3>
            <p className="text-sm text-ventsafe-foreground/65 max-w-sm mt-3 leading-relaxed">
              Pick a student from the active cases sidebar to initiate a secure, encrypted clinical session, or open Saved Clinical Notes to review past notes.
            </p>
          </div>
        )}
      </div>

      {/* ── RIGHT PANEL BACKDROP (mobile/laptop) ── */}
      {notesOpen && (
        <div
          onClick={() => setNotesOpen(false)}
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-[1px] xl:hidden"
        />
      )}

      {/* ── RIGHT PANEL (Private Notes) ── */}
      {notesOpen && (
        <div className="fixed inset-y-0 right-0 z-40 w-80 max-w-[90vw] xl:static xl:z-auto bg-ventsafe-card border-l border-ventsafe-border flex flex-col shrink-0 shadow-2xl xl:shadow-none">
          <div className="h-20 border-b border-ventsafe-border flex items-center px-6 justify-between shrink-0 bg-ventsafe-muted/30">
            <h3 className="font-black text-ventsafe-foreground text-sm tracking-tight flex items-center gap-2">
              <FileText size={16} className="text-indigo-600" /> Clinical Observations
            </h3>
            <div className="flex items-center gap-2">
              <div className="flex gap-1">
                <div className="w-2 h-2 rounded-full bg-indigo-400 shadow-[0_0_8px_rgba(129,140,248,0.8)]" />
                <div className="w-2 h-2 rounded-full bg-amber-400" />
              </div>
              <button
                type="button"
                onClick={() => setNotesOpen(false)}
                aria-label="Close clinical notes"
                className="p-1 text-ventsafe-foreground/60 hover:text-ventsafe-foreground transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          {activeSession ? (
            <div className="flex-1 p-6 flex flex-col gap-4 overflow-y-auto clinic-scroll">
              <div className="p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100">
                <p className="text-[11px] text-indigo-700 font-bold leading-relaxed flex items-start gap-2">
                  <Info size={14} className="shrink-0 mt-0.5" />
                  Notes are encrypted client-side. They are never sent in plaintext and are NOT visible to the student.
                </p>
              </div>
              {!unlockedPrivKey && (
                <button
                  type="button"
                  onClick={() => setPinPrompt({ mode: "workspace" })}
                  className="w-full py-2.5 px-4 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Lock size={13} /> Unlock Vault to view/save notes
                </button>
              )}
              <textarea
                value={privateNote}
                onChange={(e) => {
                  setPrivateNote(e.target.value);
                  setNoteError(null);
                }}
                placeholder={loadingNote ? "Decrypting saved notes..." : "Draft clinical notes, observations, or strategies..."}
                disabled={!unlockedPrivKey || loadingNote}
                className="flex-1 w-full bg-ventsafe-muted border border-ventsafe-border rounded-2xl p-5 text-sm text-ventsafe-foreground placeholder:text-ventsafe-foreground/45 focus:outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-50 resize-none transition-all disabled:opacity-50 shadow-inner"
              />
              {noteError && (
                <p className="text-xs text-red-500 bg-red-50 border border-red-100 rounded-xl px-3 py-2">
                  {noteError}
                </p>
              )}
              {noteSavedAt && !noteError && (
                <p className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1.5">
                  <CheckCircle size={13} />
                  Encrypted &amp; saved ({new Date(noteSavedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })})
                </p>
              )}
              <button
                type="button"
                onClick={() => void handleSaveNote()}
                disabled={!unlockedPrivKey || !privateNote.trim() || savingNote || loadingNote}
                className="w-full bg-slate-900 hover:bg-black disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-black uppercase tracking-widest py-4 rounded-2xl shadow-xl transition-all active:scale-[0.98] mb-4 cursor-pointer flex items-center justify-center gap-2"
              >
                {savingNote ? <><Loader2 size={14} className="animate-spin" /> Encrypting &amp; Saving...</> : "Encrypt & Save Note"}
              </button>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <FileText size={48} className="text-ventsafe-foreground/25 mb-4" />
              <p className="text-xs font-bold text-ventsafe-foreground/60 uppercase tracking-widest">Select case for notes</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
