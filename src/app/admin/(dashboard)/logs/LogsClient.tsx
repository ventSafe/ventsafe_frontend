"use client";

import { useState, useEffect, useCallback } from "react";
import {
  ScrollText,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  ShieldAlert,
  Clock,
  Globe,
} from "lucide-react";
import { ADMIN_API, AuthLogRecord, timeAgo } from "../../utils";

type ActionFilter = "all" | "login" | "signup";
type StatusFilter = "all" | "true" | "false";

function formatDevice(ua: string | null): string {
  if (!ua) return "Unknown device";
  if (ua.includes("Edg")) return "Edge";
  if (ua.includes("Chrome")) return "Chrome";
  if (ua.includes("Firefox")) return "Firefox";
  if (ua.includes("Safari")) return "Safari";
  if (ua.includes("Postman") || ua.includes("curl")) return "API Client";
  return ua.slice(0, 32);
}

export default function LogsClient() {
  const [logs, setLogs] = useState<AuthLogRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [summary, setSummary] = useState({
    totalLogs: 0,
    failedCount: 0,
    last24hCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);

  const [action, setAction] = useState<ActionFilter>("all");
  const [success, setSuccess] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");

  const load = useCallback(() => {
    setLoading(true);
    const params = new URLSearchParams({
      action,
      success,
      search: appliedSearch,
      page: String(page),
      limit: "25",
    });
    fetch(`${ADMIN_API}/logs?${params}`, { credentials: "include" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) {
          setLogs(d.data.logs || []);
          setTotal(d.data.total || 0);
          if (d.data.summary) setSummary(d.data.summary);
        }
      })
      .finally(() => setLoading(false));
  }, [action, success, appliedSearch, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    setPage(1);
  }, [action, success, appliedSearch]);

  return (
    <div className="p-6 md:p-8 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-ventsafe-foreground flex items-center gap-2.5">
            <ScrollText className="w-6 h-6 text-ventsafe-navy" />
            Security &amp; Auth Audit Logs
          </h1>
          <p className="text-sm text-ventsafe-foreground/55 mt-1">
            Track anonymous signups, logins, failed attempts, and IP activity across the platform.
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
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md p-4">
          <p className="text-xs font-semibold text-ventsafe-foreground/50 uppercase tracking-wider">
            Total Events
          </p>
          <p className="text-2xl font-black text-ventsafe-foreground mt-1">
            {summary.totalLogs}
          </p>
        </div>
        <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md p-4">
          <p className="text-xs font-semibold text-ventsafe-foreground/50 uppercase tracking-wider flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-blue-500" />
            Last 24 Hours
          </p>
          <p className="text-2xl font-black text-ventsafe-foreground mt-1">
            {summary.last24hCount}
          </p>
        </div>
        <div className="bg-ventsafe-card border border-red-200/70 rounded-ventsafe-md p-4">
          <p className="text-xs font-semibold text-red-600/80 uppercase tracking-wider flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-red-500" />
            Failed Auth Attempts
          </p>
          <p className="text-2xl font-black text-red-600 mt-1">
            {summary.failedCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md p-4 mb-5 flex flex-wrap items-center gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedSearch(search);
          }}
          className="relative flex-1 min-w-[220px]"
        >
          <Search className="w-4 h-4 text-ventsafe-foreground/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              if (!e.target.value) setAppliedSearch("");
            }}
            placeholder="Search anonymous ID, name, IP, or failure reason..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-ventsafe-background border border-ventsafe-border/60 rounded-ventsafe-sm text-ventsafe-foreground placeholder:text-ventsafe-foreground/40 focus:outline-none focus:border-ventsafe-navy"
          />
        </form>

        <select
          value={action}
          onChange={(e) => setAction(e.target.value as ActionFilter)}
          className="px-3 py-2 text-sm bg-ventsafe-background border border-ventsafe-border/60 rounded-ventsafe-sm text-ventsafe-foreground focus:outline-none"
        >
          <option value="all">All Actions</option>
          <option value="login">Login</option>
          <option value="signup">Signup</option>
        </select>

        <select
          value={success}
          onChange={(e) => setSuccess(e.target.value as StatusFilter)}
          className="px-3 py-2 text-sm bg-ventsafe-background border border-ventsafe-border/60 rounded-ventsafe-sm text-ventsafe-foreground focus:outline-none"
        >
          <option value="all">All Outcomes</option>
          <option value="true">Success Only</option>
          <option value="false">Failed Only</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-ventsafe-card border border-ventsafe-border/50 rounded-ventsafe-md overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-ventsafe-foreground/50">
            Loading audit logs...
          </div>
        ) : logs.length === 0 ? (
          <div className="p-12 text-center">
            <ScrollText className="w-10 h-10 text-ventsafe-foreground/25 mx-auto mb-3" />
            <p className="text-sm font-semibold text-ventsafe-foreground/75">
              No audit log entries found
            </p>
            <p className="text-xs text-ventsafe-foreground/50 mt-1">
              Try clearing your filters or wait for new login/signup activity.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-ventsafe-border/40 bg-ventsafe-muted/40 text-[11px] font-bold uppercase tracking-wider text-ventsafe-foreground/55">
                  <th className="py-3 px-4">Time</th>
                  <th className="py-3 px-4">Anonymous Account</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Outcome</th>
                  <th className="py-3 px-4">IP &amp; Client</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ventsafe-border/30 text-sm">
                {logs.map((log) => (
                  <tr
                    key={log.id}
                    className="hover:bg-ventsafe-muted/20 transition-colors"
                  >
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="text-xs font-semibold text-ventsafe-foreground">
                        {timeAgo(log.created_at)}
                      </p>
                      <p className="text-[11px] text-ventsafe-foreground/45">
                        {new Date(log.created_at).toLocaleString()}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-bold text-ventsafe-foreground">
                        {log.anonymous_name || "Unlinked / Failed"}
                      </p>
                      <p className="text-[11px] font-mono text-ventsafe-foreground/50">
                        {log.anonymous_id}
                      </p>
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase bg-ventsafe-muted text-ventsafe-foreground/80 border border-ventsafe-border/60">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {log.success ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Success
                        </span>
                      ) : (
                        <div>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
                            <XCircle className="w-3.5 h-3.5" />
                            Failed
                          </span>
                          {log.failure_reason && (
                            <p className="text-[11px] text-red-600 mt-1">
                              {log.failure_reason}
                            </p>
                          )}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <p className="text-xs font-mono text-ventsafe-foreground/80 flex items-center gap-1">
                        <Globe className="w-3 h-3 text-ventsafe-foreground/40" />
                        {log.ip_address || "unknown"}
                      </p>
                      <p className="text-[11px] text-ventsafe-foreground/50 truncate max-w-[200px]" title={log.user_agent || ""}>
                        {formatDevice(log.user_agent)}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Pagination */}
      {total > 25 && (
        <div className="flex items-center justify-between mt-4 text-xs text-ventsafe-foreground/60">
          <span>
            Showing {(page - 1) * 25 + 1}–{Math.min(page * 25, total)} of {total}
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
              disabled={page * 25 >= total}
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
