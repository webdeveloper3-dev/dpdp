import { API_BASE } from "../config";

const TOKEN_KEY = "dpdp_auth_token";
const USER_KEY = "dpdp_auth_user";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || null;
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function setAuthSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export const PORTAL_MODULES = [
  {
    module: "DPDP Governance Portal",
    pages: [
      { id: "gov-org", label: "1. Organization (Entity, Dept, Process)", description: "Manage entities, campuses, departments, functions & processes" },
      { id: "gov-data", label: "2. Data & Storage (PII, Apps, Lineage)", description: "Catalog PII fields, vendors, applications, storage & lineage" },
      { id: "gov-collection", label: "3. Collection & Purpose (Forms, Purposes)", description: "Collection channels, user groups, purposes & processing activities" },
      { id: "gov-rules", label: "4. Rules & Safeguards (Retention, RBAC, DPAs)", description: "Retention rules, access matrix, vendor DPAs & security controls" },
      { id: "data-flow", label: "Visual Data Flow", description: "Interactive end-to-end data flow diagram & lifecycle explorer" }
    ]
  },
  {
    module: "Consent Management Portal",
    pages: [
      { id: "notices", label: "Notices & 24 Languages", description: "Section 5 privacy notices, approval copy & multilingual editor" },
      { id: "consent", label: "Consent Simulator", description: "Live Section 6 & 9 VPC consent collection & receipts" },
      { id: "privacy", label: "User Privacy Center", description: "Lookup user consents, withdraw & download receipts" },
      { id: "dsr", label: "DSR & Grievances", description: "Data principal access, correction, erasure & grievance tickets" }
    ]
  },
  {
    module: "Security & SDK",
    pages: [
      { id: "crypto", label: "Crypto Sandbox", description: "AES-256-GCM encryption & blind-index hashing tester" },
      { id: "breach", label: "72-Hr Breach Triage", description: "Incident reporting & DPBI notification triage" },
      { id: "integration", label: "SDK Integration", description: "API endpoints, middleware & SDK integration guide" }
    ]
  },
  {
    module: "Admin & Master",
    pages: [
      { id: "activity-logs", label: "Activity & Audit Logs", description: "View active user sessions, terminate sessions & audit trail" },
      { id: "master-data", label: "Dropdown Masters", description: "Manage configurable dropdown options & master lists" },
      { id: "admin-users", label: "Users & Access", description: "Create users, assign entities & manage page permissions" }
    ]
  }
];

export const ALL_PORTAL_PAGES = PORTAL_MODULES.flatMap((m) => m.pages);

export function getDefaultPermissionsForRole(role) {
  const perms = {};
  for (const page of ALL_PORTAL_PAGES) {
    if (role === "SUPER_ADMIN") {
      perms[page.id] = { view: true, create: true, edit: true, delete: true };
    } else if (role === "ENTITY_ADMIN") {
      const restricted = page.id === "admin-users" || ["crypto", "breach", "integration"].includes(page.id);
      perms[page.id] = restricted
        ? { view: false, create: false, edit: false, delete: false }
        : { view: true, create: true, edit: true, delete: true };
    } else if (role === "EDITOR") {
      const allowed = ["gov-org", "gov-data", "gov-collection", "gov-rules", "data-flow", "notices", "consent", "privacy", "dsr"].includes(page.id);
      perms[page.id] = allowed
        ? { view: true, create: true, edit: true, delete: false }
        : { view: false, create: false, edit: false, delete: false };
    } else {
      const allowed = ["gov-org", "gov-data", "gov-collection", "gov-rules", "data-flow"].includes(page.id);
      perms[page.id] = allowed
        ? { view: true, create: false, edit: false, delete: false }
        : { view: false, create: false, edit: false, delete: false };
    }
  }
  return perms;
}

export function hasPagePermission(user, pageId, action = "view") {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (user.permissions && user.permissions[pageId]) {
    return Boolean(user.permissions[pageId][action]);
  }
  const defaults = getDefaultPermissionsForRole(user.role);
  return Boolean(defaults[pageId]?.[action]);
}

export function canCreateOrEdit(user, pageId = null) {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (pageId && user.permissions?.[pageId]) {
    return Boolean(user.permissions[pageId].create || user.permissions[pageId].edit);
  }
  return ["SUPER_ADMIN", "ENTITY_ADMIN", "EDITOR"].includes(user.role);
}

export function canDeleteRecords(user, pageId = null) {
  if (!user) return false;
  if (user.role === "SUPER_ADMIN") return true;
  if (pageId && user.permissions?.[pageId]) {
    return Boolean(user.permissions[pageId].delete);
  }
  return ["SUPER_ADMIN", "ENTITY_ADMIN"].includes(user.role);
}

export function isEntityAllowed(user, entityId) {
  if (!user || user.role === "SUPER_ADMIN") return true;
  const list = user.assigned_entities || [];
  if (list.includes("*")) return true;
  return list.includes(entityId);
}

let interceptorInstalled = false;
let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === "function" ? fn : null;
}

export function installAuthFetchInterceptor() {
  if (interceptorInstalled || typeof window === "undefined") return;
  interceptorInstalled = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input?.url || "";
    const token = getStoredToken();
    let res;
    if (token && url.startsWith(API_BASE)) {
      const headers = new Headers(init.headers || {});
      if (!headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      res = await origFetch(input, { ...init, headers });
    } else {
      res = await origFetch(input, init);
    }

    if (
      res.status === 401 &&
      url.startsWith(API_BASE) &&
      !url.includes("/dpdp/auth/login") &&
      getStoredToken()
    ) {
      clearAuthSession();
      if (unauthorizedHandler) unauthorizedHandler();
    }

    return res;
  };
}
