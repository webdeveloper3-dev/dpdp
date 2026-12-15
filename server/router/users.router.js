const express = require("express");
const authService = require("../services/auth.service");
const auditService = require("../services/audit.service");
const { attachUser, requireSuperAdmin } = require("../middleware/auth.middleware");

const router = express.Router();

router.use(attachUser);
router.use(requireSuperAdmin);

router.get("/", async (req, res, next) => {
  try {
    const users = await authService.listUsers();
    return res.json({ success: true, count: users.length, users });
  } catch (err) {
    next(err);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const { full_name, email } = req.body || {};
    if (!full_name || !email) {
      return res.status(400).json({ success: false, message: "Full name and email are required" });
    }
    const user = await authService.createUser(req.body);
    await auditService.recordLog({
      user: req.user,
      actionType: "CREATE",
      module: "Users & Access",
      recordId: user.user_id,
      details: `Created user ${user.full_name} (${user.role})`
    });
    return res.status(201).json({ success: true, user });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.put("/:userId", async (req, res, next) => {
  try {
    const user = await authService.updateUser(req.params.userId, req.body);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    await auditService.recordLog({
      user: req.user,
      actionType: "UPDATE",
      module: "Users & Access",
      recordId: user.user_id,
      details: `Updated user ${user.full_name} (${user.role})`
    });
    return res.json({ success: true, user });
  } catch (err) {
    next(err);
  }
});

router.delete("/:userId", async (req, res, next) => {
  try {
    if (req.user?.user_id === req.params.userId) {
      return res.status(400).json({ success: false, message: "Cannot delete your own active Super Admin account" });
    }
    await authService.deleteUser(req.params.userId);
    await auditService.recordLog({
      user: req.user,
      actionType: "DELETE",
      module: "Users & Access",
      recordId: req.params.userId,
      details: `Deleted user ${req.params.userId}`
    });
    return res.json({ success: true, message: `User ${req.params.userId} deleted` });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
