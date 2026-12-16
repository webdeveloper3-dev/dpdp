const express = require("express");
const authService = require("../services/auth.service");
const auditService = require("../services/audit.service");
const { attachUser, requireAuth } = require("../middleware/auth.middleware");

const router = express.Router();

router.post("/login", async (req, res, next) => {
  try {
    const { identifier, email, password } = req.body || {};
    const loginId = identifier || email;
    if (!loginId || !password) {
      return res.status(400).json({ success: false, message: "User ID/Email and password are required" });
    }
    const result = await authService.login(loginId, password);
    if (!result) {
      return res.status(401).json({ success: false, message: "Invalid User ID/Email or password" });
    }
    await auditService.recordLog({
      user: result.user,
      actionType: "LOGIN",
      module: "Auth Session",
      recordId: result.user.user_id,
      details: `${result.user.full_name} (${result.user.role}) signed in`
    });
    return res.json({ success: true, token: result.token, user: result.user });
  } catch (err) {
    next(err);
  }
});

router.post("/logout", attachUser, requireAuth, async (req, res, next) => {
  try {
    if (req.user?.session_id) {
      await authService.revokeSession(req.user.session_id, req.user).catch(() => null);
    }
    await auditService.recordLog({
      user: req.user,
      actionType: "LOGOUT",
      module: "Auth Session",
      recordId: req.user?.session_id || req.user?.user_id,
      details: `${req.user?.full_name || req.user?.user_id} signed out`
    });
    return res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

router.get("/me", attachUser, requireAuth, (req, res) => {
  return res.json({ success: true, user: req.user });
});

module.exports = router;
