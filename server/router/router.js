/**
 * Central Main Router (router.js)
 */

const express = require("express");
const config = require("../config");

const clientRouter = require("./client.router");
const noticeRouter = require("./notice.router");
const consentRouter = require("./consent.router");
const dsrRouter = require("./dsr.router");
const grievanceRouter = require("./grievance.router");
const breachRouter = require("./breach.router");
const ropaRouter = require("./ropa.router");
const cryptoRouter = require("./crypto.router");
const authRouter = require("./auth.router");
const usersRouter = require("./users.router");
const logsRouter = require("./logs.router");
const { attachUser, enforceRopaPermissions, auditRopaMutation, auditMutation } = require("../middleware/auth.middleware");

const router = express.Router();

// Health Check
router.get("/health", (req, res) => {
  res.json({
    status: "HEALTHY",
    service: "DPDP Compliance Engine & Microservice",
    version: "2.0.0",
    act: config.act,
    timestamp: new Date().toISOString()
  });
});

// DPDP Sub-Routers
router.use("/dpdp/auth", authRouter);
router.use("/dpdp/users", usersRouter);
router.use("/dpdp/logs", logsRouter);
router.use("/dpdp/clients", attachUser, auditMutation("Client Roster"), clientRouter);
router.use("/dpdp/notice", attachUser, auditMutation("Notices & Languages"), noticeRouter);
router.use("/dpdp/consent", attachUser, auditMutation("Consent Management"), consentRouter);
router.use("/dpdp/dsr", attachUser, auditMutation("DSR & Grievances"), dsrRouter);
router.use("/dpdp/grievance", attachUser, auditMutation("DSR & Grievances"), grievanceRouter);
router.use("/dpdp/breach", attachUser, auditMutation("72-Hr Breach Triage"), breachRouter);
router.use("/dpdp/ropa", attachUser, enforceRopaPermissions, auditRopaMutation, ropaRouter);
router.use("/dpdp/crypto", attachUser, auditMutation("Crypto Sandbox"), cryptoRouter);

module.exports = router;
