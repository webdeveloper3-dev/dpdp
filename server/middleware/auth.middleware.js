const authService = require("../services/auth.service");
const auditService = require("../services/audit.service");

async function attachUser(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : null;
    if (token) {
      const payload = authService.verifyToken(token);
      if (payload?.user_id) {
        if (payload.session_id) {
          const active = await authService.isSessionActive(payload.session_id);
          if (!active) return next();
        }
        const user = await authService.getUserById(payload.user_id);
        if (user) {
          req.user = { ...user, session_id: payload.session_id || null };
        }
      }
    }
  } catch (_) {}
  next();
}

function requireAuth(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }
  next();
}

function requireSuperAdmin(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: "Authentication required" });
  }
  if (req.user.role !== "SUPER_ADMIN") {
    return res.status(403).json({ success: false, message: "Super Admin access required" });
  }
  next();
}

const ROPA_PAGE_MAP = {
  entity: { page: "gov-org", section: "entities" },
  company: { page: "gov-org", section: "companies" },
  department: { page: "gov-org", section: "departments" },
  function: { page: "gov-org", section: "functions" },
  process: { page: "gov-org", section: "processes" },
  catalog: { page: "gov-data", section: "02" },
  application: { page: "gov-data", section: "03" },
  processor: { page: "gov-data", section: "10" },
  storage: { page: "gov-data", section: "04" },
  lineage: { page: "gov-data", section: "lineage" },
  "collection-point": { page: "gov-collection", section: "05" },
  "principal-category": { page: "gov-collection", section: "06" },
  purpose: { page: "gov-collection", section: "07" },
  "retention-rule": { page: "gov-rules", section: "08" },
  "disposal-log": { page: "gov-rules", section: "08" },
  "access-matrix": { page: "gov-rules", section: "09" },
  "security-safeguard": { page: "gov-rules", section: "12" }
};

function enforceRopaPermissions(req, res, next) {
  if (!req.user || req.user.role === "SUPER_ADMIN") return next();

  const method = req.method.toUpperCase();
  const resource = (req.path || "").split("/").filter(Boolean)[0] || "";
  const mapping = ROPA_PAGE_MAP[resource];
  const pagePerm = mapping && req.user.permissions ? req.user.permissions[mapping.page] : null;
  const effPerm = pagePerm?.sections?.[mapping.section] || pagePerm;

  if (effPerm) {
    if (method === "GET") {
      // Allow GET on org hierarchy reference endpoints if user has view on any gov-org section
      const isOrgHierarchyRead = mapping.page === "gov-org" && Object.values(pagePerm?.sections || {}).some((s) => s?.view);
      if (!effPerm.view && !isOrgHierarchyRead) {
        return res.status(403).json({ success: false, message: `View access denied for ${mapping.page}/${mapping.section}` });
      }
    }
    if (method === "POST" && !effPerm.create) {
      return res.status(403).json({ success: false, message: `Create access denied for ${mapping.page}/${mapping.section}` });
    }
    if ((method === "PUT" || method === "PATCH") && !effPerm.edit) {
      return res.status(403).json({ success: false, message: `Edit access denied for ${mapping.page}/${mapping.section}` });
    }
    if (method === "DELETE" && !effPerm.delete) {
      return res.status(403).json({ success: false, message: `Delete access denied for ${mapping.page}/${mapping.section}` });
    }
  } else {
    if (req.user.role === "VIEWER" && ["POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      return res.status(403).json({ success: false, message: "Viewer role has read-only access" });
    }
    if (req.user.role === "EDITOR" && method === "DELETE") {
      return res.status(403).json({ success: false, message: "Editor role cannot delete records" });
    }
  }

  const assigned = req.user.assigned_entities || [];
  if (!assigned.includes("*")) {
    const targetEntity = req.body?.entity_id || req.query?.entity_id;
    if (targetEntity && !assigned.includes(targetEntity)) {
      return res.status(403).json({ success: false, message: `Access denied for Entity ${targetEntity}` });
    }
  }

  const assignedCompanies = req.user.assigned_companies || [];
  if (!assignedCompanies.includes("*")) {
    const targetCompany = req.body?.company_id || req.query?.company_id;
    if (targetCompany && !assignedCompanies.includes(targetCompany)) {
      return res.status(403).json({ success: false, message: `Access denied for Company ${targetCompany}` });
    }
  }

  const assignedDepartments = req.user.assigned_departments || [];
  if (!assignedDepartments.includes("*")) {
    const targetDept = req.body?.department_id || req.query?.department_id;
    if (targetDept && !assignedDepartments.includes(targetDept)) {
      return res.status(403).json({ success: false, message: `Access denied for Department ${targetDept}` });
    }
  }

  const assignedFunctions = req.user.assigned_functions || [];
  if (!assignedFunctions.includes("*")) {
    const targetFn = req.body?.function_id || req.query?.function_id;
    if (targetFn && !assignedFunctions.includes(targetFn)) {
      return res.status(403).json({ success: false, message: `Access denied for Function ${targetFn}` });
    }
  }

  next();
}

function auditMutation(modulePrefix = "RoPA") {
  return (req, res, next) => {
    const method = req.method.toUpperCase();
    if (!["POST", "PUT", "PATCH", "DELETE"].includes(method)) return next();

    res.on("finish", () => {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const parts = (req.path || "").split("/").filter(Boolean);
        const resource = parts[0] || modulePrefix.toLowerCase();
        const paramId = parts[1] || null;
        const body = req.body || {};
        const recordId =
          paramId ||
          body.entity_id ||
          body.company_id ||
          body.department_id ||
          body.function_id ||
          body.process_id ||
          body.item_id ||
          body.app_id ||
          body.storage_id ||
          body.point_id ||
          body.category_id ||
          body.purpose_id ||
          body.rule_id ||
          body.matrix_id ||
          body.processor_id ||
          body.third_party_id ||
          body.safeguard_id ||
          body.lineage_id ||
          body.notice_id ||
          body.consent_id ||
          body.request_id ||
          body.ticket_id ||
          body.incident_id ||
          body.tenant_id ||
          body.principal_id ||
          body.principalId ||
          null;
        const label =
          body.entity_name ||
          body.company_name ||
          body.department_name ||
          body.function_name ||
          body.process_name ||
          body.data_element_name ||
          body.app_name ||
          body.storage_name ||
          body.point_name ||
          body.category_name ||
          body.purpose_code ||
          body.trigger_event ||
          body.role_name ||
          body.processor_name ||
          body.nominee_name ||
          body.safeguard_title ||
          body.responsible_role ||
          body.client_name ||
          body.title ||
          body.notice_title ||
          body.request_type ||
          body.requestType ||
          body.subject ||
          recordId ||
          resource;

        const actionType = method === "DELETE" ? "DELETE" : method === "PUT" || method === "PATCH" ? "UPDATE" : "CREATE";
        const moduleName = modulePrefix === "RoPA" ? `RoPA: ${resource}` : `${modulePrefix}${parts[0] ? `: ${parts[0]}` : ""}`;
        auditService.recordLog({
          user: req.user,
          entityId: body.entity_id || req.query?.entity_id || null,
          actionType,
          module: moduleName,
          recordId,
          details: `${actionType} ${resource} — ${label}`
        });
      }
    });
    next();
  };
}

const auditRopaMutation = auditMutation("RoPA");

module.exports = {
  attachUser,
  requireAuth,
  requireSuperAdmin,
  enforceRopaPermissions,
  auditRopaMutation,
  auditMutation
};
