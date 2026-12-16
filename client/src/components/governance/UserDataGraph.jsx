import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  Building2,
  Database,
  FilePlus2,
  HardDrive,
  Maximize2,
  RotateCcw,
  Share2,
  Trash2,
  UserCheck,
  X,
  ZoomIn,
  ZoomOut
} from "lucide-react";
import Button from "../ui/Button";
import Badge from "../ui/Badge";

const CARD_W = 236;
const CARD_H = 98;

const cleanPiiName = (raw = "") => String(raw).replace(/\s*\[.*?\]\s*$/, "").trim();

export default function UserDataGraph({ scopedData, allData, lineageHops = [] }) {
  const [selectedFieldId, setSelectedFieldId] = useState("ALL");
  const [pulseEnabled, setPulseEnabled] = useState(true);
  const [zoom, setZoom] = useState(0.84);
  const [pan, setPan] = useState({ x: 20, y: 20 });
  const [positions, setPositions] = useState({});
  const [selectedNodeId, setSelectedNodeId] = useState(null);
  const [hoveredNodeId, setHoveredNodeId] = useState(null);

  const dragRef = useRef(null);
  const canvasRef = useRef(null);

  // Build normalized PII fields
  const piiFields = useMemo(() => {
    return (scopedData.cat || []).map((c) => {
      const procIds = String(c.process_id || "")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s && s !== "UNASSIGNED");
      return { ...c, cleanName: cleanPiiName(c.data_element_name), procIds };
    });
  }, [scopedData.cat]);

  const activeFields = useMemo(() => {
    if (selectedFieldId === "ALL") return piiFields;
    return piiFields.filter((f) => f.item_id === selectedFieldId);
  }, [piiFields, selectedFieldId]);

  // Build dynamic nodes & edges from live DB data
  const { nodes, edges, defaultPositions } = useMemo(() => {
    const outNodes = [];
    const outEdges = [];
    const pos = {};

    // Column 1: Intake / User Submission
    const intakeNodeId = "intake";
    outNodes.push({
      id: intakeNodeId,
      col: 0,
      title: "User / Parent Submission",
      subtitle: `${(scopedData.col || []).length} Intake Channels • ${activeFields.length} Fields`,
      accent: "#059669",
      icon: UserCheck,
      kind: "Intake",
      details: (scopedData.col || []).map((c) => `${c.point_id}: ${c.point_name}`)
    });
    pos[intakeNodeId] = { x: 30, y: 180 };

    // Build Department participation map from activeFields -> processes -> departments + lineageHops
    const deptMap = new Map();
    const deptHandoffs = new Set();

    activeFields.forEach((field) => {
      const seen = new Set();
      const stageDepts = [];
      field.procIds.forEach((pid) => {
        const proc = (allData.pro || []).find((p) => p.process_id === pid);
        if (!proc) return;
        const depId = proc.department_id || "DEP-01";
        if (!seen.has(depId)) {
          seen.add(depId);
          stageDepts.push({ depId, procId: pid });
        }
      });

      stageDepts.forEach((entry, idx) => {
        const depObj = (allData.dep || []).find((d) => d.department_id === entry.depId);
        const saved = lineageHops.find((h) => h.item_id === field.item_id && h.to_dept_id === entry.depId);
        if (!deptMap.has(entry.depId)) {
          deptMap.set(entry.depId, {
            depId: entry.depId,
            name: depObj?.department_name || entry.depId,
            owner: saved?.responsible_role || depObj?.department_head_name || "Department Staff",
            isOrigin: idx === 0,
            masking: saved?.masking_level || (idx === 0 ? "UNMASKED" : "MASKED"),
            canCreate: Boolean(saved ? saved.can_create : idx === 0),
            canRead: true,
            canUpdate: Boolean(saved ? saved.can_update : idx === 0),
            canDelete: Boolean(saved ? saved.can_delete : false),
            created: [],
            received: []
          });
        }
        const d = deptMap.get(entry.depId);
        if (idx === 0) {
          d.isOrigin = true;
          d.canCreate = true;
          d.canUpdate = true;
          d.masking = "UNMASKED";
          const createdLabel = `${field.cleanName} (Origin via ${entry.procId})`;
          if (!d.created.includes(createdLabel)) d.created.push(createdLabel);
        } else {
          const originDepId = stageDepts[0].depId;
          const originDepObj = (allData.dep || []).find((x) => x.department_id === originDepId);
          const originName = originDepObj ? `${originDepId} (${originDepObj.department_name})` : originDepId;
          const recLabel = `${field.cleanName} ← from ${originName} (via ${entry.procId})`;
          if (!d.received.includes(recLabel)) d.received.push(recLabel);
        }
        if (idx > 0) {
          deptHandoffs.add(`${stageDepts[0].depId}->${entry.depId}`);
        }
      });
    });

    // Column 2: Dynamic Department Nodes
    const deptList = Array.from(deptMap.values());
    deptList.forEach((d, idx) => {
      const nid = `dep-${d.depId}`;
      outNodes.push({
        id: nid,
        col: 1,
        title: `${d.depId} — ${d.name}`,
        subtitle: `${d.owner} • ${d.masking === "UNMASKED" ? "Full" : "Masked"}`,
        badgeText: `C:${d.created.length} • R:${d.received.length}`,
        crudText: `${d.canCreate ? "Add " : ""}${d.canRead ? "View " : ""}${d.canUpdate ? "Edit " : ""}${d.canDelete ? "Del" : ""}`.trim(),
        accent: d.isOrigin ? "#059669" : "#1D4ED8",
        icon: d.isOrigin ? FilePlus2 : Building2,
        kind: d.isOrigin ? "Creates & Uses Data" : "Shared Department",
        details: [
          ...d.created.map((x) => `[Created] ${x}`),
          ...d.received.map((x) => `[Received] ${x}`)
        ]
      });
      pos[nid] = { x: 350, y: 24 + idx * 118 };

      if (d.created.length > 0) {
        outEdges.push({
          id: `e-intake-${nid}`,
          from: intakeNodeId,
          to: nid,
          label: `Creates (${d.created.length})`
        });
      }
    });

    // Handoff edges between origin depts and shared depts
    deptHandoffs.forEach((pair) => {
      const [fromId, toId] = pair.split("->");
      if (fromId !== toId) {
        outEdges.push({
          id: `e-dept-${fromId}-${toId}`,
          from: `dep-${fromId}`,
          to: `dep-${toId}`,
          label: "Shares"
        });
      }
    });

    // Column 3: Apps & Storage Nodes (filtered to only relevant apps when a single field is selected)
    const anyPaymentField = activeFields.some((f) => {
      if (/fee|payment|receipt|bank|pan|billing/i.test(f.cleanName || "")) return true;
      return f.procIds.some((pid) => {
        const pr = (allData.pro || []).find((p) => p.process_id === pid);
        return pr && /fee|payment|receipt|concession|billing/i.test(pr.process_name || "");
      });
    });

    const apps = (scopedData.app || []).filter((a) => {
      if (selectedFieldId === "ALL") return true;
      const isPayApp = /razorpay|ccavenue|payment|checkout|gateway/i.test(`${a.app_name || ""} ${a.vendor_legal_name || ""}`);
      return !isPayApp || anyPaymentField;
    });
    const stores = scopedData.str || [];
    apps.forEach((a, idx) => {
      const nid = `app-${a.app_id}`;
      outNodes.push({
        id: nid,
        col: 2,
        title: a.app_name,
        subtitle: `${a.app_id} • ${a.hosting_provider || "Cloud"}`,
        accent: "#0F2942",
        icon: Database,
        kind: "Application",
        details: [
          `Type: ${a.app_type || "Web App"}`,
          `Host: ${a.hosting_provider || "—"}`,
          a.vendor_legal_name ? `Managed by: ${a.vendor_legal_name}` : "In-House / Managed"
        ]
      });
      pos[nid] = { x: 690, y: 30 + idx * 124 };
      deptList.slice(0, 3).forEach((d) => {
        outEdges.push({ id: `e-dep-${d.depId}-${nid}`, from: `dep-${d.depId}`, to: nid, label: "Uses" });
      });
    });

    stores.forEach((s, idx) => {
      const nid = `str-${s.storage_id}`;
      outNodes.push({
        id: nid,
        col: 2,
        title: s.storage_name,
        subtitle: `${s.storage_id} • ${s.encryption_type || "Encrypted"}`,
        accent: "#0369A1",
        icon: HardDrive,
        kind: "Database / Storage",
        details: [`Location: ${s.physical_region || "India"}`, `Protection: ${s.encryption_type || "AES-256"}`]
      });
      pos[nid] = { x: 690, y: 30 + (apps.length + idx) * 124 };
      if (apps[0]) {
        outEdges.push({ id: `e-app-${apps[0].app_id}-${nid}`, from: `app-${apps[0].app_id}`, to: nid, label: "Stores" });
      }
    });

    // Column 4: External Vendors (only vendors linked to visible Apps) & Deletion
    const appVendorText = apps.map((a) => a.vendor_legal_name || "").join(" ");
    const vendors = (scopedData.proc || []).filter((v) => {
      if (selectedFieldId === "ALL") return true;
      if (appVendorText.trim()) {
        return appVendorText.includes(v.processor_id) || appVendorText.toLowerCase().includes((v.processor_name || "").toLowerCase());
      }
      const isPayVendor = /razorpay|ccavenue|payment|gateway/i.test(`${v.processor_name} ${v.service_provided}`);
      return !isPayVendor || anyPaymentField;
    });
    vendors.forEach((v, idx) => {
      const nid = `proc-${v.processor_id}`;
      outNodes.push({
        id: nid,
        col: 3,
        title: v.processor_name,
        subtitle: `${v.processor_id} • ${v.dpa_signed ? "DPA Signed" : "No DPA"}`,
        accent: "#B45309",
        icon: Share2,
        kind: "External Vendor",
        details: [`Service: ${v.service_provided}`, `Country: ${v.country || "India"}`]
      });
      pos[nid] = { x: 1020, y: 30 + idx * 118 };
      if (apps[0]) {
        outEdges.push({ id: `e-app-proc-${v.processor_id}`, from: `app-${apps[0].app_id}`, to: nid, label: "DPA Share" });
      }
    });

    const rets = scopedData.ret || [];
    rets.forEach((r, idx) => {
      const nid = `ret-${r.rule_id}`;
      outNodes.push({
        id: nid,
        col: 3,
        title: `Delete: ${r.data_category}`,
        subtitle: `${r.retention_months} Mo • ${r.disposal_method}`,
        accent: "#B91C1C",
        icon: Trash2,
        kind: "Retention & Deletion",
        details: [`Retention: ${r.retention_months} Months`, `Trigger: ${r.trigger_event || "Purpose Completed"}`, `Method: ${r.disposal_method}`]
      });
      pos[nid] = { x: 1020, y: 30 + (vendors.length + idx) * 118 };
      if (stores[0]) {
        outEdges.push({ id: `e-str-ret-${r.rule_id}`, from: `str-${stores[0].storage_id}`, to: nid, label: "Purges" });
      }
    });

    return { nodes: outNodes, edges: outEdges, defaultPositions: pos };
  }, [scopedData, allData.pro, allData.dep, activeFields, lineageHops]);

  useEffect(() => {
    setPositions((prev) => {
      const merged = { ...defaultPositions };
      Object.keys(prev).forEach((k) => {
        if (merged[k]) merged[k] = prev[k];
      });
      return merged;
    });
  }, [defaultPositions]);

  const activeFocusId = hoveredNodeId || selectedNodeId;
  const connectedNodeIds = useMemo(() => {
    if (!activeFocusId) return null;
    const s = new Set([activeFocusId]);
    edges.forEach((e) => {
      if (e.from === activeFocusId) s.add(e.to);
      if (e.to === activeFocusId) s.add(e.from);
    });
    return s;
  }, [activeFocusId, edges]);

  const handleNodePointerDown = (e, nodeId) => {
    e.stopPropagation();
    const pos = positions[nodeId] || defaultPositions[nodeId] || { x: 0, y: 0 };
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

  const handleCanvasPointerDown = (e) => {
    dragRef.current = {
      type: "pan",
      startX: e.clientX,
      startY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false
    };
  };

  const handlePointerMove = (e) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) d.moved = true;
    if (d.type === "node") {
      setPositions((prev) => ({
        ...prev,
        [d.nodeId]: { x: Math.max(10, d.origX + dx / zoom), y: Math.max(10, d.origY + dy / zoom) }
      }));
    } else if (d.type === "pan") {
      setPan({ x: d.origX + dx, y: d.origY + dy });
    }
  };

  const handlePointerUp = () => {
    const d = dragRef.current;
    if (d && d.type === "node" && !d.moved) {
      setSelectedNodeId((prev) => (prev === d.nodeId ? null : d.nodeId));
    }
    dragRef.current = null;
  };

  const buildEdgePath = (edge) => {
    const fromPos = positions[edge.from] || defaultPositions[edge.from];
    const toPos = positions[edge.to] || defaultPositions[edge.to];
    if (!fromPos || !toPos) return { path: "", midX: 0, midY: 0 };
    const x1 = fromPos.x + CARD_W;
    const y1 = fromPos.y + CARD_H / 2;
    const x2 = toPos.x;
    const y2 = toPos.y + CARD_H / 2;
    const cx = Math.max(40, Math.abs(x2 - x1) * 0.45);
    return {
      path: `M ${x1} ${y1} C ${x1 + cx} ${y1}, ${x2 - cx} ${y2}, ${x2} ${y2}`,
      midX: (x1 + x2) / 2,
      midY: (y1 + y2) / 2
    };
  };

  const fitToView = () => {
    const el = canvasRef.current;
    if (!el || nodes.length === 0) return;
    let maxX = 0;
    let maxY = 0;
    nodes.forEach((n) => {
      const p = positions[n.id] || defaultPositions[n.id] || { x: 0, y: 0 };
      maxX = Math.max(maxX, p.x + CARD_W);
      maxY = Math.max(maxY, p.y + CARD_H);
    });
    const rect = el.getBoundingClientRect();
    const nextZoom = Number(Math.max(0.45, Math.min(1.05, Math.min((rect.width - 40) / (maxX + 40), (rect.height - 40) / (maxY + 40)))).toFixed(2));
    setZoom(nextZoom);
    setPan({ x: 20, y: 20 });
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;

  return (
    <div className="space-y-4">
      {/* Controls Bar */}
      <div className="bg-surface border border-hairline rounded px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-ink-primary">Dynamic User &amp; Department Flow Graph</span>
          <select
            value={selectedFieldId}
            onChange={(e) => setSelectedFieldId(e.target.value)}
            className="h-8 px-2.5 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary outline-none focus:border-brand max-w-[260px]"
          >
            <option value="ALL">All User Data ({piiFields.length} Fields)</option>
            {piiFields.map((f) => (
              <option key={f.item_id} value={f.item_id}>
                {f.item_id} — {f.cleanName}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPulseEnabled((p) => !p)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium border transition-colors ${
              pulseEnabled ? "bg-brand/10 text-brand border-brand/30" : "bg-canvas text-ink-muted border-hairline"
            }`}
          >
            <Activity className="w-3.5 h-3.5" />
            <span>Pulse: {pulseEnabled ? "ON" : "OFF"}</span>
          </button>
          <Button variant="secondary" size="xs" onClick={() => setZoom((z) => Number(Math.max(0.45, z - 0.1).toFixed(2)))}><ZoomOut className="w-3.5 h-3.5" /></Button>
          <span className="text-xs font-mono text-ink-secondary px-1.5">{Math.round(zoom * 100)}%</span>
          <Button variant="secondary" size="xs" onClick={() => setZoom((z) => Number(Math.min(1.5, z + 0.1).toFixed(2)))}><ZoomIn className="w-3.5 h-3.5" /></Button>
          <Button variant="secondary" size="xs" onClick={fitToView}><Maximize2 className="w-3.5 h-3.5" /><span className="hidden sm:inline">Fit</span></Button>
          <Button variant="secondary" size="xs" onClick={() => { setPositions({ ...defaultPositions }); setZoom(0.84); setPan({ x: 20, y: 20 }); }}>
            <RotateCcw className="w-3.5 h-3.5" /><span className="hidden sm:inline">Reset</span>
          </Button>
        </div>
      </div>

      {/* Interactive Canvas + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className={`${selectedNode ? "lg:col-span-8" : "lg:col-span-12"} relative h-[640px] bg-canvas border border-hairline rounded overflow-hidden cursor-grab active:cursor-grabbing select-none`}
          style={{
            backgroundImage: "radial-gradient(var(--border-hairline) 1px, transparent 1px)",
            backgroundSize: "20px 20px"
          }}
        >
          <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "0 0" }} className="absolute inset-0">
            <svg width="1600" height="1200" className="overflow-visible pointer-events-none">
              <defs>
                <marker id="udg-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--accent)" />
                </marker>
                <marker id="udg-arrow-muted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--text-muted)" />
                </marker>
              </defs>
              {(() => {
                const nodeWave = {};
                for (let pass = 0; pass < 8; pass++) {
                  edges.forEach((e) => {
                    const nextW = (nodeWave[e.from] || 0) + 1;
                    if (nextW > (nodeWave[e.to] || 0)) nodeWave[e.to] = nextW;
                  });
                }
                const getEdgeStyle = (edge) => {
                  const lbl = (edge.label || "").toLowerCase();
                  if (lbl.includes("create")) return { color: "#059669", shape: "circle" };
                  if (lbl.includes("share")) return { color: "#1D4ED8", shape: "diamond" };
                  if (lbl.includes("use")) return { color: "#0F766E", shape: "triangle" };
                  return { color: "#7C3AED", shape: "pill" };
                };
                return edges.map((edge) => {
                  const { path, midX, midY } = buildEdgePath(edge);
                  if (!path) return null;
                  const isHi = !activeFocusId || edge.from === activeFocusId || edge.to === activeFocusId;
                  const wave = nodeWave[edge.from] || 0;
                  const pulseDelay = `${(wave * 0.85).toFixed(2)}s`;
                  const seqNum = wave + 1;
                  const pStyle = getEdgeStyle(edge);
                  return (
                    <g key={edge.id} style={{ opacity: isHi ? 1 : 0.2 }}>
                      <path
                        d={path}
                        fill="none"
                        stroke={isHi && activeFocusId ? pStyle.color : "var(--text-muted)"}
                        strokeWidth={isHi && activeFocusId ? 2.2 : 1.4}
                        strokeDasharray={pulseEnabled ? "8 6" : undefined}
                        markerEnd={isHi && activeFocusId ? "url(#udg-arrow)" : "url(#udg-arrow-muted)"}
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
                          {pStyle.shape === "circle" && (
                            <circle r="3.6" fill={pStyle.color}>
                              <animateMotion dur="2.4s" begin={pulseDelay} repeatCount="indefinite" path={path} />
                            </circle>
                          )}
                          {pStyle.shape === "diamond" && (
                            <rect x="-4" y="-4" width="8" height="8" rx="1" transform="rotate(45)" fill={pStyle.color}>
                              <animateMotion dur="2.4s" begin={pulseDelay} repeatCount="indefinite" path={path} />
                            </rect>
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
                          x="-42"
                          y="-10"
                          width="84"
                          height="20"
                          rx="3"
                          fill="var(--bg-surface)"
                          stroke={isHi && activeFocusId ? pStyle.color : "var(--border-hairline)"}
                        />
                        <circle cx="-31" cy="0" r="7" fill={pStyle.color} opacity="0.16" />
                        <text x="-31" y="0" textAnchor="middle" dominantBaseline="central" fontSize="8.5" fontWeight="700" fill={pStyle.color}>
                          {seqNum}
                        </text>
                        <text x="7" y="0" textAnchor="middle" dominantBaseline="central" fontSize="9" fontWeight="500" fill="var(--text-secondary)">
                          {edge.label}
                        </text>
                      </g>
                    </g>
                  );
                });
              })()}
            </svg>

            {nodes.map((node) => {
              const Icon = node.icon;
              const pos = positions[node.id] || defaultPositions[node.id] || { x: 0, y: 0 };
              const isSelected = selectedNodeId === node.id;
              const isDimmed = connectedNodeIds && !connectedNodeIds.has(node.id);
              return (
                <div
                  key={node.id}
                  onPointerDown={(e) => handleNodePointerDown(e, node.id)}
                  onMouseEnter={() => setHoveredNodeId(node.id)}
                  onMouseLeave={() => setHoveredNodeId(null)}
                  style={{ left: pos.x, top: pos.y, width: CARD_W, height: CARD_H, borderLeftColor: node.accent, opacity: isDimmed ? 0.35 : 1 }}
                  className={`absolute bg-surface border border-hairline border-l-4 rounded p-2.5 cursor-move transition-opacity ${
                    isSelected ? "ring-2 ring-brand border-brand" : "hover:border-brand/60"
                  }`}
                >
                  <div className="flex items-start gap-2">
                    <div className="w-7 h-7 rounded-sm bg-subtle border border-hairline text-brand flex items-center justify-center flex-shrink-0">
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[12px] font-semibold text-ink-primary truncate">{node.title}</div>
                      <div className="text-[10.5px] text-ink-muted truncate">{node.subtitle}</div>
                    </div>
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-1 text-[10px]">
                    <span className="px-1.5 py-0.5 rounded-sm bg-subtle text-ink-secondary font-medium truncate">
                      {node.badgeText || node.kind}
                    </span>
                    <span className="font-mono text-brand truncate">
                      {node.crudText || `In:${edges.filter((e) => e.to === node.id).length} Out:${edges.filter((e) => e.from === node.id).length}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {selectedNode && (
          <div className="lg:col-span-4 bg-surface border border-hairline rounded p-4 space-y-3 h-[640px] flex flex-col">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-hairline">
              <div>
                <Badge variant="accent">{selectedNode.kind}</Badge>
                <h4 className="text-sm font-semibold text-ink-primary mt-1">{selectedNode.title}</h4>
                <p className="text-xs text-ink-muted">{selectedNode.subtitle}</p>
              </div>
              <button type="button" onClick={() => setSelectedNodeId(null)} className="p-1 rounded-sm text-ink-muted hover:bg-hover">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
              {(selectedNode.details || []).length === 0 ? (
                <div className="text-xs text-ink-muted p-3 border border-dashed border-hairline rounded">No linked items.</div>
              ) : (
                selectedNode.details.map((line, i) => (
                  <div key={i} className="p-2 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary">
                    {line}
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
