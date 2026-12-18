"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ShieldAlert,
  RefreshCw,
  Search,
  MessageSquare,
  FileText,
  BookOpen,
  MessagesSquare,
  CheckCircle2,
  XCircle,
  Trash2,
  Ban,
  UserX,
  Flag,
} from "lucide-react";
import { useAdminAuth } from "../../_context/AdminAuthContext";
import {
  ADMIN_API,
  ModerationReportItem,
  ModerationReportType,
  ModerationSummary,
  timeAgo,
} from "../../utils";

type TypeFilter = "all" | ModerationReportType;
type StatusFilter = "all" | "pending" | "resolved" | "dismissed";

const TYPE_META: Record<
  ModerationReportType,
  { label: string; badgeClass: string; icon: React.ReactNode }
> = {
  chat: {
    label: "Chat Session",
    badgeClass: "bg-cyan-100 text-cyan-800 border-cyan-200",
    icon: <MessagesSquare className="w-3.5 h-3.5" />,
  },
  post: {
    label: "Vent / Post",
    badgeClass: "bg-indigo-100 text-indigo-800 border-indigo-200",
    icon: <FileText className="w-3.5 h-3.5" />,
  },
  comment: {
    label: "Comment",
    badgeClass: "bg-purple-100 text-purple-800 border-purple-200",
    icon: <MessageSquare className="w-3.5 h-3.5" />,
  },
  resource: {
    label: "Resource",
    badgeClass: "bg-amber-100 text-amber-800 border-amber-200",
    icon: <BookOpen className="w-3.5 h-3.5" />,
  },
};

const STATUS_BADGE: Record<string, string> = {
  pending: "bg-red-100 text-red-700 border-red-200",
  reviewed: "bg-blue-100 text-blue-700 border-blue-200",
  resolved: "bg-emerald-100 text-emerald-700 border-emerald-200",
  dismissed: "bg-slate-100 text-slate-600 border-slate-200",
};

export default function ModerationClient() {
  const { isSuperAdmin } = useAdminAuth();

  const [reports, setReports] = useState<ModerationReportItem[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState<ModerationSummary>({
    totalPending: 0,
    postPending: 0,
    commentPending: 0,
    resourcePending: 0,
    chatPending: 0,
    flaggedCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [type, setType] = useState<TypeFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("pending");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [notesById, setNotesById] = useState<Record<string, string>>({});

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({
      type,
      status,
      search: appliedSearch,
      page: String(page),
      limit: "20",
    });
    fetch(`${ADMIN_API}/moderation?${params}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          setReports(d.data.reports || []);
          setTotal(d.data.total || 0);
          if (d.data.summary) setSummary(d.data.summary);
        }
      })
      .finally(() => setLoading(false));
  }, [type, status, appliedSearch, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [type, status, appliedSearch]);

  const runAction = async (
    report: ModerationReportItem,
    action: "dismiss" | "resolve" | "remove_content" | "block_chat" | "deactivate_user",
  ) => {
    const key = `${report.id}:${action}`;
    setActionLoading(key);
    setFeedback(null);
    try {
      const res = await fetch(`${ADMIN_API}/moderation/${report.type}/${report.id}/action`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          adminNote: notesById[report.id] || undefined,
        }),
      });
      const data = await res.json();
      if (!data.success) {
        setFeedback(data.message || "Action failed.");
        return;
      }
      setFeedback(data.message || "Moderation action applied.");
      load();
    } catch {
      setFeedback("Network error while applying moderation action.");
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ventsafe-foreground flex items-center gap-2.5">
            <ShieldAlert className="w-6 h-6 text-red-500" />
            Unified Moderation Center
          </h1>
          <p className="text-sm text-ventsafe-foreground/55 mt-1">
            Triage and resolve reported posts, comments, resources, and encrypted chat sessions.
          </p>
        </div>
        <button
          onClick={load}
          className="flex items-center gap-2 px-4 py-2 rounded-ventsafe-sm border border-ventsafe-border bg-ventsafe-card text-xs font-semibold text-ventsafe-foreground/80 hover:border-ventsafe-navy transition-colors cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-6">
        <div className="bg-ventsafe-card border border-red-200/80 rounded-ventsafe-md p-4">
          <p className="text-[11px] font-bold text-red-600/80 uppercase tracking-wider">Pending Total</p>
          <p className="text-2xl font-black text-red-600 mt-1">{summary.totalPending}</p>
        </div>
        <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md p-4">
          <p className="text-[11px] font-bold text-ventsafe-foreground/50 uppercase tracking-wider">Chat Reports</p>
          <p className="text-2xl font-black text-ventsafe-foreground mt-1">{summary.chatPending}</p>
        </div>
        <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md p-4">
          <p className="text-[11px] font-bold text-ventsafe-foreground/50 uppercase tracking-wider">Post Reports</p>
          <p className="text-2xl font-black text-ventsafe-foreground mt-1">{summary.postPending}</p>
        </div>
        <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md p-4">
          <p className="text-[11px] font-bold text-ventsafe-foreground/50 uppercase tracking-wider">Comment Reports</p>
          <p className="text-2xl font-black text-ventsafe-foreground mt-1">{summary.commentPending}</p>
        </div>
        <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md p-4">
          <p className="text-[11px] font-bold text-ventsafe-foreground/50 uppercase tracking-wider">Resource Reports</p>
          <p className="text-2xl font-black text-ventsafe-foreground mt-1">{summary.resourcePending}</p>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div className="mb-4 px-4 py-3 rounded-ventsafe-sm bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)} className="underline ml-3 cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md p-4 mb-5 flex flex-wrap items-center gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["all", "chat", "post", "comment", "resource"] as TypeFilter[]).map((t) => (
            <button
              key={t}
              onClick={() => setType(t)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer capitalize ${
                type === t
                  ? "bg-ventsafe-foreground text-ventsafe-background border-ventsafe-foreground"
                  : "bg-ventsafe-background border-ventsafe-border/60 text-ventsafe-foreground/70 hover:border-ventsafe-navy"
              }`}
            >
              {t === "all" ? "All Types" : `${t}s`}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(search);
          }}
          className="relative flex-1 min-w-[200px]"
        >
          <Search className="w-4 h-4 text-ventsafe-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (!e.target.value) setAppliedSearch("");
            }}
            placeholder="Search reason, content, or anonymous name..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-ventsafe-background border border-ventsafe-border/60 rounded-ventsafe-sm text-ventsafe-foreground placeholder:text-ventsafe-foreground/40 focus:outline-none focus:border-ventsafe-navy"
          />
        </form>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as StatusFilter)}
          className="px-3 py-2 text-sm bg-ventsafe-background border border-ventsafe-border/60 rounded-ventsafe-sm text-ventsafe-foreground focus:outline-none"
        >
          <option value="pending">Pending</option>
          <option value="resolved">Resolved</option>
          <option value="dismissed">Dismissed</option>
          <option value="all">All Statuses</option>
        </select>
      </div>

      {/* Reports Queue */}
      {loading ? (
        <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md p-10 text-center text-sm text-ventsafe-foreground/50">
          Loading moderation queue...
        </div>
      ) : reports.length === 0 ? (
        <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md p-12 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <p className="text-sm font-semibold text-ventsafe-foreground/80">
            Moderation queue is clear
          </p>
          <p className="text-xs text-ventsafe-foreground/50 mt-1">
            No {status === "all" ? "" : status} reports match the current filters.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {reports.map((r) => {
            const meta = TYPE_META[r.type];
            const isBusy = actionLoading?.startsWith(`${r.id}:`) ?? false;

            return (
              <div
                key={`${r.type}-${r.id}`}
                className="bg-ventsafe-card border border-ventsafe-border/60 rounded-ventsafe-md p-5 space-y-4"
              >
                {/* Top row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}>
                      {meta.icon}
                      {meta.label}
                    </span>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase border ${STATUS_BADGE[r.status] || STATUS_BADGE.pending}`}>
                      {r.status}
                    </span>
                    {r.is_flagged && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                        <Flag className="w-3 h-3" /> Auto-Flagged
                      </span>
                    )}
                    {r.category && r.category !== "chat_session" && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-ventsafe-muted text-ventsafe-foreground/65 capitalize">
                        {r.category}
                      </span>
                    )}
                  </div>
                  <span className="text-xs text-ventsafe-foreground/50">
                    Reported {timeAgo(r.created_at)}
                  </span>
                </div>

                {/* Parties & Reason */}
                <div className="grid md:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-ventsafe-muted/35 border border-ventsafe-border/40">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-ventsafe-foreground/50 mb-1">
                      Report Reason
                    </p>
                    <p className="text-sm font-semibold text-ventsafe-foreground">{r.reason}</p>
                    <p className="text-[11px] text-ventsafe-foreground/55 mt-1.5">
                      Reporter: <span className="font-semibold">{r.reporter_name}</span>
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-ventsafe-muted/35 border border-ventsafe-border/40">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-ventsafe-foreground/50 mb-1">
                      Reported {r.type === "chat" ? "Participant & Session" : "Content & Author"}
                    </p>
                    {r.target_title && (
                      <p className="text-xs font-bold text-ventsafe-foreground mb-1">{r.target_title}</p>
                    )}
                    <p className="text-xs text-ventsafe-foreground/80 line-clamp-3">
                      {r.content_preview || "(No preview)"}
                    </p>
                    <p className="text-[11px] text-ventsafe-foreground/55 mt-1.5 flex items-center gap-2">
                      <span>
                        Account: <span className="font-semibold">{r.target_author_name || "Unknown"}</span>
                      </span>
                      {r.target_author_active === false && (
                        <span className="text-red-600 font-bold">(Deactivated)</span>
                      )}
                      {r.session_status && (
                        <span className="uppercase text-[10px] font-bold px-1.5 py-0.5 rounded bg-ventsafe-card border border-ventsafe-border">
                          Session: {r.session_status}
                        </span>
                      )}
                    </p>
                  </div>
                </div>

                {/* Admin note + Actions */}
                {r.status === "pending" ? (
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={notesById[r.id] || ""}
                      onChange={(e) => setNotesById((prev) => ({ ...prev, [r.id]: e.target.value }))}
                      placeholder="Optional moderator note..."
                      className="flex-1 px-3 py-2 text-xs bg-ventsafe-background border border-ventsafe-border/60 rounded-ventsafe-sm text-ventsafe-foreground placeholder:text-ventsafe-foreground/40 focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        disabled={isBusy}
                        onClick={() => void runAction(r, "dismiss")}
                        className="px-3 py-2 rounded-ventsafe-sm border border-ventsafe-border text-xs font-semibold text-ventsafe-foreground/80 hover:bg-ventsafe-muted flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Dismiss
                      </button>
                      <button
                        disabled={isBusy}
                        onClick={() => void runAction(r, "resolve")}
                        className="px-3 py-2 rounded-ventsafe-sm bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                      </button>
                      {r.type === "chat" ? (
                        r.session_status !== "blocked" && (
                          <button
                            disabled={isBusy}
                            onClick={() => void runAction(r, "block_chat")}
                            className="px-3 py-2 rounded-ventsafe-sm bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                          >
                            <Ban className="w-3.5 h-3.5" /> Block Chat
                          </button>
                        )
                      ) : (
                        <button
                          disabled={isBusy}
                          onClick={() => void runAction(r, "remove_content")}
                          className="px-3 py-2 rounded-ventsafe-sm bg-red-600 hover:bg-red-700 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove Content
                        </button>
                      )}
                      {isSuperAdmin && r.target_author_active !== false && (
                        <button
                          disabled={isBusy}
                          onClick={() => void runAction(r, "deactivate_user")}
                          className="px-3 py-2 rounded-ventsafe-sm border border-red-300 bg-red-50 text-red-700 hover:bg-red-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
                        >
                          <UserX className="w-3.5 h-3.5" /> Deactivate User
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-ventsafe-foreground/55 flex flex-wrap items-center gap-3 pt-1">
                    {r.reviewed_by_name && <span>Reviewed by @{r.reviewed_by_name}</span>}
                    {r.reviewed_at && <span>{new Date(r.reviewed_at).toLocaleString()}</span>}
                    {r.admin_note && <span className="italic">Note: &ldquo;{r.admin_note}&rdquo;</span>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {total > 20 && (
        <div className="flex items-center justify-between mt-4 text-xs text-ventsafe-foreground/60">
          <span>
            Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total}
          </span>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-ventsafe-sm border border-ventsafe-border bg-ventsafe-card disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <button
              disabled={page * 20 >= total}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-ventsafe-sm border border-ventsafe-border bg-ventsafe-card disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
