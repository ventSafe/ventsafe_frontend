"use client";

import React, { useEffect, useRef, useCallback } from "react";
import { Check } from "lucide-react";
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
