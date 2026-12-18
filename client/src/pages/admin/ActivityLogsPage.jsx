import React, { useEffect, useState } from "react";
import { Activity, LogOut, RefreshCw, Search, Users } from "lucide-react";
import { API_BASE } from "../../config";
import PageHeader from "../../components/ui/PageHeader";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import { SkeletonTable } from "../../components/ui/Skeleton";
import { useToast } from "../../components/ui/Toast";

const ACTION_BADGE = {
  LOGIN: "accent",
  LOGOUT: "neutral",
  CREATE: "success",
  UPDATE: "warning",
  DELETE: "danger"
};

export default function ActivityLogsPage({ currentUser, onForceLogout, subTab: controlledSubTab, setSubTab: onSubTabChange }) {
  const { addToast } = useToast();
  const [internalSection, setInternalSection] = useState("sessions");
  const section = controlledSubTab || internalSection;
  const setSection = (next) => {
    setInternalSection(next);
    onSubTabChange?.(next);
  };
  const [logs, setLogs] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [revokingId, setRevokingId] = useState(null);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("ALL");

  const loadLogs = async () => {
    setLoading(true);
    try {
      const [logsRes, sessionsRes] = await Promise.all([
        fetch(`${API_BASE}/dpdp/logs`),
        fetch(`${API_BASE}/dpdp/logs/sessions`)
      ]);
      const [logsJson, sessionsJson] = await Promise.all([logsRes.json(), sessionsRes.json()]);
      if (logsJson.success) setLogs(logsJson.logs || []);
      else addToast(logsJson.message || "Failed to load logs", "error");

      if (sessionsJson.success) {
        setSessions(sessionsJson.sessions || []);
        setCurrentSessionId(sessionsJson.current_session_id || null);
      }
    } catch (_) {
      addToast("Cannot reach server for audit logs", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLogs();
  }, [currentUser?.user_id]);

  const handleLogoutSession = async (session) => {
    setRevokingId(session.session_id);
    try {
      const res = await fetch(`${API_BASE}/dpdp/logs/sessions/${encodeURIComponent(session.session_id)}`, {
        method: "DELETE"
      });
      const j = await res.json();
      if (!res.ok || !j.success) {
        addToast(j.message || "Failed to logout session", "error");
        return;
      }
      addToast(j.message || `Logged out ${session.user_name}`, "success");
      if (j.revoked_self && onForceLogout) {
        onForceLogout();
        return;
      }
      await loadLogs();
    } catch (_) {
      addToast("Cannot reach server to revoke session", "error");
    } finally {
      setRevokingId(null);
    }
  };

  const matchesSearch = (l) =>
    !search.trim() ||
    l.user_name?.toLowerCase().includes(search.toLowerCase()) ||
    l.user_id?.toLowerCase().includes(search.toLowerCase()) ||
    l.user_role?.toLowerCase().includes(search.toLowerCase()) ||
    l.session_id?.toLowerCase().includes(search.toLowerCase()) ||
    l.module?.toLowerCase().includes(search.toLowerCase()) ||
    l.record_id?.toLowerCase().includes(search.toLowerCase()) ||
    l.details?.toLowerCase().includes(search.toLowerCase()) ||
    l.entity_id?.toLowerCase().includes(search.toLowerCase());

  const filteredSessions = sessions.filter(matchesSearch);
  const activeSessionCount = sessions.filter((s) => s.is_active).length;

  const activityLogs = logs
    .filter((l) => l.action_type !== "LOGIN")
    .filter((l) => actionFilter === "ALL" || l.action_type === actionFilter)
    .filter(matchesSearch);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Activity}
        badge={currentUser?.role === "SUPER_ADMIN" ? "All Activity" : "Entity Scoped"}
        title="Activity & Audit Logs"
        description="Manage user login sessions or review all create, update, and delete activities."
        action={
          <Button variant="secondary" size="sm" onClick={loadLogs}>
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh Logs
          </Button>
        }
      />

      {/* Section Switcher: User Sessions vs All Activities */}
      <div className="flex flex-wrap items-center gap-2 border-b border-hairline pb-3">
        <button
          type="button"
          onClick={() => setSection("sessions")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-colors ${
            section === "sessions"
              ? "bg-brand text-white shadow-sm"
              : "bg-surface border border-hairline text-ink-secondary hover:bg-hover"
          }`}
        >
          <Users className="w-4 h-4" />
          <span>User Sessions</span>
          <span
            className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${
              section === "sessions" ? "bg-white/20 text-white" : "bg-subtle text-ink-muted"
            }`}
          >
            {activeSessionCount} Active
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSection("activities")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-[13px] font-medium transition-colors ${
            section === "activities"
              ? "bg-brand text-white shadow-sm"
              : "bg-surface border border-hairline text-ink-secondary hover:bg-hover"
          }`}
        >
          <Activity className="w-4 h-4" />
          <span>All Activities</span>
          <span
            className={`px-1.5 py-0.5 rounded text-[11px] font-mono ${
              section === "activities" ? "bg-white/20 text-white" : "bg-subtle text-ink-muted"
            }`}
          >
            {logs.filter((l) => l.action_type !== "LOGIN").length}
          </span>
        </button>
      </div>

      {/* SECTION 1: USER SESSIONS */}
      {section === "sessions" && (
          <div className="bg-surface border border-hairline rounded-xl shadow-soft overflow-hidden">
            <div className="px-5 py-3.5 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-[14px] font-semibold text-ink-primary">User Sessions</h3>
                <p className="text-[12px] text-ink-muted">
                  View active and past login sessions. Click Logout to terminate any user&apos;s session immediately.
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search user, role, session..."
                    className="h-8 pl-8 pr-3 w-56 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                  />
                </div>
                <Badge variant="neutral">{filteredSessions.length} Sessions</Badge>
              </div>
            </div>

            {loading ? (
              <div className="p-4">
                <SkeletonTable rows={5} cols={5} />
              </div>
            ) : filteredSessions.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={Users}
                  title="No user sessions recorded"
                  description="Sign-in sessions will appear here whenever a user logs in."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                    <tr>
                      <th className="py-3 px-4 font-semibold">Started</th>
                      <th className="py-3 px-4 font-semibold">Session / User</th>
                      <th className="py-3 px-4 font-semibold">Role</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {filteredSessions.map((s) => {
                      const isCurrent = currentSessionId && s.session_id === currentSessionId;
                      return (
                        <tr key={s.session_id} className="hover:bg-hover/70 transition-colors">
                          <td className="py-3 px-4 font-mono text-[11.5px] text-ink-muted whitespace-nowrap tabular-nums">
                            {s.created_at ? new Date(s.created_at).toLocaleString() : "—"}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <span className="font-medium text-ink-primary">{s.user_name || s.user_id}</span>
                              {isCurrent && <Badge variant="success">Current Session</Badge>}
                            </div>
                            <div className="text-[11px] font-mono text-ink-muted">
                              {s.session_id} • {s.user_id}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <Badge variant={s.user_role === "SUPER_ADMIN" ? "accent" : "neutral"}>{s.user_role}</Badge>
                          </td>
                          <td className="py-3 px-4">
                            {s.is_active ? (
                              <Badge variant="success">ACTIVE</Badge>
                            ) : (
                              <div>
                                <Badge variant="neutral">LOGGED OUT</Badge>
                                {s.revoked_at && (
                                  <div className="text-[11px] text-ink-muted mt-0.5">
                                    {new Date(s.revoked_at).toLocaleString()}
                                    {s.revoked_by ? ` • by ${s.revoked_by}` : ""}
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right">
                            {s.is_active ? (
                              <button
                                type="button"
                                disabled={revokingId === s.session_id}
                                onClick={() => handleLogoutSession(s)}
                                title={isCurrent ? "Logout Me" : "Logout User"}
                                aria-label={isCurrent ? "Logout Me" : "Logout User"}
                                className="inline-flex items-center justify-center w-7 h-7 rounded border border-hairline bg-surface text-ink-secondary hover:text-rose-700 hover:border-rose-300 hover:bg-rose-50 dark:hover:text-rose-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-500/10 transition-colors disabled:opacity-50"
                              >
                                <LogOut className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded text-[11.5px] font-medium bg-subtle text-ink-muted">
                                Logged Out
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
      )}

      {/* SECTION 2: ALL ACTIVITIES */}
      {section === "activities" && (
        <div className="bg-surface border border-hairline rounded-xl shadow-soft overflow-hidden">
          <div className="px-5 py-3.5 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {["ALL", "CREATE", "UPDATE", "DELETE"].map((act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => setActionFilter(act)}
                  className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors ${
                    actionFilter === act
                      ? "bg-brand text-white"
                      : "bg-subtle text-ink-secondary hover:bg-hover"
                  }`}
                >
                  {act}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search user, module, entity, ID..."
                  className="h-8 pl-8 pr-3 w-60 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>
              <Badge variant="neutral">{activityLogs.length} Events</Badge>
            </div>
          </div>

          {loading ? (
            <div className="p-4">
              <SkeletonTable rows={6} cols={5} />
            </div>
          ) : activityLogs.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Activity}
                title="No data activities yet"
                description="Creates, updates, and deletes across RoPA modules and users will appear here."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                  <tr>
                    <th className="py-3 px-4 font-semibold">Time</th>
                    <th className="py-3 px-4 font-semibold">User</th>
                    <th className="py-3 px-4 font-semibold">Action</th>
                    <th className="py-3 px-4 font-semibold">Module / Entity</th>
                    <th className="py-3 px-4 font-semibold">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {activityLogs.map((l) => (
                    <tr key={l.log_id} className="hover:bg-hover/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-[11.5px] text-ink-muted whitespace-nowrap tabular-nums">
                        {l.created_at ? new Date(l.created_at).toLocaleString() : "—"}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-ink-primary">{l.user_name || l.user_id}</div>
                        <div className="text-[11px] font-mono text-ink-muted">
                          {l.user_id} • {l.user_role}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={ACTION_BADGE[l.action_type] || "neutral"}>{l.action_type}</Badge>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-ink-primary">{l.module}</div>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {l.entity_id && <Badge variant="neutral">{l.entity_id}</Badge>}
                          {l.record_id && <span className="font-mono text-[11px] text-brand">{l.record_id}</span>}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-ink-secondary max-w-md">{l.details}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
