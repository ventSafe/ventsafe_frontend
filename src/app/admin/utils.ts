// ─── API Base ──────────────────────────────────────────────────────────────────

export const ADMIN_API = process.env.NEXT_PUBLIC_API_URL
  ? `${process.env.NEXT_PUBLIC_API_URL}/admin`
  : "http://localhost:5000/api/admin";

// ─── Types ────────────────────────────────────────────────────────────────────

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  full_name: string;
  is_super_admin: boolean;
  is_active: boolean;
  last_login?: string;
  created_at: string;
}

export interface Application {
  id: string;
  tier: "volunteer" | "professional";
  status: "pending" | "approved" | "rejected";
  realName: string;
  email: string;
  institution?: string;
  licenseNumber?: string;
  specialisations: string[];
  statement: string;
  document_url?: string;
  admin_note?: string;
  reviewed_by_name?: string;
  reviewed_at?: string;
  created_at: string;
  anonymous_name: string;
  gender: string;
}

export interface UserRecord {
  id: string;
  anonymous_id: string;
  anonymous_name: string;
  gender: string;
  role: string;
  is_active: boolean;
  is_online: boolean;
  signup_status: string;
  last_seen?: string;
  created_at: string;
  tier?: string;
  specialisations?: string[];
  counsellor_status?: string;
}

export interface DashboardStats {
  totalStudents: number;
  totalCounsellors: number;
  pendingApplications: number;
  approvedApplications: number;
  rejectedApplications: number;
}

export interface AuthLogRecord {
  id: string;
  user_id: string | null;
  anonymous_id: string;
  anonymous_name: string | null;
  user_role: string | null;
  action: string;
  ip_address: string | null;
  user_agent: string | null;
  success: boolean;
  failure_reason: string | null;
  created_at: string;
}

export type ModerationReportType = "post" | "comment" | "resource" | "chat";
export type ModerationStatus = "pending" | "reviewed" | "resolved" | "dismissed";

export interface ModerationReportItem {
  id: string;
  type: ModerationReportType;
  target_id: string;
  reason: string;
  status: ModerationStatus;
  admin_note: string | null;
  created_at: string;
  reviewed_at: string | null;
  reviewed_by_name: string | null;
  reporter_id: string;
  reporter_name: string;
  target_author_id: string | null;
  target_author_name: string | null;
  target_author_active: boolean | null;
  content_preview: string | null;
  target_title: string | null;
  category: string | null;
  is_flagged: boolean;
  session_status: string | null;
}

export interface ModerationSummary {
  totalPending: number;
  postPending: number;
  commentPending: number;
  resourcePending: number;
  chatPending: number;
  flaggedCount: number;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

export function timeAgo(date: string) {
  const diff = Date.now() - new Date(date).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export function formatDate(date: string) {
  return new Date(date).toLocaleDateString("en-NG", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
