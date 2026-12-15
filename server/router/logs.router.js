const express = require("express");
const auditService = require("../services/audit.service");
const authService = require("../services/auth.service");
const { attachUser, requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/", attachUser, requireAuth, async (req, res, next) => {
  try {
    if (!["SUPER_ADMIN", "ENTITY_ADMIN"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Admin access required to view audit logs" });
    }
    const logs = await auditService.getLogsForUser(req.user);
    return res.json({ success: true, count: logs.length, logs });
  } catch (err) {
    next(err);
  }
});

router.post("/", attachUser, requireAuth, async (req, res, next) => {
  try {
    const { actionType, module, recordId, entityId, details } = req.body || {};
    if (!actionType || !module) {
      return res.status(400).json({ success: false, message: "actionType and module are required" });
    }
    await auditService.recordLog({
      user: req.user,
      entityId: entityId || null,
      actionType: String(actionType).toUpperCase(),
      module,
      recordId: recordId || null,
      details: details || ""
    });
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get("/sessions", attachUser, requireAuth, async (req, res, next) => {
  try {
    if (!["SUPER_ADMIN", "ENTITY_ADMIN"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Admin access required to view sessions" });
    }
    const sessions = await authService.getSessionsForUser(req.user);
    return res.json({
      success: true,
      current_session_id: req.user.session_id || null,
      count: sessions.length,
      sessions
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/sessions/:sessionId", attachUser, requireAuth, async (req, res, next) => {
  try {
    if (!["SUPER_ADMIN", "ENTITY_ADMIN"].includes(req.user.role)) {
      return res.status(403).json({ success: false, message: "Admin access required to revoke sessions" });
    }
    const revoked = await authService.revokeSession(req.params.sessionId, req.user);
    await auditService.recordLog({
      user: req.user,
      actionType: "LOGOUT",
      module: "Auth Session",
      recordId: revoked.session_id,
      details: `${req.user.full_name} logged out session ${revoked.session_id} (${revoked.user_name})`
    });
    return res.json({
      success: true,
      message: `Session ${revoked.session_id} logged out`,
      revoked_self: req.user.session_id === revoked.session_id
    });
  } catch (err) {
    if (err.status) {
      return res.status(err.status).json({ success: false, message: err.message });
    }
    next(err);
  }
});

module.exports = router;
