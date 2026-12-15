const db = require("../database/db");

class AuditService {
  async recordLog({ user, entityId = null, actionType, module, recordId = null, details = "" }) {
    try {
      const logId = `LOG-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
      await db.insert("dpdp_audit_logs", {
        log_id: logId,
        user_id: user?.user_id || "SYSTEM",
        user_name: user?.full_name || "System",
        user_role: user?.role || "SYSTEM",
        entity_id: entityId || null,
        action_type: actionType,
        module,
        record_id: recordId ? String(recordId) : null,
        details: String(details || ""),
        created_at: new Date().toISOString()
      });
    } catch (_) {}
  }

  async getLogsForUser(user) {
    const all = await db.all("dpdp_audit_logs");
    const sorted = [...all].sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );

    if (!user || user.role === "SUPER_ADMIN") {
      return sorted;
    }

    const assigned = user.assigned_entities || [];
    if (assigned.includes("*")) return sorted;

    return sorted.filter(
      (log) =>
        log.user_id === user.user_id ||
        (log.entity_id && assigned.includes(log.entity_id))
    );
  }
}

module.exports = new AuditService();
