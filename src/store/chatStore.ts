import { create } from "zustand";

export type MessageStatus = "sending" | "sent" | "delivered" | "read" | "failed";

export interface ChatMessage {
  id: string;
  session_id: string;
  sender_id: string;
  encrypted_blob: string;
  wrapped_aes_key_sender: string;
  wrapped_aes_key_recipient: string;
  delivered_at?: string | null;
  read_at: string | null;
  created_at: string;
  /** Delivery status — only set for outgoing messages on this device */
  status?: MessageStatus;
  /** Cached plaintext — set for optimistic messages or after decryption */
  plaintext?: string;
}

export interface ChatSession {
  id: string;
  status: "active" | "archived" | "blocked";
  updated_at: string;
  anonymous_name: string;
  public_key: string;
  is_online: boolean;
  target_user_id?: string; // user ID before real session exists
  other_user_id?: string;  // actual other-party user ID for socket routing
}

interface ChatState {
  activeSessionId: string | null;
  sessions: ChatSession[];
  messages: ChatMessage[];
  isTyping: Record<string, boolean>;

  setActiveSession: (id: string | null) => void;
  setSessions: (sessions: ChatSession[]) => void;
  updateSessionStatus: (sessionId: string, status: ChatSession["status"]) => void;
  updateUserPresence: (userId: string, isOnline: boolean) => void;
  setMessages: (messages: ChatMessage[]) => void;
  addMessage: (message: ChatMessage) => void;
  /** Add an optimistic (pending) outgoing message before the ack arrives */
  addOptimisticMessage: (message: ChatMessage) => void;
  /** Update the status (and optionally replace optimistic id) of a message */
  updateMessageStatus: (id: string, status: MessageStatus, realId?: string) => void;
  markSessionMessagesDelivered: (sessionId: string) => void;
  markSessionMessagesRead: (sessionId: string, readAt: string) => void;
  setMessagePlaintext: (id: string, plaintext: string) => void;
  setTypingStatus: (sessionId: string, isTyping: boolean) => void;
}

export const useChatStore = create<ChatState>((set) => ({
  activeSessionId: null,
  sessions: [],
  messages: [],
  isTyping: {},

  setActiveSession: (id) => set({ activeSessionId: id }),
  setSessions: (sessions) => set({ sessions }),
  updateSessionStatus: (sessionId, status) =>
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === sessionId ? { ...s, status } : s
      ),
    })),
  updateUserPresence: (userId, isOnline) =>
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.other_user_id === userId || s.target_user_id === userId
          ? { ...s, is_online: isOnline }
          : s
      ),
    })),
  setMessages: (messages) => set({ messages }),

  addMessage: (message) =>
    set((state) => {
      if (state.messages.some((m) => m.id === message.id)) {
        return state;
      }
      return { messages: [...state.messages, message] };
    }),

  addOptimisticMessage: (message) =>
    set((state) => ({
      messages: [...state.messages, { ...message, status: "sending" }],
    })),

  updateMessageStatus: (id, status, realId) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, id: realId || m.id, status } : m
      ),
    })),

  markSessionMessagesDelivered: (sessionId) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.session_id === sessionId && m.status === "sent"
          ? { ...m, status: "delivered", delivered_at: m.delivered_at || new Date().toISOString() }
          : m
      ),
    })),

  markSessionMessagesRead: (sessionId, readAt) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.session_id === sessionId && (m.status === "sent" || m.status === "delivered" || !m.read_at)
          ? { ...m, read_at: m.read_at || readAt, status: m.status && m.status !== "failed" ? "read" : m.status }
          : m
      ),
    })),

  setMessagePlaintext: (id, plaintext) =>
    set((state) => ({
      messages: state.messages.map((m) =>
        m.id === id ? { ...m, plaintext } : m
      ),
    })),

  setTypingStatus: (sessionId, isTyping) =>
    set((state) => ({
      isTyping: { ...state.isTyping, [sessionId]: isTyping },
    })),
}));
