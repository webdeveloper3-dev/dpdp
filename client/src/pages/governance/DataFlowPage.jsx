import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  ArrowRight,
  Building,
  Building2,
  Database,
  FileCheck2,
  GitBranch,
  HardDrive,
  KeyRound,
  Layers,
  Maximize2,
  Network,
  RefreshCw,
  RotateCcw,
  Scale,
  Server,
  ShieldAlert,
  ShieldCheck,
  Target,
  Trash2,
  UserCheck,
  Users,
  Workflow,
  X,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import { API_BASE } from "../../config";
import PageHeader from "../../components/ui/PageHeader";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import PiiLifecycleFlow from "../../components/governance/PiiLifecycleFlow";
import UserDataGraph from "../../components/governance/UserDataGraph";

const CARD_W = 228;
const CARD_H = 104;

const INITIAL_POSITIONS = {
  // Column 1: Org Hierarchy (vertical chain)
  ent: { x: 36, y: 30 },
  cmp: { x: 36, y: 164 },
  dep: { x: 36, y: 298 },
  fn: { x: 36, y: 432 },
  pro: { x: 36, y: 566 },

  // Column 2: Collection & Principals
  col: { x: 336, y: 120 },
  pri: { x: 336, y: 310 },

  // Column 3: Data, Apps & Storage
  cat: { x: 636, y: 90 },
  app: { x: 636, y: 260 },
  str: { x: 636, y: 430 },

  // Column 4: Purpose, Notices & Rights
  pur: { x: 936, y: 90 },
  not: { x: 936, y: 260 },
  dsr: { x: 936, y: 430 },

  // Column 5: Rules, Vendors, Safeguards & Breach
  ret: { x: 1236, y: 20 },
  acc: { x: 1236, y: 140 },
  proc: { x: 1236, y: 260 },
  tpd: { x: 1236, y: 380 },
  saf: { x: 1236, y: 500 },
  brc: { x: 1236, y: 620 }
};

const NODE_DEFS = [
  { id: "ent", title: "Entity Groups", form: "Form 01 • L1", group: "org", tab: "gov-org", accent: "#0F766E", icon: Building2 },
  { id: "cmp", title: "Companies / Branches", form: "Form 01 • L2", group: "org", tab: "gov-org", accent: "#0F766E", icon: Building },
  { id: "dep", title: "Departments", form: "Form 01 • L3", group: "org", tab: "gov-org", accent: "#0F766E", icon: Users },
  { id: "fn", title: "Functions", form: "Form 01 • L4", group: "org", tab: "gov-org", accent: "#0F766E", icon: Layers },
  { id: "pro", title: "Processes", form: "Form 01 • L5", group: "org", tab: "gov-org", accent: "#0F766E", icon: GitBranch },

  { id: "col", title: "Collection Points", form: "Form 05", group: "collection", tab: "gov-collection", accent: "#B45309", icon: Target },
  { id: "pri", title: "Principal Categories", form: "Form 06", group: "collection", tab: "gov-collection", accent: "#B45309", icon: UserCheck },

  { id: "cat", title: "Personal Data (PII)", form: "Form 02", group: "data", tab: "gov-data", accent: "#1D4ED8", icon: Database },
  { id: "app", title: "Applications & Systems", form: "Form 03", group: "data", tab: "gov-data", accent: "#1D4ED8", icon: Server },
  { id: "str", title: "Databases & Storage", form: "Form 04", group: "data", tab: "gov-data", accent: "#1D4ED8", icon: HardDrive },

  { id: "pur", title: "Purposes & Lawful Basis", form: "Form 07 • Sec 4/6/7", group: "collection", tab: "gov-collection", accent: "#B45309", icon: Scale },
  { id: "not", title: "Notices & Consent (Separate Portal)", form: "Form 13 • Sec 5–6", group: "collection", tab: "notices", accent: "#0F766E", icon: FileCheck2 },
  { id: "dsr", title: "DSR & Grievances (30d SLA)", form: "Sec 11–14 Rights", group: "rules", tab: "dsr", accent: "#0F766E", icon: Scale },

  { id: "ret", title: "Retention & Deletion", form: "Form 08 • Sec 8(7)", group: "rules", tab: "gov-rules", accent: "#047857", icon: Trash2 },
  { id: "acc", title: "Roles & Access (RBAC)", form: "Form 09 • Sec 8(5)", group: "rules", tab: "gov-rules", accent: "#047857", icon: KeyRound },
  { id: "proc", title: "Vendors & DPAs", form: "Form 10 • Sec 8(2)", group: "rules", tab: "gov-rules", accent: "#047857", icon: Network },
  { id: "tpd", title: "Third-Party & Nominees", form: "Form 11 • Sec 14", group: "rules", tab: "gov-rules", accent: "#047857", icon: Users },
  { id: "saf", title: "Security Safeguards", form: "Form 12 • Sec 8(5)", group: "rules", tab: "gov-rules", accent: "#991B1B", icon: ShieldCheck },
  { id: "brc", title: "72-Hr Breach Triage", form: "Sec 8(6) DPBI", group: "rules", tab: "breach", accent: "#991B1B", icon: ShieldAlert }
];

const EDGES = [
  // Org vertical hierarchy
  { id: "e-ent-cmp", from: "ent", to: "cmp", label: "owns", orientation: "vertical", group: "org" },
  { id: "e-cmp-dep", from: "cmp", to: "dep", label: "houses", orientation: "vertical", group: "org" },
  { id: "e-dep-fn", from: "dep", to: "fn", label: "executes", orientation: "vertical", group: "org" },
  { id: "e-fn-pro", from: "fn", to: "pro", label: "runs", orientation: "vertical", group: "org" },

  // Org -> Collection & Data
  { id: "e-dep-col", from: "dep", to: "col", label: "operates", group: "collection" },
  { id: "e-pro-pri", from: "pro", to: "pri", label: "serves", group: "collection" },
  { id: "e-pro-cat", from: "pro", to: "cat", label: "processes", group: "data" },

  // Collection -> Data & Purpose
  { id: "e-col-cat", from: "col", to: "cat", label: "captures", group: "data" },
  { id: "e-pri-pur", from: "pri", to: "pur", label: "consents to", group: "collection" },
  { id: "e-col-not", from: "col", to: "not", label: "displays Sec 5", group: "collection" },

  // Data -> Apps -> Storage -> Purpose
  { id: "e-cat-app", from: "cat", to: "app", label: "ingested by", orientation: "vertical", group: "data" },
  { id: "e-app-str", from: "app", to: "str", label: "stored in", orientation: "vertical", group: "data" },
  { id: "e-cat-pur", from: "cat", to: "pur", label: "bound to", group: "collection" },
  { id: "e-pur-not", from: "pur", to: "not", label: "published in", orientation: "vertical", group: "collection" },

  // Purpose / Data -> Rules, Rights & Safeguards
  { id: "e-pur-ret", from: "pur", to: "ret", label: "expiry rule", group: "rules" },
  { id: "e-cat-acc", from: "cat", to: "acc", label: "masked via", group: "rules" },
  { id: "e-app-proc", from: "app", to: "proc", label: "vendor DPA", group: "rules" },
  { id: "e-not-dsr", from: "not", to: "dsr", label: "rights / SLA", orientation: "vertical", group: "rules" },
  { id: "e-dsr-tpd", from: "dsr", to: "tpd", label: "Sec 14 nominee", group: "rules" },
  { id: "e-str-saf", from: "str", to: "saf", label: "protected by", group: "rules" },
  { id: "e-saf-brc", from: "saf", to: "brc", label: "72h breach", orientation: "vertical", group: "rules" }
];

const LIFECYCLE_STAGES = [
  { label: "1. Origin (Org & Intake)", node: "col" },
  { label: "2. Purpose & Lawful Basis (Sec 4–7)", node: "pur" },
  { label: "3. Minor & VPC Check (Sec 9)", node: "pri" },
  { label: "4. Internal / Vendor App & Region (Sec 8, 16)", node: "app" },
  { label: "5. Access Control (RBAC)", node: "acc" },
  { label: "6. Security Safeguards (Sec 8(5))", node: "saf" },
  { label: "7. DSR & Breach (Sec 8(6), 11–14)", node: "dsr" },
  { label: "8. Retention & Deletion (Sec 8(7))", node: "ret" }
];

const FLOW_FILTERS = [
  { id: "all", label: "Complete End-to-End Flow" },
  { id: "org", label: "1. Org Hierarchy" },
  { id: "data", label: "2. Data & Storage" },
  { id: "collection", label: "3. Collection & Consent" },
  { id: "rules", label: "4. Rules & Safeguards" }
];

export default function DataFlowPage({ tenantId, currentUser, onNavigateTab, subTab: controlledSubTab, setSubTab: onSubTabChange }) {
  const [data, setData] = useState({
    ent: [],
    cmp: [],
    dep: [],
    fn: [],
    pro: [],
    col: [],
    pri: [],
    cat: [],
    app: [],
    str: [],
    pur: [],
    not: [],
    ret: [],
    acc: [],
    proc: [],
    tpd: [],
    saf: [],
    dsr: [],
    brc: []
  });
  const [loading, setLoading] = useState(true);
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [companyFilter, setCompanyFilter] = useState("ALL");
  const [flowFilter, setFlowFilter] = useState("all");
  const [internalViewSection, setInternalViewSection] = useState("all"); // all | graph | lifecycle
  const viewSection = controlledSubTab || internalViewSection;
  const setViewSection = (next) => {
    setInternalViewSection(next);
    onSubTabChange?.(next);
  };
  const [traceItemId, setTraceItemId] = useState("NONE");
  const [lineageHops, setLineageHops] = useState([]);
  const [pulseEnabled, setPulseEnabled] = useState(true);

  const [positions, setPositions] = useState(() => ({ ...INITIAL_POSITIONS }));
  const [zoom, setZoom] = useState(0.82);
  const [pan, setPan] = useState({ x: 20, y: 20 });
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [hoveredNodeId, setHoveredNodeId] = useState(null);

  const dragRef = useRef(null);
  const canvasRef = useRef(null);

  const loadAllFlowData = async () => {
    setLoading(true);
    try {
      const q = `tenant_id=${encodeURIComponent(tenantId || "ST_PETER_SCHOOL")}`;
      const endpoints = [
        ["ent", `${API_BASE}/dpdp/ropa/entity?${q}`],
        ["cmp", `${API_BASE}/dpdp/ropa/company?${q}`],
        ["dep", `${API_BASE}/dpdp/ropa/department?${q}`],
        ["fn", `${API_BASE}/dpdp/ropa/function?${q}`],
        ["pro", `${API_BASE}/dpdp/ropa/process?${q}`],
        ["col", `${API_BASE}/dpdp/ropa/collection-point?${q}`],
        ["pri", `${API_BASE}/dpdp/ropa/principal-category?${q}`],
        ["cat", `${API_BASE}/dpdp/ropa/catalog?${q}`],
        ["app", `${API_BASE}/dpdp/ropa/application?${q}`],
        ["str", `${API_BASE}/dpdp/ropa/storage?${q}`],
        ["pur", `${API_BASE}/dpdp/ropa/purpose?${q}`],
        ["not", `${API_BASE}/dpdp/notice/all?${q}`],
        ["ret", `${API_BASE}/dpdp/ropa/retention-rule?${q}`],
        ["acc", `${API_BASE}/dpdp/ropa/access-matrix?${q}`],
        ["proc", `${API_BASE}/dpdp/ropa/processor?${q}`],
        ["tpd", `${API_BASE}/dpdp/ropa/third-party?${q}`],
        ["saf", `${API_BASE}/dpdp/ropa/security-safeguard?${q}`],
        ["dsr", `${API_BASE}/dpdp/dsr/requests?${q}`],
        ["brc", `${API_BASE}/dpdp/breach/incidents?${q}`],
        ["lin", `${API_BASE}/dpdp/ropa/lineage?${q}`]
      ];
      const results = await Promise.all(
        endpoints.map(([key, url]) =>
          fetch(url)
            .then((r) => r.json())
            .then((j) => [key, j.items || j.notices || j.requests || j.incidents || []])
            .catch(() => [key, []])
        )
      );
      const next = {};
      results.forEach(([k, arr]) => {
        if (k === "lin") {
          setLineageHops(arr);
        } else {
          next[k] = arr;
        }
      });
      setData(next);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllFlowData();
  }, [tenantId]);

  const isSuper = !currentUser || currentUser.role === "SUPER_ADMIN" || (currentUser.assigned_entities || []).includes("*");
  const allowedEntityIds = useMemo(() => {
    if (isSuper) return null;
    return new Set(currentUser?.assigned_entities || []);
  }, [isSuper, currentUser]);

  const allowedEntities = useMemo(() => {
    if (!allowedEntityIds) return data.ent;
    return data.ent.filter((e) => allowedEntityIds.has(e.entity_id));
  }, [data.ent, allowedEntityIds]);

  const availableCompanies = useMemo(() => {
    let list = data.cmp;
    if (allowedEntityIds) {
      list = list.filter((c) => allowedEntityIds.has(c.entity_id));
    }
    if (entityFilter !== "ALL") {
      list = list.filter((c) => c.entity_id === entityFilter);
    }
    return list;
  }, [data.cmp, allowedEntityIds, entityFilter]);

  useEffect(() => {
    if (!isSuper && allowedEntities.length === 1 && entityFilter === "ALL") {
      setEntityFilter(allowedEntities[0].entity_id);
    }
  }, [isSuper, allowedEntities, entityFilter]);

  const scopedData = useMemo(() => {
    const matchScope = (item) => {
      if (allowedEntityIds && item.entity_id && !allowedEntityIds.has(item.entity_id)) {
        return false;
      }
      if (entityFilter !== "ALL" && item.entity_id && item.entity_id !== entityFilter) {
        return false;
      }
      if (companyFilter !== "ALL" && item.company_id && item.company_id !== companyFilter) {
        return false;
      }
      return true;
    };

    const filterEntities = (arr) =>
      arr.filter((item) => {
        if (allowedEntityIds && !allowedEntityIds.has(item.entity_id)) return false;
        if (entityFilter !== "ALL" && item.entity_id !== entityFilter) return false;
        return true;
      });

    return {
      ent: filterEntities(data.ent),
      cmp: data.cmp.filter(matchScope),
      dep: data.dep.filter(matchScope),
      fn: data.fn.filter(matchScope),
      pro: data.pro.filter(matchScope),
      col: data.col.filter(matchScope),
      pri: data.pri.filter(matchScope),
      cat: data.cat.filter(matchScope),
      app: data.app.filter(matchScope),
      str: data.str.filter(matchScope),
      pur: data.pur.filter(matchScope),
      not: data.not.filter(matchScope),
      ret: data.ret.filter(matchScope),
      acc: data.acc.filter(matchScope),
      proc: data.proc.filter(matchScope),
      tpd: data.tpd.filter(matchScope),
      saf: data.saf.filter(matchScope),
      dsr: data.dsr,
      brc: data.brc
    };
  }, [data, allowedEntityIds, entityFilter, companyFilter]);

  const getItemLabel = (nodeId, item) => {
    if (!item) return "";
    switch (nodeId) {
      case "ent":
        return `${item.entity_id} — ${item.entity_name}`;
      case "cmp":
        return `${item.company_id} — ${item.company_name}`;
      case "dep":
        return `${item.department_id} — ${item.department_name}`;
      case "fn":
        return `${item.function_id} — ${item.function_name}`;
      case "pro":
        return `${item.process_id} — ${item.process_name}`;
      case "col":
        return `${item.point_id} — ${item.point_name}`;
      case "pri":
        return `${item.category_id} — ${item.category_name}`;
      case "cat":
        return `${item.item_id} — ${item.data_element_name}`;
      case "app":
        return `${item.app_id} — ${item.app_name}`;
      case "str":
        return `${item.storage_id} — ${item.storage_name}`;
      case "pur":
        return `${item.purpose_id} — ${item.purpose_code}`;
      case "not":
        return `${item.notice_id} (${item.language_code || "EN"}) — ${item.notice_title || item.version_tag || "Notice"}`;
      case "ret":
        return `${item.rule_id} — ${item.trigger_event} (${item.retention_days}d)`;
      case "acc":
        return `${item.matrix_id} — ${item.role_name}`;
      case "proc":
        return `${item.processor_id} — ${item.processor_name}`;
      case "tpd":
        return `${item.third_party_id} — ${item.nominee_name || item.recipient_name || "Nominee"}`;
      case "saf":
        return `${item.safeguard_id} — ${item.safeguard_title}`;
      case "dsr":
        return `${item.request_id} — ${item.request_type} (${item.status})`;
      case "brc":
        return `${item.incident_id} — ${item.severity || "INCIDENT"} (${item.status})`;
      default:
        return JSON.stringify(item);
    }
  };

  // Dragging Nodes & Panning Canvas
  const handleCanvasPointerDown = (e) => {
    if (e.button !== 0) return;
    dragRef.current = {
      type: "pan",
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y
    };
  };

  const handleNodePointerDown = (e, nodeId) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const pos = positions[nodeId];
    dragRef.current = {
      type: "node",
      nodeId,
      startX: e.clientX,
      startY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false
    };
  };

  const handlePointerMove = (e) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.type === "pan") {
      setPan({
        x: drag.origPanX + (e.clientX - drag.startX),
        y: drag.origPanY + (e.clientY - drag.startY)
      });
    } else if (drag.type === "node") {
      const dx = (e.clientX - drag.startX) / zoom;
      const dy = (e.clientY - drag.startY) / zoom;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
        drag.moved = true;
      }
      setPositions((prev) => ({
        ...prev,
        [drag.nodeId]: {
          x: Math.max(0, Math.round(drag.origX + dx)),
          y: Math.max(0, Math.round(drag.origY + dy))
        }
      }));
    }
  };

  const handlePointerUp = () => {
    const drag = dragRef.current;
    if (drag?.type === "node" && !drag.moved) {
      setSelectedNodeId((prev) => (prev === drag.nodeId ? null : drag.nodeId));
    }
    dragRef.current = null;
  };

  const handleWheel = (e) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.06 : 0.06;
      setZoom((z) => Number(Math.min(1.5, Math.max(0.45, z + delta)).toFixed(2)));
    }
  };

  const fitToView = () => {
    if (!canvasRef.current) return;
    const w = canvasRef.current.clientWidth || 1000;
    const nextZoom = Number(Math.min(1, Math.max(0.5, (w - 40) / 1500)).toFixed(2));
    setZoom(nextZoom);
    setPan({ x: 16, y: 16 });
  };

  const resetLayout = () => {
    setPositions({ ...INITIAL_POSITIONS });
    fitToView();
  };

  const visibleNodes = useMemo(() => {
    if (flowFilter === "all") return NODE_DEFS;
    return NODE_DEFS.filter((n) => {
      if (n.group === flowFilter) return true;
      return EDGES.some(
        (e) => e.group === flowFilter && (e.from === n.id || e.to === n.id)
      );
    });
  }, [flowFilter]);

  const visibleEdges = useMemo(() => {
    const nodeSet = new Set(visibleNodes.map((n) => n.id));
    return EDGES.filter(
      (e) =>
        (flowFilter === "all" || e.group === flowFilter) &&
        nodeSet.has(e.from) &&
        nodeSet.has(e.to)
    );
  }, [flowFilter, visibleNodes]);

  const activeFocusId = hoveredNodeId || selectedNodeId;
  const connectedNodeIds = useMemo(() => {
    if (!activeFocusId) return null;
    const set = new Set([activeFocusId]);
    visibleEdges.forEach((e) => {
      if (e.from === activeFocusId) set.add(e.to);
      if (e.to === activeFocusId) set.add(e.from);
    });
    return set;
  }, [activeFocusId, visibleEdges]);

  const buildEdgePath = (edge) => {
    const p1 = positions[edge.from];
    const p2 = positions[edge.to];
    if (!p1 || !p2) return { path: "", midX: 0, midY: 0 };

    if (edge.orientation === "vertical") {
      const x1 = p1.x + CARD_W / 2;
      const y1 = p1.y + CARD_H;
      const x2 = p2.x + CARD_W / 2;
      const y2 = p2.y;
      const dy = Math.max(24, Math.abs(y2 - y1) * 0.45);
      return {
        path: `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`,
        midX: (x1 + x2) / 2,
        midY: (y1 + y2) / 2
      };
    }

    const x1 = p1.x + CARD_W;
    const y1 = p1.y + CARD_H / 2;
    const x2 = p2.x;
    const y2 = p2.y + CARD_H / 2;
    const dx = Math.max(40, Math.abs(x2 - x1) * 0.5);
    return {
      path: `M ${x1} ${y1} C ${x1 + dx} ${y1}, ${x2 - dx} ${y2}, ${x2} ${y2}`,
      midX: (x1 + x2) / 2,
      midY: (y1 + y2) / 2
    };
  };

  const selectedNode = NODE_DEFS.find((n) => n.id === selectedNodeId) || null;
  const selectedItems = selectedNode ? scopedData[selectedNode.id] || [] : [];

  const tracedHops = useMemo(() => {
    if (traceItemId === "NONE") return [];
    const cat = data.cat.find((c) => c.item_id === traceItemId);
    const procIds = String(cat?.process_id || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => s && s !== "UNASSIGNED");

    const autoDepts = [];
    const seen = new Set();
    procIds.forEach((pid) => {
      const proc = data.pro.find((p) => p.process_id === pid);
      if (!proc) return;
      if (allowedEntityIds && proc.entity_id && !allowedEntityIds.has(proc.entity_id)) return;
      if (entityFilter !== "ALL" && proc.entity_id && proc.entity_id !== entityFilter) return;
      if (companyFilter !== "ALL" && proc.company_id && proc.company_id !== companyFilter) return;
      const depId = proc.department_id || "DEP-01";
      if (!seen.has(depId)) {
        seen.add(depId);
        autoDepts.push({ depId, procId: pid });
      }
    });

    const saved = lineageHops.filter((h) => h.item_id === traceItemId);
    const result = autoDepts.map((entry, idx) => {
      const match = saved.find((h) => h.to_dept_id === entry.depId);
      if (match) return match;
      const deptObj = data.dep.find((d) => d.department_id === entry.depId);
      return {
        lineage_id: `auto-${entry.depId}`,
        item_id: traceItemId,
        stage_order: idx + 1,
        from_dept_id: idx === 0 ? "ORIGIN" : autoDepts[idx - 1].depId,
        to_dept_id: entry.depId,
        responsible_role: deptObj?.department_head_name || "Department Staff",
        can_create: idx === 0 ? 1 : 0,
        can_read: 1,
        can_update: idx === 0 ? 1 : 0,
        can_delete: 0,
        masking_level: idx === 0 ? "UNMASKED" : "MASKED"
      };
    });

    saved.forEach((h) => {
      if (!seen.has(h.to_dept_id)) result.push(h);
    });

    return result.sort((a, b) => (Number(a.stage_order) || 0) - (Number(b.stage_order) || 0));
  }, [lineageHops, traceItemId, data.cat, data.pro, data.dep, allowedEntityIds, entityFilter, companyFilter]);

  const deptNameById = (id) => {
    if (!id || id === "ORIGIN") return "Origin / Intake";
    const d = data.dep.find((x) => x.department_id === id);
    return d ? `${d.department_id} — ${d.department_name}` : id;
  };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Workflow}
        badge={
          isSuper
            ? entityFilter === "ALL"
              ? "Super Admin • All Entity Groups"
              : `Super Admin • ${entityFilter}${companyFilter !== "ALL" ? ` / ${companyFilter}` : ""}`
            : `Admin Scoped • ${entityFilter === "ALL" ? [...(allowedEntityIds || [])].join(", ") : entityFilter}${
                companyFilter !== "ALL" ? ` / ${companyFilter}` : ""
              }`
        }
        title="Interactive Data Flow Architecture"
        description="Drag any card, zoom or pan the canvas, and filter by Entity Group or Company to inspect live DPDP joints."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setCompanyFilter("ALL");
              }}
              className="h-8 px-2.5 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary outline-none focus:border-brand"
            >
              {(isSuper || allowedEntities.length > 1) && (
                <option value="ALL">
                  {isSuper ? `All Entity Groups (${allowedEntities.length})` : `My Entity Groups (${allowedEntities.length})`}
                </option>
              )}
              {allowedEntities.map((ent) => (
                <option key={ent.entity_id} value={ent.entity_id}>
                  {ent.entity_id} — {ent.entity_name}
                </option>
              ))}
            </select>

            <select
              value={companyFilter}
              onChange={(e) => setCompanyFilter(e.target.value)}
              className="h-8 px-2.5 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary outline-none focus:border-brand"
            >
              <option value="ALL">All Companies ({availableCompanies.length})</option>
              {availableCompanies.map((cmp) => (
                <option key={cmp.company_id} value={cmp.company_id}>
                  {cmp.company_id} — {cmp.company_name}
                </option>
              ))}
            </select>

            <Button variant="secondary" size="sm" onClick={loadAllFlowData} loading={loading}>
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync Live</span>
            </Button>
          </div>
        }
      />

      {/* Section Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-surface border border-hairline rounded px-4 py-2">
        <div className="inline-flex bg-subtle/70 p-0.5 rounded border border-hairline text-xs">
          {[
            { id: "all", label: "All Sections" },
            { id: "graph", label: "1. Architecture Graph" },
            { id: "user-graph", label: "2. Dynamic User & Dept Graph" },
            { id: "lifecycle", label: "3. User Data Story (Create → Edit → Delete)" }
          ].map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setViewSection(s.id)}
              className={`px-3 py-1.5 rounded-sm font-medium transition-colors ${
                viewSection === s.id
                  ? "bg-surface text-ink-primary shadow-sm"
                  : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <span className="text-[11.5px] text-ink-muted">
          Showing {scopedData.cat.length} PII fields across {scopedData.dep.length} departments
        </span>
      </div>

      {(viewSection === "all" || viewSection === "graph") && (
        <>
      {/* Flow Type Filter & Canvas Controls Bar */}
      <div className="bg-surface border border-hairline rounded px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {FLOW_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFlowFilter(f.id)}
              className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors ${
                flowFilter === f.id
                  ? "bg-brand text-white"
                  : "bg-subtle text-ink-secondary hover:bg-hover"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={traceItemId}
            onChange={(e) => setTraceItemId(e.target.value)}
            className="h-7 px-2 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary outline-none focus:border-brand max-w-[220px]"
            title="Trace a single PII field across departments"
          >
            <option value="NONE">Trace Single PII Field...</option>
            {scopedData.cat.map((c) => (
              <option key={c.item_id} value={c.item_id}>
                {c.item_id} — {String(c.data_element_name || "").replace(/\s*\[.*?\]\s*$/, "")}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setPulseEnabled((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium border transition-colors ${
              pulseEnabled
                ? "bg-brand/10 text-brand border-brand/30"
                : "bg-canvas text-ink-muted border-hairline hover:bg-hover"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Pulse Flow: {pulseEnabled ? "ON" : "OFF"}</span>
          </button>

          <div className="h-5 w-px bg-hairline mx-1 hidden sm:block" />

          <Button
            variant="secondary"
            size="xs"
            onClick={() => setZoom((z) => Number(Math.max(0.45, z - 0.1).toFixed(2)))}
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </Button>
          <span className="text-xs font-mono text-ink-secondary px-1.5 tabular-nums min-w-[46px] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <Button
            variant="secondary"
            size="xs"
            onClick={() => setZoom((z) => Number(Math.min(1.5, z + 0.1).toFixed(2)))}
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </Button>
          <Button variant="secondary" size="xs" onClick={fitToView} title="Fit to Screen">
            <Maximize2 className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Fit</span>
          </Button>
          <Button variant="secondary" size="xs" onClick={resetLayout} title="Reset Node Positions">
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </Button>
        </div>
      </div>

      {/* DPDP Act 2023 8-Stage Statutory Lifecycle Strip */}
      <div className="bg-surface border border-hairline rounded px-4 py-2.5 flex items-center gap-2 overflow-x-auto">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted whitespace-nowrap mr-1">
          DPDP Act 2023 Lifecycle:
        </span>
        {LIFECYCLE_STAGES.map((st, idx) => (
          <React.Fragment key={st.node}>
            <button
              type="button"
              onClick={() => setSelectedNodeId(st.node)}
              className={`px-2 py-1 rounded-sm text-[11px] font-medium whitespace-nowrap border transition-colors ${
                selectedNodeId === st.node
                  ? "bg-brand text-white border-brand"
                  : "bg-canvas text-ink-secondary border-hairline hover:border-brand/50"
              }`}
            >
              {st.label}
            </button>
            {idx < LIFECYCLE_STAGES.length - 1 && (
              <ArrowRight className="w-3 h-3 text-ink-muted flex-shrink-0" />
            )}
          </React.Fragment>
        ))}
      </div>

      {/* Single PII Field End-to-End Cross-Department Lineage Track */}
      {traceItemId !== "NONE" && (
        <div className="bg-surface border border-hairline border-l-4 border-l-brand rounded p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-ink-primary">
                End-to-End Trace for {traceItemId}
              </h3>
              <p className="text-xs text-ink-muted">
                Department-by-department handoffs, added fields, external/non-campus users, and CRUD permissions.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {onNavigateTab && (
                <Button variant="secondary" size="xs" onClick={() => onNavigateTab("gov-data")}>
                  <span>Manage Lineage</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              )}
              <Button variant="ghost" size="xs" onClick={() => setTraceItemId("NONE")}>
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          </div>

          {tracedHops.length === 0 ? (
            <div className="p-3 rounded-sm bg-canvas border border-dashed border-hairline text-xs text-ink-muted">
              No cross-department hops defined yet for {traceItemId}. Open <strong>2. Data &amp; Storage → Cross-Dept Lineage</strong> to map its stages.
            </div>
          ) : (
            <div className="flex items-stretch gap-3 overflow-x-auto pb-1">
              {tracedHops.map((h, idx) => (
                <React.Fragment key={h.lineage_id}>
                  <div className="min-w-[260px] max-w-[300px] flex-shrink-0 bg-canvas border border-hairline rounded p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <Badge variant="accent">Stage {h.stage_order}</Badge>
                      <Badge variant="neutral">{h.masking_level || "UNMASKED"}</Badge>
                    </div>
                    <div>
                      <div className="font-semibold text-ink-primary">{deptNameById(h.to_dept_id)}</div>
                      <div className="text-[11px] text-ink-muted">From: {deptNameById(h.from_dept_id)}</div>
                    </div>
                    {h.extra_fields && (
                      <div className="text-[11px] text-ink-secondary">
                        <strong>Added/Used:</strong> {h.extra_fields}
                      </div>
                    )}
                    {Boolean(h.allows_external_users) && (
                      <div className="text-[11px] text-[#8A4B08] dark:text-amber-300 font-medium">
                        + External Users: {h.external_user_types || "Allowed"}
                      </div>
                    )}
                    <div className="pt-1.5 border-t border-hairline text-[11px] space-y-1">
                      <div>
                        <span className="text-ink-muted">Owner: </span>
                        <span className="font-semibold text-ink-primary">{h.responsible_role || "—"}</span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <Badge variant={h.can_create ? "success" : "neutral"}>Add {h.can_create ? "✓" : "✗"}</Badge>
                        <Badge variant={h.can_read ? "success" : "neutral"}>View {h.can_read ? "✓" : "✗"}</Badge>
                        <Badge variant={h.can_update ? "success" : "neutral"}>Edit {h.can_update ? "✓" : "✗"}</Badge>
                        <Badge variant={h.can_delete ? "danger" : "neutral"}>Del {h.can_delete ? "✓" : "✗"}</Badge>
                      </div>
                    </div>
                  </div>
                  {idx < tracedHops.length - 1 && (
                    <div className="flex items-center text-brand flex-shrink-0">
                      <ArrowRight className="w-4 h-4" />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Main Interactive Canvas + Node Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={handleWheel}
          className={`${
            selectedNode ? "xl:col-span-8" : "xl:col-span-12"
          } relative h-[640px] bg-surface border border-hairline rounded overflow-hidden select-none cursor-grab active:cursor-grabbing`}
          style={{
            backgroundImage:
              "radial-gradient(var(--border-hairline) 1px, transparent 1px)",
            backgroundSize: "20px 20px"
          }}
        >
          {/* Floating Hint */}
          <div className="absolute top-3 left-3 z-20 pointer-events-none flex items-center gap-2 bg-surface/95 border border-hairline rounded-sm px-2.5 py-1 text-[11px] text-ink-muted">
            <span>Drag cards to rearrange • Drag background to pan • Scroll to zoom • Click card to inspect</span>
          </div>

          {/* Transformed Layer */}
          <div
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: "0 0",
              width: 1520,
              height: 760
            }}
            className="relative"
          >
            {/* SVG Joint Connections Layer */}
            <svg
              width="1520"
              height="760"
              className="absolute inset-0 pointer-events-none overflow-visible"
            >
              <defs>
                <marker
                  id="dpdp-arrow"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
                </marker>
                <marker
                  id="dpdp-arrow-muted"
                  viewBox="0 0 10 10"
                  refX="8"
                  refY="5"
                  markerWidth="6"
                  markerHeight="6"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--text-muted)" />
                </marker>
              </defs>

              {(() => {
                const nodeWave = {};
                const inCount = {};
                const outCount = {};
                visibleEdges.forEach((e) => {
                  inCount[e.to] = (inCount[e.to] || 0) + 1;
                  outCount[e.from] = (outCount[e.from] || 0) + 1;
                });
                for (let pass = 0; pass < 10; pass++) {
                  visibleEdges.forEach((e) => {
                    const nextW = (nodeWave[e.from] || 0) + 1;
                    if (nextW > (nodeWave[e.to] || 0)) nodeWave[e.to] = nextW;
                  });
                }
                const PULSE_STYLE = {
                  org: { color: "#0F766E", shape: "diamond" },
                  data: { color: "#1D4ED8", shape: "circle" },
                  collection: { color: "#B45309", shape: "triangle" },
                  rules: { color: "#7C3AED", shape: "pill" }
                };
                return visibleEdges.map((edge, edgeIdx) => {
                  const { path, midX, midY } = buildEdgePath(edge);
                  const isHighlighted =
                    !activeFocusId ||
                    edge.from === activeFocusId ||
                    edge.to === activeFocusId;
                  const wave = nodeWave[edge.from] || 0;
                  const pulseDelay = `${(wave * 0.85).toFixed(2)}s`;
                  const seqNum = wave + 1;
                  const pStyle = PULSE_STYLE[edge.group] || PULSE_STYLE.data;
                  const strokeColor = isHighlighted && activeFocusId ? pStyle.color : "var(--text-muted)";
                  return (
                    <g key={edge.id} style={{ opacity: isHighlighted ? 1 : 0.2 }}>
                      <path
                        id={edge.id}
                        d={path}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={isHighlighted && activeFocusId ? 2.25 : 1.5}
                        strokeDasharray={pulseEnabled ? "8 6" : undefined}
                        markerEnd={
                          isHighlighted && activeFocusId
                            ? "url(#dpdp-arrow)"
                            : "url(#dpdp-arrow-muted)"
                        }
                      >
                        {pulseEnabled && (
                          <animate
                            attributeName="stroke-dashoffset"
                            from="28"
                            to="0"
                            dur="1.1s"
                            repeatCount="indefinite"
                          />
                        )}
                      </path>
                      {pulseEnabled && (
                        <g>
                          <circle r="7" fill={pStyle.color} opacity="0.22">
                            <animateMotion dur="2.4s" begin={pulseDelay} repeatCount="indefinite" path={path} />
                          </circle>
                          {pStyle.shape === "diamond" && (
                            <rect x="-4" y="-4" width="8" height="8" rx="1" transform="rotate(45)" fill={pStyle.color}>
                              <animateMotion dur="2.4s" begin={pulseDelay} repeatCount="indefinite" path={path} />
                            </rect>
                          )}
                          {pStyle.shape === "circle" && (
                            <circle r="3.6" fill={pStyle.color}>
                              <animateMotion dur="2.4s" begin={pulseDelay} repeatCount="indefinite" path={path} />
                            </circle>
                          )}
                          {pStyle.shape === "triangle" && (
                            <polygon points="-4,-3.5 5,0 -4,3.5" fill={pStyle.color}>
                              <animateMotion dur="2.4s" begin={pulseDelay} repeatCount="indefinite" rotate="auto" path={path} />
                            </polygon>
                          )}
                          {pStyle.shape === "pill" && (
                            <rect x="-5" y="-2.5" width="10" height="5" rx="2.5" fill={pStyle.color}>
                              <animateMotion dur="2.4s" begin={pulseDelay} repeatCount="indefinite" rotate="auto" path={path} />
                            </rect>
                          )}
                        </g>
                      )}
                      <g transform={`translate(${midX}, ${midY})`}>
                        <rect
                          x="-44"
                          y="-10"
                          width="88"
                          height="20"
                          rx="3"
                          fill="var(--bg-surface)"
                          stroke={isHighlighted && activeFocusId ? pStyle.color : "var(--border-hairline)"}
                          strokeWidth="1"
                        />
                        <circle cx="-33" cy="0" r="7" fill={pStyle.color} opacity="0.16" />
                        <text
                          x="-33"
                          y="0"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="8.5"
                          fontWeight="700"
                          fill={pStyle.color}
                        >
                          {seqNum}
                        </text>
                        <text
                          x="7"
                          y="0"
                          textAnchor="middle"
                          dominantBaseline="central"
                          fontSize="9"
                          fontWeight="500"
                          fill="var(--text-secondary)"
                        >
                          {edge.label}
                        </text>
                      </g>
                    </g>
                  );
                });
              })()}
            </svg>

            {/* Draggable Flow Cards Layer */}
            {visibleNodes.map((node) => {
              const Icon = node.icon;
              const pos = positions[node.id];
              const items = scopedData[node.id] || [];
              const isSelected = selectedNodeId === node.id;
              const isDimmed = connectedNodeIds && !connectedNodeIds.has(node.id);
              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node.id)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  style={{
                    left: pos.x,
                    top: pos.y,
                    width: CARD_W,
                    height: CARD_H,
                    borderLeftColor: node.accent,
                    opacity: isDimmed ? 0.35 : 1
                  }}
                  className={`absolute bg-surface border border-hairline border-l-4 rounded p-3 cursor-move transition-opacity ${
                    isSelected
                      ? "ring-2 ring-brand border-brand"
                      : "hover:border-brand/60"
                  }`}
                >
                  {/* Connection Ports */}
                  <span className="absolute -left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-surface border-2 border-brand" />
                  <span className="absolute -right-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-brand" />

                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-sm bg-subtle border border-hairline text-brand flex items-center justify-center flex-shrink-0">
                        <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-ink-primary truncate">
                          {node.title}
                        </div>
                        <div className="text-[10.5px] font-mono text-ink-muted truncate">
                          {node.form}
                        </div>
                      </div>
                    </div>
                    <Badge variant={items.length > 0 ? "accent" : "neutral"}>
                      {items.length}
                    </Badge>
                  </div>

                  <div className="mt-2 pt-1.5 border-t border-hairline space-y-0.5 text-[11px] text-ink-secondary">
                    {items.length === 0 ? (
                      <div className="text-ink-muted italic">No records in scope</div>
                    ) : (
                      items.slice(0, 2).map((it, idx) => (
                        <div key={idx} className="truncate font-mono text-[10.5px]">
                          • {getItemLabel(node.id, it)}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Node Inspector Drawer */}
        {selectedNode && (
          <div className="xl:col-span-4 bg-surface border border-hairline rounded p-5 flex flex-col justify-between h-[640px]">
            <div className="space-y-4 min-h-0 flex flex-col flex-1">
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-hairline">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-sm bg-subtle border border-hairline text-brand flex items-center justify-center flex-shrink-0">
                    <selectedNode.icon className="w-4 h-4" strokeWidth={1.75} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-ink-primary truncate">
                      {selectedNode.title}
                    </h3>
                    <p className="text-xs font-mono text-ink-muted">{selectedNode.form}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  className="p-1 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-hover"
                  aria-label="Close inspector"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-ink-muted">Live Records</span>
                <Badge variant="accent">{selectedItems.length} Total</Badge>
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {selectedItems.length === 0 ? (
                  <div className="p-4 rounded-sm bg-canvas border border-dashed border-hairline text-xs text-ink-muted text-center">
                    No records found for this node in the selected Entity Group scope.
                  </div>
                ) : (
                  selectedItems.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary font-mono break-words"
                    >
                      {getItemLabel(selectedNode.id, item)}
                    </div>
                  ))
                )}
              </div>
            </div>

            {onNavigateTab && (
              <div className="pt-4 border-t border-hairline">
                <Button
                  size="sm"
                  className="w-full"
                  onClick={() => onNavigateTab(selectedNode.tab)}
                >
                  <span>Open {selectedNode.title}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
        </>
      )}

      {(viewSection === "all" || viewSection === "user-graph") && (
        <UserDataGraph scopedData={scopedData} allData={data} lineageHops={lineageHops} />
      )}

      {(viewSection === "all" || viewSection === "lifecycle") && (
        <PiiLifecycleFlow scopedData={scopedData} allData={data} lineageHops={lineageHops} />
      )}
    </div>
  );
}
