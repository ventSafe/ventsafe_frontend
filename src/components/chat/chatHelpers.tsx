"use client";

import React, { useEffect, useRef, useCallback, useState } from "react";
import { Check, Flag, X, Loader2, CheckCircle } from "lucide-react";
import { API_BASE_URL } from "@/config/constants";
import { useChatStore, type ChatMessage, type MessageStatus } from "@/store/chatStore";
import { getSocket } from "@/lib/socket";

/**
 * Emits debounced "typing" and "stop_typing" socket events to the recipient's userId.
 */
export function useTypingEmitter(receiverUserId: string | undefined) {
  const stopTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const emitStopTyping = useCallback(() => {
    if (stopTimerRef.current) {
      clearTimeout(stopTimerRef.current);
      stopTimerRef.current = null;
    }
    if (receiverUserId) {
      getSocket()?.emit("stop_typing", { receiverId: receiverUserId });
    }
  }, [receiverUserId]);

  const emitTyping = useCallback(() => {
    if (!receiverUserId) return;
    getSocket()?.emit("typing", { receiverId: receiverUserId });
    if (stopTimerRef.current) clearTimeout(stopTimerRef.current);
    stopTimerRef.current = setTimeout(() => {
      getSocket()?.emit("stop_typing", { receiverId: receiverUserId });
      stopTimerRef.current = null;
    }, 1500);
  }, [receiverUserId]);

  useEffect(() => {
    return () => {
      if (stopTimerRef.current) {
        clearTimeout(stopTimerRef.current);
        stopTimerRef.current = null;
      }
    };
  }, [receiverUserId]);

  return { emitTyping, emitStopTyping };
}

/**
 * Automatically marks incoming unread messages as read when a session is open.
 */
export function useMarkSessionRead(
  activeSessionId: string | null,
  messages: ChatMessage[],
  token: string | null,
  userId: string | undefined,
  skip = false
) {
  useEffect(() => {
    if (skip || !activeSessionId || !token || !userId) return;
    const hasUnreadIncoming = messages.some(
      (m) => m.session_id === activeSessionId && m.sender_id !== userId && !m.read_at
    );
    if (!hasUnreadIncoming) return;

    fetch(`${API_BASE_URL}/chat/sessions/${activeSessionId}/read`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((r) => r.json())
      .then((data) => {
        const readAt = data.read_at || new Date().toISOString();
        useChatStore.setState((state) => ({
          messages: state.messages.map((m) =>
            m.session_id === activeSessionId && m.sender_id !== userId && !m.read_at
              ? { ...m, read_at: readAt }
              : m
          ),
        }));
      })
      .catch(() => {});
  }, [activeSessionId, messages, token, userId, skip]);
}

/**
 * Resolves a persisted DB message row into its tick status:
 * - read_at set        -> "read"      (colored double tick)
 * - delivered_at set   -> "delivered" (neutral double tick)
 * - otherwise          -> "sent"      (single tick — recipient was offline)
 */
export function resolvePersistedMessageStatus(msg: {
  delivered_at?: string | null;
  read_at?: string | null;
}): MessageStatus {
  if (msg.read_at) return "read";
  if (msg.delivered_at) return "delivered";
  return "sent";
}

function getLocalDayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/**
 * Formats a timestamp into WhatsApp-style day labels: "Today", "Yesterday", or "Tue, Dec 15, 2026".
 */
export function formatChatDateLabel(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  const key = getLocalDayKey(date);
  if (key === getLocalDayKey(now)) return "Today";
  if (key === getLocalDayKey(yesterday)) return "Yesterday";

  return date.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * Inserts a day label metadata flag on the first message of each calendar day.
 */
export function withDateDividers(
  messages: ChatMessage[]
): Array<{ message: ChatMessage; dateLabel: string | null }> {
  let prevDayKey = "";
  return messages.map((message) => {
    const d = new Date(message.created_at);
    const dayKey = Number.isNaN(d.getTime()) ? "" : getLocalDayKey(d);
    const dateLabel = dayKey && dayKey !== prevDayKey ? formatChatDateLabel(message.created_at) : null;
    if (dayKey) prevDayKey = dayKey;
    return { message, dateLabel };
  });
}

/**
 * Shared WhatsApp-style message tick indicator:
 * - sending:   hourglass
 * - failed:    red X
 * - sent:      single tick (server stored, recipient offline)
 * - delivered: double tick (delivered to online recipient, unread)
 * - read:      emerald double tick (recipient opened/read the message)
 */
export function ChatTickIcon({
  status,
  theme = "clinic",
}: {
  status?: MessageStatus;
  theme?: "clinic" | "sanctuary";
}) {
  if (!status || status === "sending") {
    return (
      <span
        title="Sending..."
        className={`text-[9px] ml-1 opacity-75 inline-flex items-center ${
          theme === "clinic" ? "text-indigo-100" : "text-slate-400"
        }`}
      >
        ⏳
      </span>
    );
  }
  if (status === "failed") {
    return (
      <span title="Failed to send" className="text-[10px] text-red-400 ml-1 inline-flex items-center font-bold">
        ✗
      </span>
    );
  }
  if (status === "read") {
    return (
      <span
        title="Read"
        className={`ml-1 inline-flex items-center ${
          theme === "clinic" ? "text-emerald-300" : "text-emerald-400"
        }`}
      >
        <Check size={11} strokeWidth={3} />
        <Check size={11} strokeWidth={3} className="-ml-1.5" />
      </span>
    );
  }
  if (status === "delivered") {
    return (
      <span
        title="Delivered"
        className={`ml-1 inline-flex items-center ${
          theme === "clinic" ? "text-indigo-200/85" : "text-slate-300"
        }`}
      >
        <Check size={11} strokeWidth={3} />
        <Check size={11} strokeWidth={3} className="-ml-1.5" />
      </span>
    );
  }
  // sent (single tick)
  return (
    <span
      title="Sent (recipient offline)"
      className={`ml-1 inline-flex items-center ${
        theme === "clinic" ? "text-indigo-200/75" : "text-slate-400"
      }`}
    >
      <Check size={11} strokeWidth={3} />
    </span>
  );
}

const REPORT_PRESETS = [
  "Harassment or abusive behaviour",
  "Inappropriate or unprofessional conduct",
  "Safety or crisis concern",
  "Spam or suspicious impersonation",
];

/**
 * Submits a chat session report to POST /api/chat/sessions/:sessionId/report.
 */
export async function submitSessionReport(
  sessionId: string,
  token: string,
  reason: string
): Promise<void> {
  const res = await fetch(`${API_BASE_URL}/chat/sessions/${sessionId}/report`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ reason }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to submit report.");
  }
}

/**
 * Shared modal for reporting a chat session from either ClinicUI (light) or SanctuaryUI (dark).
 */
export function ReportSessionModal({
  sessionName,
  onSubmit,
  onClose,
  theme = "clinic",
}: {
  sessionName: string;
  onSubmit: (reason: string) => Promise<void>;
  onClose: () => void;
  theme?: "clinic" | "sanctuary";
}) {
  const [selectedPreset, setSelectedPreset] = useState<string>("");
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isDark = theme === "sanctuary";
  const combinedReason = [selectedPreset, details.trim()].filter(Boolean).join(" — ");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (combinedReason.trim().length < 5) {
      setError("Please choose a reason or enter at least 5 characters.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit(combinedReason.trim());
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not submit report.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
      <div
        className={`w-full max-w-md rounded-2xl border p-6 shadow-2xl ${
          isDark
            ? "bg-[#112240] border-slate-700 text-slate-100"
            : "bg-ventsafe-card border-ventsafe-border text-ventsafe-foreground"
        }`}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-base flex items-center gap-2">
            <Flag size={17} className="text-red-500" />
            Report Chat Session
          </h3>
          <button
            type="button"
            onClick={onClose}
            className={`p-1 rounded-lg transition-colors cursor-pointer ${
              isDark ? "text-slate-400 hover:text-white" : "text-ventsafe-foreground/50 hover:text-ventsafe-foreground"
            }`}
          >
            <X size={18} />
          </button>
        </div>

        {submitted ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle size={40} className="text-emerald-500 mx-auto" />
            <p className="font-bold text-base">Report Submitted</p>
            <p className={`text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-ventsafe-foreground/70"}`}>
              Your report regarding <span className="font-semibold">{sessionName}</span> has been logged for moderator review. Message contents remain end-to-end encrypted.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <p className={`text-xs leading-relaxed ${isDark ? "text-slate-300" : "text-ventsafe-foreground/70"}`}>
              Reporting session with <span className="font-semibold">{sessionName}</span>. Our moderation team reviews safety reports while preserving E2EE privacy.
            </p>

            <div className="flex flex-wrap gap-2">
              {REPORT_PRESETS.map((preset) => {
                const active = selectedPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setSelectedPreset(active ? "" : preset)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                      active
                        ? "bg-red-600 text-white border-red-600"
                        : isDark
                        ? "bg-[#0A192F] border-slate-700 text-slate-300 hover:border-red-400"
                        : "bg-ventsafe-muted border-ventsafe-border text-ventsafe-foreground/80 hover:border-red-400"
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>

            <div>
              <label className={`block text-xs font-semibold mb-1.5 ${isDark ? "text-slate-300" : "text-ventsafe-foreground/80"}`}>
                Additional details {selectedPreset ? "(optional)" : "(required)"}
              </label>
              <textarea
                rows={3}
                value={details}
                onChange={(e) => {
                  setDetails(e.target.value);
                  setError(null);
                }}
                placeholder="Describe what happened..."
                className={`w-full rounded-xl border p-3 text-sm resize-none focus:outline-none ${
                  isDark
                    ? "bg-[#0A192F] border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-red-400"
                    : "bg-ventsafe-muted border-ventsafe-border text-ventsafe-foreground placeholder:text-ventsafe-foreground/45 focus:border-red-400"
                }`}
              />
            </div>

            {error && (
              <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                {error}
              </p>
            )}

            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className={`flex-1 py-2.5 rounded-xl text-xs font-semibold border cursor-pointer ${
                  isDark
                    ? "border-slate-700 text-slate-300 hover:bg-slate-800"
                    : "border-ventsafe-border text-ventsafe-foreground/75 hover:bg-ventsafe-muted"
                }`}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || combinedReason.trim().length < 5}
                className="flex-1 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-40 text-white text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <><Flag size={13} /> Submit Report</>}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
