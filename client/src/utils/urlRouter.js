const TAB_TO_PATH = {
  "admin-users": "/admin/users",
  "activity-logs": "/admin/logs",
  "master-data": "/master",
  "gov-org": "/organization",
  "gov-data": "/data-storage",
  "gov-collection": "/collection-purpose",
  "gov-rules": "/rules-safeguards",
  "data-flow": "/data-flow",
  "clients": "/clients",
  "notices": "/consent/notices",
  "consent": "/consent/simulator",
  "privacy": "/consent/privacy-center",
  "dsr": "/consent/dsr",
  "crypto": "/security/crypto",
  "breach": "/security/breach",
  "integration": "/security/sdk",
  "api-reference": "/security/apis"
};

const DATA_SUB_TO_SLUG = { "02": "pii", "10": "vendors", "03": "applications", "04": "storage", lineage: "lineage" };
const SLUG_TO_DATA_SUB = { pii: "02", vendors: "10", applications: "03", storage: "04", lineage: "lineage" };

const COL_SUB_TO_SLUG = { "05": "collection", "06": "principals", "07": "purposes" };
const SLUG_TO_COL_SUB = { collection: "05", principals: "06", purposes: "07" };

const RULES_SUB_TO_SLUG = {
  "08": "retention",
  "09": "access",
  "10": "vendors",
  "11": "third-party",
  "12": "security"
};
const SLUG_TO_RULES_SUB = {
  retention: "08",
  access: "09",
  vendors: "10",
  "third-party": "11",
  security: "12"
};

export function parseRouteFromLocation() {
  const pathname = (window.location.pathname || "/").replace(/\/+$/, "") || "/";
  const params = new URLSearchParams(window.location.search || "");

  const scopeEntity = params.get("ent") || "ALL";
  const scopeCompany = params.get("cmp") || "ALL";
  const orgLevel = params.get("level") || null;
  const orgEnt = params.get("entId") || null;
  const orgCmp = params.get("cmpId") || null;
  const orgDep = params.get("depId") || null;
  const orgFn = params.get("fnId") || null;

  let activeTab = "gov-org";
  let dataSubTab = "02";
  let colSubTab = "05";
  let rulesSubTab = "08";
  let privacySubTab = "all";
  let noticesSubTab = "report";
  let dsrSubTab = "dsr";
  let logsSubTab = "sessions";
  let flowSubTab = "all";
  let parsedOrgLevel = orgLevel || "entity";

  if (pathname.startsWith("/admin/users")) {
    activeTab = "admin-users";
  } else if (pathname.startsWith("/admin/logs")) {
    activeTab = "activity-logs";
    const seg = pathname.split("/")[3];
    if (["sessions", "activities"].includes(seg)) logsSubTab = seg;
  } else if (pathname.startsWith("/master")) {
    activeTab = "master-data";
  } else if (pathname.startsWith("/organization")) {
    activeTab = "gov-org";
    const seg = pathname.split("/")[2];
    if (["entity", "company", "department", "function", "process"].includes(seg)) {
      parsedOrgLevel = seg;
    }
  } else if (pathname.startsWith("/data-storage")) {
    activeTab = "gov-data";
    const seg = pathname.split("/")[2];
    if (SLUG_TO_DATA_SUB[seg]) dataSubTab = SLUG_TO_DATA_SUB[seg];
  } else if (pathname.startsWith("/collection-purpose")) {
    activeTab = "gov-collection";
    const seg = pathname.split("/")[2];
    if (SLUG_TO_COL_SUB[seg]) colSubTab = SLUG_TO_COL_SUB[seg];
  } else if (pathname.startsWith("/rules-safeguards")) {
    activeTab = "gov-rules";
    const seg = pathname.split("/")[2];
    if (SLUG_TO_RULES_SUB[seg]) rulesSubTab = SLUG_TO_RULES_SUB[seg];
  } else if (pathname.startsWith("/data-flow")) {
    activeTab = "data-flow";
    const seg = pathname.split("/")[2];
    if (["all", "graph", "lifecycle"].includes(seg)) flowSubTab = seg;
  } else if (pathname.startsWith("/clients")) {
    activeTab = "clients";
  } else if (pathname.startsWith("/consent/notices")) {
    activeTab = "notices";
    const seg = pathname.split("/")[3];
    if (["report", "editor"].includes(seg)) noticesSubTab = seg;
  } else if (pathname.startsWith("/consent/simulator")) {
    activeTab = "consent";
  } else if (pathname.startsWith("/consent/privacy-center")) {
    activeTab = "privacy";
    const seg = pathname.split("/")[3];
    if (["all", "lookup", "nominees", "verify"].includes(seg)) {
      privacySubTab = seg;
    }
  } else if (pathname.startsWith("/consent/dsr")) {
    activeTab = "dsr";
    const seg = pathname.split("/")[3];
    if (["dsr", "grievances"].includes(seg)) dsrSubTab = seg;
  } else if (pathname.startsWith("/security/crypto")) {
    activeTab = "crypto";
  } else if (pathname.startsWith("/security/breach")) {
    activeTab = "breach";
  } else if (pathname.startsWith("/security/sdk")) {
    activeTab = "integration";
  } else if (pathname.startsWith("/security/apis")) {
    activeTab = "api-reference";
  }

  return {
    activeTab,
    dataSubTab,
    colSubTab,
    rulesSubTab,
    privacySubTab,
    noticesSubTab,
    dsrSubTab,
    logsSubTab,
    flowSubTab,
    scopeEntity,
    scopeCompany,
    orgLevel: parsedOrgLevel,
    orgEnt,
    orgCmp,
    orgDep,
    orgFn
  };
}

export function buildUrlFromState({
  activeTab,
  dataSubTab,
  colSubTab,
  rulesSubTab,
  privacySubTab,
  noticesSubTab,
  dsrSubTab,
  logsSubTab,
  flowSubTab,
  scopeEntity,
  scopeCompany,
  orgLevel,
  orgEnt,
  orgCmp,
  orgDep,
  orgFn
}) {
  let path = TAB_TO_PATH[activeTab] || "/organization";
  const params = new URLSearchParams();

  if (activeTab === "gov-org") {
    if (orgLevel && orgLevel !== "entity") {
      path = `/organization/${orgLevel}`;
    }
    if (orgEnt) params.set("entId", orgEnt);
    if (orgCmp) params.set("cmpId", orgCmp);
    if (orgDep) params.set("depId", orgDep);
    if (orgFn) params.set("fnId", orgFn);
  } else if (activeTab === "gov-data") {
    path = `/data-storage/${DATA_SUB_TO_SLUG[dataSubTab] || "pii"}`;
    if (scopeEntity && scopeEntity !== "ALL") params.set("ent", scopeEntity);
    if (scopeCompany && scopeCompany !== "ALL") params.set("cmp", scopeCompany);
  } else if (activeTab === "gov-collection") {
    path = `/collection-purpose/${COL_SUB_TO_SLUG[colSubTab] || "collection"}`;
    if (scopeEntity && scopeEntity !== "ALL") params.set("ent", scopeEntity);
    if (scopeCompany && scopeCompany !== "ALL") params.set("cmp", scopeCompany);
  } else if (activeTab === "gov-rules") {
    path = `/rules-safeguards/${RULES_SUB_TO_SLUG[rulesSubTab] || "retention"}`;
    if (scopeEntity && scopeEntity !== "ALL") params.set("ent", scopeEntity);
    if (scopeCompany && scopeCompany !== "ALL") params.set("cmp", scopeCompany);
  } else if (activeTab === "data-flow") {
    path = `/data-flow/${flowSubTab || "all"}`;
  } else if (activeTab === "notices") {
    path = `/consent/notices/${noticesSubTab || "report"}`;
  } else if (activeTab === "privacy") {
    path = `/consent/privacy-center/${privacySubTab || "all"}`;
  } else if (activeTab === "dsr") {
    path = `/consent/dsr/${dsrSubTab || "dsr"}`;
  } else if (activeTab === "activity-logs") {
    path = `/admin/logs/${logsSubTab || "sessions"}`;
  }

  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}
