import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  GitMerge,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus
} from "lucide-react";
import { API_BASE } from "../../config";
import { useToast } from "../ui/Toast";
import { useConfirm } from "../ui/ConfirmDialog";
import Drawer from "../ui/Drawer";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";

const STAGE_ACTIONS = [
  { value: "COLLECT_INITIAL", label: "Collects Initial Data (Origin)" },
  { value: "USE_AND_ADD_FIELDS", label: "Receives Data & Adds More Fields" },
  { value: "USE_SUBSET_AND_EXTERNAL", label: "Receives Subset + Adds External Users" },
  { value: "ARCHIVE_OR_DELETE", label: "Archives / Deletes Data" }
];

const MASKING_LEVELS = [
  { value: "UNMASKED", label: "UNMASKED (Full Access)" },
  { value: "MASKED", label: "MASKED (e.g. Aadhaar XXXX1234)" },
  { value: "RESTRICTED", label: "RESTRICTED (Name / Allergies Only)" }
];

const DATA_FORMATS = [
  "Digital Form / Encrypted Text",
  "ERP Portal / Masked View",
  "POS / Register",
  "PDF / File Upload",
  "Encrypted Archive"
];

function parseProcIds(raw = "") {
  return String(raw || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && s !== "UNASSIGNED");
}

function cleanItemName(raw = "") {
  return String(raw).replace(/\s*\[.*?\]\s*$/, "").trim();
}

export default function FormLineage({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [hops, setHops] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [depts, setDepts] = useState([]);
  const [viewMode, setViewMode] = useState("by_field"); // "by_field" | "by_dept"
  const [itemFilter, setItemFilter] = useState("ALL");
  const [expandedItemId, setExpandedItemId] = useState(null);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [isExtraOpen, setIsExtraOpen] = useState(false);
  const [showRouting, setShowRouting] = useState(false);

  const [form, setForm] = useState({
    lineageId: "",
    itemId: "",
    stageOrder: 1,
    fromDeptId: "ORIGIN",
    toDeptId: "",
    stageAction: "COLLECT_INITIAL",
    extraFields: "",
    allowsExternalUsers: false,
    externalUserTypes: "",
    dataFormat: DATA_FORMATS[0],
    responsibleRole: "",
    canCreate: true,
    canRead: true,
    canUpdate: true,
    canDelete: false,
    maskingLevel: "UNMASKED",
    remarks: ""
  });

  const load = async () => {
    try {
      const q = `tenant_id=${encodeURIComponent(tenantId)}`;
      const [rLin, rCat, rProc, rDep] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/lineage?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/catalog?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/process?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/department?${q}`).then((r) => r.json()).catch(() => ({}))
      ]);
      if (rLin.success) setHops(rLin.items || []);
      if (rCat.success) setCatalog(rCat.items || []);
      if (rProc.success) setProcesses(rProc.items || []);
      if (rDep.success) setDepts(rDep.items || []);
    } catch (_) {}
  };

  useEffect(() => {
    load();
  }, [tenantId]);

  const scopedDepts = useMemo(
    () =>
      depts.filter(
        (d) =>
          (scopeEntity === "ALL" || d.entity_id === scopeEntity) &&
          (scopeCompany === "ALL" || d.company_id === scopeCompany)
      ),
    [depts, scopeEntity, scopeCompany]
  );

  const deptLabel = (deptId) => {
    if (!deptId || deptId === "ORIGIN") return "Origin / Intake";
    const found = depts.find((d) => d.department_id === deptId);
    return found ? `${found.department_id} — ${found.department_name}` : deptId;
  };

  const getNextLineageId = () => {
    const maxNum = hops.reduce((max, h) => {
      const m = String(h.lineage_id || "").match(/LIN-(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0);
    return `LIN-${String(maxNum + 1).padStart(2, "0")}`;
  };

  // Auto-derive Department stages from each PII field's linked Processes -> Departments, merged with saved CRUD/rule overrides
  const autoFlowByItem = useMemo(() => {
    return catalog
      .map((cat) => {
        const procIds = parseProcIds(cat.process_id);
        const autoDepts = [];
        const seenDept = new Set();

        procIds.forEach((pid) => {
          const proc = processes.find((p) => p.process_id === pid);
          if (!proc) return;
          if (scopeEntity !== "ALL" && proc.entity_id && proc.entity_id !== scopeEntity) return;
          if (scopeCompany !== "ALL" && proc.company_id && proc.company_id !== scopeCompany) return;
          const depId = proc.department_id || "DEP-01";
          if (!seenDept.has(depId)) {
            seenDept.add(depId);
            autoDepts.push({ depId, procId: pid, procName: proc.process_name });
          }
        });

        const savedForItem = hops.filter((h) => h.item_id === cat.item_id);
        const stages = [];

        autoDepts.forEach((entry, idx) => {
          const saved = savedForItem.find((h) => h.to_dept_id === entry.depId);
          if (saved) {
            stages.push({ ...saved, procId: entry.procId, procName: entry.procName, isAuto: false });
          } else {
            const deptObj = depts.find((d) => d.department_id === entry.depId);
            stages.push({
              lineage_id: null,
              isAuto: true,
              item_id: cat.item_id,
              stage_order: idx + 1,
              from_dept_id: idx === 0 ? "ORIGIN" : autoDepts[0].depId,
              to_dept_id: entry.depId,
              procId: entry.procId,
              procName: entry.procName,
              stage_action: idx === 0 ? "COLLECT_INITIAL" : "USE_AND_ADD_FIELDS",
              extra_fields: "",
              allows_external_users: 0,
              external_user_types: "",
              data_format: DATA_FORMATS[0],
              responsible_role: deptObj?.department_head_name || "Department Staff",
              can_create: idx === 0 ? 1 : 0,
              can_read: 1,
              can_update: idx === 0 ? 1 : 0,
              can_delete: 0,
              masking_level: idx === 0 ? "UNMASKED" : "MASKED",
              remarks: `Auto-linked via ${entry.procId}`
            });
          }
        });

        // Include any extra manual hops not in autoDepts
        savedForItem.forEach((h) => {
          if (!seenDept.has(h.to_dept_id)) {
            stages.push({ ...h, isAuto: false });
          }
        });

        stages.sort((a, b) => (Number(a.stage_order) || 0) - (Number(b.stage_order) || 0));
        return { cat, stages };
      })
      .filter(({ cat, stages }) => {
        if (stages.length === 0) return false;
        if (itemFilter !== "ALL" && cat.item_id !== itemFilter) return false;
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          cat.item_id?.toLowerCase().includes(q) ||
          cat.data_element_name?.toLowerCase().includes(q) ||
          stages.some(
            (s) =>
              s.responsible_role?.toLowerCase().includes(q) ||
              s.extra_fields?.toLowerCase().includes(q) ||
              deptLabel(s.to_dept_id).toLowerCase().includes(q)
          )
        );
      });
  }, [catalog, processes, depts, hops, scopeEntity, scopeCompany, itemFilter, search]);

  const byDepartment = useMemo(() => {
    const map = {};
    autoFlowByItem.forEach(({ cat, stages }) => {
      stages.forEach((st) => {
        const depId = st.to_dept_id || "DEP-01";
        if (!map[depId]) map[depId] = [];
        map[depId].push({ cat, st });
      });
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [autoFlowByItem]);

  const openEditStage = (st) => {
    setEditingId(st.lineage_id || null);
    setShowRouting(false);
    setIsExtraOpen(Boolean(st.extra_fields || st.allows_external_users));
    setForm({
      lineageId: st.lineage_id || "",
      itemId: st.item_id,
      stageOrder: Number(st.stage_order) || 1,
      fromDeptId: st.from_dept_id || "ORIGIN",
      toDeptId: st.to_dept_id || "",
      stageAction: st.stage_action || "COLLECT_INITIAL",
      extraFields: st.extra_fields || "",
      allowsExternalUsers: Boolean(st.allows_external_users),
      externalUserTypes: st.external_user_types || "",
      dataFormat: st.data_format || DATA_FORMATS[0],
      responsibleRole: st.responsible_role || "",
      canCreate: Boolean(st.can_create),
      canRead: Boolean(st.can_read),
      canUpdate: Boolean(st.can_update),
      canDelete: Boolean(st.can_delete),
      maskingLevel: st.masking_level || "UNMASKED",
      remarks: st.remarks || ""
    });
    setDrawerOpen(true);
  };

  const openAddExtraStage = (presetItemId) => {
    const targetItem = presetItemId || (itemFilter !== "ALL" ? itemFilter : catalog[0]?.item_id || "CAT-01");
    const current = autoFlowByItem.find((x) => x.cat.item_id === targetItem)?.stages || [];
    setEditingId(null);
    setShowRouting(true);
    setIsExtraOpen(false);
    setForm({
      lineageId: "",
      itemId: targetItem,
      stageOrder: current.length + 1,
      fromDeptId: current[current.length - 1]?.to_dept_id || "ORIGIN",
      toDeptId: scopedDepts[0]?.department_id || "",
      stageAction: "USE_SUBSET_AND_EXTERNAL",
      extraFields: "",
      allowsExternalUsers: false,
      externalUserTypes: "",
      dataFormat: DATA_FORMATS[0],
      responsibleRole: "",
      canCreate: false,
      canRead: true,
      canUpdate: false,
      canDelete: false,
      maskingLevel: "RESTRICTED",
      remarks: ""
    });
    setDrawerOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const lid = (editingId || form.lineageId.trim() || getNextLineageId()).toUpperCase();
    const targetDept = depts.find((d) => d.department_id === form.toDeptId);
    await fetch(`${API_BASE}/dpdp/ropa/lineage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
        lineage_id: lid,
        entity_id: targetDept?.entity_id || (scopeEntity !== "ALL" ? scopeEntity : "ENT-01"),
        company_id: targetDept?.company_id || (scopeCompany !== "ALL" ? scopeCompany : "CMP-01"),
        item_id: form.itemId,
        stage_order: Number(form.stageOrder) || 1,
        from_dept_id: form.fromDeptId,
        to_dept_id: form.toDeptId,
        stage_action: form.stageAction,
        extra_fields: form.extraFields,
        allows_external_users: form.allowsExternalUsers ? 1 : 0,
        external_user_types: form.externalUserTypes,
        data_format: form.dataFormat,
        responsible_role: form.responsibleRole,
        can_create: form.canCreate ? 1 : 0,
        can_read: form.canRead ? 1 : 0,
        can_update: form.canUpdate ? 1 : 0,
        can_delete: form.canDelete ? 1 : 0,
        masking_level: form.maskingLevel,
        remarks: form.remarks
      })
    });
    addToast(`Permissions & lineage saved (${lid})`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (lid) => {
    if (!lid) return;
    const ok = await confirmAction({
      title: `Reset Stage ${lid}?`,
      message: "Reset custom rules for this department stage back to auto-linked defaults?",
      confirmLabel: "Reset Stage",
      variant: "warning"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/lineage/${lid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Custom stage ${lid} removed`, "info");
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">
            Auto-Linked Cross-Department Data Lineage &amp; CRUD Permissions
          </h3>
          <p className="text-[12.5px] text-ink-muted">
            Automatically built from your <strong>PII Field → Process → Department</strong> links. Click <strong>Edit Rules</strong> on any stage to set responsible roles, CRUD rights, extra fields, or external users.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-sm border border-hairline bg-canvas p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("by_field")}
              className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors ${
                viewMode === "by_field" ? "bg-brand text-white" : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              By PII Field
            </button>
            <button
              type="button"
              onClick={() => setViewMode("by_dept")}
              className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors ${
                viewMode === "by_dept" ? "bg-brand text-white" : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Department-Wise
            </button>
          </div>
          <select
            value={itemFilter}
            onChange={(e) => setItemFilter(e.target.value)}
            className="h-8 px-2.5 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary outline-none focus:border-brand"
          >
            <option value="ALL">All PII Fields ({catalog.length})</option>
            {catalog.map((c) => (
              <option key={c.item_id} value={c.item_id}>
                {c.item_id} — {cleanItemName(c.data_element_name)}
              </option>
            ))}
          </select>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dept, role, field..."
              className="h-8 pl-8 pr-3 w-44 rounded-sm bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Button size="sm" onClick={() => openAddExtraStage()}>
            <Plus className="w-3.5 h-3.5" />
            <span>Add Extra Dept Stage</span>
          </Button>
        </div>
      </div>

      {autoFlowByItem.length === 0 ? (
        <EmptyState
          icon={GitMerge}
          title="No department links found"
          description="Assign PII Fields to Processes in the PII Fields tab and their Department lineage will appear here automatically."
        />
      ) : viewMode === "by_dept" ? (
        <div className="space-y-4">
          {byDepartment.map(([depId, entries]) => (
            <div key={depId} className="bg-surface border border-hairline rounded overflow-hidden">
              <div className="px-4 py-2.5 bg-subtle border-b border-hairline flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge variant="accent">{depId}</Badge>
                  <span className="text-sm font-semibold text-ink-primary">
                    {depts.find((d) => d.department_id === depId)?.department_name || depId}
                  </span>
                  <Badge variant="neutral">{entries.length} PII Fields</Badge>
                </div>
                <Button
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    setEditingId(null);
                    setShowRouting(true);
                    setIsExtraOpen(false);
                    setForm({
                      lineageId: "",
                      itemId: catalog[0]?.item_id || "CAT-01",
                      stageOrder: 2,
                      fromDeptId: "DEP-01",
                      toDeptId: depId,
                      stageAction: "USE_AND_ADD_FIELDS",
                      extraFields: "",
                      allowsExternalUsers: false,
                      externalUserTypes: "",
                      dataFormat: DATA_FORMATS[0],
                      responsibleRole: depts.find((d) => d.department_id === depId)?.department_head_name || "",
                      canCreate: false,
                      canRead: true,
                      canUpdate: false,
                      canDelete: false,
                      maskingLevel: "MASKED",
                      remarks: ""
                    });
                    setDrawerOpen(true);
                  }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Field to {depId}</span>
                </Button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-canvas text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                    <tr>
                      <th className="py-2.5 px-3.5 font-semibold">PII Field</th>
                      <th className="py-2.5 px-3.5 font-semibold">Process / Source</th>
                      <th className="py-2.5 px-3.5 font-semibold">Owner &amp; Visibility</th>
                      <th className="py-2.5 px-3.5 font-semibold">CRUD Rights</th>
                      <th className="py-2.5 px-3.5 font-semibold text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {entries.map(({ cat, st }, idx) => (
                      <tr key={`${depId}-${cat.item_id}-${idx}`} className="hover:bg-hover/70 transition-colors">
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span className="font-mono text-xs font-semibold text-brand mr-2">{cat.item_id}</span>
                          <span className="font-medium text-ink-primary">{cleanItemName(cat.data_element_name)}</span>
                        </td>
                        <td className="py-2.5 px-3.5 text-xs text-ink-secondary">
                          {st.procId ? (
                            <span className="inline-flex items-center gap-1 mr-1.5">
                              <Badge variant="neutral">{st.procId}</Badge>
                              <span className="text-ink-primary font-medium">{st.procName}</span>
                            </span>
                          ) : null}
                          <div className="text-[11px] text-ink-muted mt-0.5">From: {deptLabel(st.from_dept_id)}</div>
                        </td>
                        <td className="py-2.5 px-3.5 text-xs">
                          <div className="font-medium text-ink-primary">{st.responsible_role || "—"}</div>
                          <div className="text-[11px] text-ink-muted">{st.masking_level || "UNMASKED"}</div>
                        </td>
                        <td className="py-2.5 px-3.5">
                          <div className="flex flex-wrap gap-1">
                            <Badge variant={st.can_create ? "success" : "neutral"}>Add {st.can_create ? "✓" : "✗"}</Badge>
                            <Badge variant={st.can_read ? "success" : "neutral"}>View {st.can_read ? "✓" : "✗"}</Badge>
                            <Badge variant={st.can_update ? "success" : "neutral"}>Edit {st.can_update ? "✓" : "✗"}</Badge>
                            <Badge variant={st.can_delete ? "danger" : "neutral"}>Del {st.can_delete ? "✓" : "✗"}</Badge>
                          </div>
                        </td>
                        <td className="py-2.5 px-3.5 text-right">
                          <Button variant="secondary" size="xs" onClick={() => openEditStage(st)}>
                            <Pencil className="w-3 h-3" />
                            <span>Edit Rules</span>
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-surface border border-hairline rounded overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-subtle text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-2.5 px-3.5 font-semibold">PII Field</th>
                  <th className="py-2.5 px-3.5 font-semibold">Department Flow (Click any Dept to edit rules)</th>
                  <th className="py-2.5 px-3.5 font-semibold">Origin Owner</th>
                  <th className="py-2.5 px-3.5 font-semibold text-right">Stages</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {autoFlowByItem.map(({ cat, stages }) => {
                  const isExpanded = expandedItemId === cat.item_id;
                  const firstStage = stages[0];
                  return (
                    <React.Fragment key={cat.item_id}>
                      <tr className="hover:bg-hover/70 transition-colors">
                        <td className="py-2.5 px-3.5 whitespace-nowrap">
                          <span className="font-mono text-xs font-semibold text-brand mr-2">{cat.item_id}</span>
                          <span className="font-medium text-ink-primary">{cleanItemName(cat.data_element_name)}</span>
                        </td>
                        <td className="py-2.5 px-3.5">
                          <div className="flex flex-wrap items-center gap-1">
                            {stages.map((st, idx) => {
                              const dObj = depts.find((d) => d.department_id === st.to_dept_id);
                              const shortName = dObj?.department_name
                                ? dObj.department_name.split("&")[0].trim()
                                : st.to_dept_id;
                              return (
                                <React.Fragment key={`${cat.item_id}-${st.to_dept_id}-${idx}`}>
                                  <button
                                    type="button"
                                    onClick={() => openEditStage(st)}
                                    title={`Edit rules for ${deptLabel(st.to_dept_id)} (Owner: ${st.responsible_role})`}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm border text-xs transition-colors ${
                                      st.isAuto
                                        ? "bg-canvas border-hairline text-ink-secondary hover:border-brand"
                                        : "bg-brand/10 border-brand/30 text-brand font-medium"
                                    }`}
                                  >
                                    <span className="font-mono text-[11px] font-semibold">{st.to_dept_id}</span>
                                    <span className="truncate max-w-[110px]">{shortName}</span>
                                    {Boolean(st.allows_external_users) && (
                                      <UserPlus className="w-3 h-3 text-[#8A4B08] dark:text-amber-300" />
                                    )}
                                  </button>
                                  {idx < stages.length - 1 && (
                                    <ArrowRight className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" />
                                  )}
                                </React.Fragment>
                              );
                            })}
                          </div>
                        </td>
                        <td className="py-2.5 px-3.5 text-xs text-ink-secondary whitespace-nowrap">
                          {firstStage?.responsible_role || "—"}
                        </td>
                        <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <Button
                              variant="secondary"
                              size="xs"
                              onClick={() => setExpandedItemId(isExpanded ? null : cat.item_id)}
                            >
                              {isExpanded ? "Hide" : `${stages.length} Stages`}
                            </Button>
                            <Button
                              variant="ghost"
                              size="xs"
                              onClick={() => openAddExtraStage(cat.item_id)}
                              title="Add extra department stage"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-canvas/70">
                          <td colSpan={4} className="p-3.5">
                            <div className="flex items-stretch gap-3 overflow-x-auto pb-1">
                              {stages.map((st, idx) => (
                                <React.Fragment key={`${cat.item_id}-exp-${st.to_dept_id}-${idx}`}>
                                  <div className="min-w-[245px] max-w-[280px] flex-shrink-0 bg-surface border border-hairline border-t-4 border-t-brand rounded p-3 flex flex-col justify-between space-y-2">
                                    <div className="space-y-1.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className="text-[11px] font-mono font-semibold text-brand">
                                          STAGE {st.stage_order} • {st.isAuto ? "Auto" : st.lineage_id}
                                        </span>
                                        <div className="inline-flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() => openEditStage(st)}
                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-sm text-[11px] font-medium text-brand hover:bg-brand/10"
                                          >
                                            <Pencil className="w-3 h-3" />
                                            <span>Edit</span>
                                          </button>
                                          {!st.isAuto && (
                                            <button
                                              type="button"
                                              onClick={() => handleDelete(st.lineage_id)}
                                              className="p-1 rounded-sm text-ink-muted hover:text-rose-600"
                                            >
                                              <Trash2 className="w-3 h-3" />
                                            </button>
                                          )}
                                        </div>
                                      </div>
                                      <div className="text-xs font-semibold text-ink-primary">{deptLabel(st.to_dept_id)}</div>
                                      <div className="text-[11px] text-ink-muted">
                                        {st.procId ? `Via ${st.procId} • ` : ""}{st.masking_level || "UNMASKED"}
                                      </div>
                                      {st.extra_fields && (
                                        <div className="text-[11px] bg-canvas border border-hairline rounded-sm p-1.5">
                                          <strong>Extra:</strong> {st.extra_fields}
                                        </div>
                                      )}
                                      {Boolean(st.allows_external_users) && (
                                        <div className="text-[11px] text-[#8A4B08] dark:text-amber-300 font-medium">
                                          + External Users: {st.external_user_types || "Allowed"}
                                        </div>
                                      )}
                                    </div>
                                    <div className="pt-2 border-t border-hairline space-y-1.5 text-[11px]">
                                      <div className="text-ink-secondary">
                                        Owner: <strong className="text-ink-primary">{st.responsible_role || "—"}</strong>
                                      </div>
                                      <div className="flex flex-wrap gap-1">
                                        <Badge variant={st.can_create ? "success" : "neutral"}>Add {st.can_create ? "✓" : "✗"}</Badge>
                                        <Badge variant={st.can_read ? "success" : "neutral"}>View {st.can_read ? "✓" : "✗"}</Badge>
                                        <Badge variant={st.can_update ? "success" : "neutral"}>Edit {st.can_update ? "✓" : "✗"}</Badge>
                                        <Badge variant={st.can_delete ? "danger" : "neutral"}>Del {st.can_delete ? "✓" : "✗"}</Badge>
                                      </div>
                                    </div>
                                  </div>
                                  {idx < stages.length - 1 && (
                                    <div className="flex items-center text-brand flex-shrink-0">
                                      <ArrowRight className="w-4 h-4" />
                                    </div>
                                  )}
                                </React.Fragment>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingId ? `Edit Stage Rules (${editingId})` : "Set Department Permissions & Rules"}
        subtitle="Simple 3-step setup — keeps all data clean and organized"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {/* Context Summary Banner */}
          <div className="p-3 rounded-sm bg-subtle border border-hairline flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-ink-primary truncate">
                {form.itemId} • Stage {form.stageOrder}: {deptLabel(form.toDeptId)}
              </div>
              <div className="text-[11px] text-ink-muted truncate">
                From: {deptLabel(form.fromDeptId)}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowRouting((s) => !s)}
              className="text-[11px] font-medium text-brand hover:underline flex-shrink-0"
            >
              {showRouting ? "Done" : "Change Dept"}
            </button>
          </div>

          {showRouting && (
            <div className="p-3 rounded-sm bg-canvas border border-hairline space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Select
                  label="PII Field (CAT)"
                  value={form.itemId}
                  onChange={(e) => setForm({ ...form, itemId: e.target.value })}
                >
                  {catalog.map((c) => (
                    <option key={c.item_id} value={c.item_id}>
                      {c.item_id} — {cleanItemName(c.data_element_name)}
                    </option>
                  ))}
                </Select>
                <Input
                  label="Stage #"
                  type="number"
                  min={1}
                  required
                  value={form.stageOrder}
                  onChange={(e) => setForm({ ...form, stageOrder: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Select
                  label="From Department"
                  value={form.fromDeptId}
                  onChange={(e) => setForm({ ...form, fromDeptId: e.target.value })}
                >
                  <option value="ORIGIN">ORIGIN (Initial Collection)</option>
                  {scopedDepts.map((d) => (
                    <option key={d.department_id} value={d.department_id}>
                      {d.department_id} — {d.department_name}
                    </option>
                  ))}
                </Select>
                <Select
                  label="To Department *"
                  required
                  value={form.toDeptId}
                  onChange={(e) => setForm({ ...form, toDeptId: e.target.value })}
                >
                  <option value="">Select Department...</option>
                  {scopedDepts.map((d) => (
                    <option key={d.department_id} value={d.department_id}>
                      {d.department_id} — {d.department_name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>
          )}

          {/* 1. Who & What Permissions */}
          <div className="p-3.5 rounded-sm bg-canvas border border-hairline space-y-3">
            <div className="text-xs font-semibold text-ink-primary">1. Who Is Responsible &amp; Their Access</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Input
                label="Responsible Role / Owner *"
                required
                value={form.responsibleRole}
                onChange={(e) => setForm({ ...form, responsibleRole: e.target.value })}
                placeholder="e.g. Class Teacher"
              />
              <Select
                label="Data Visibility"
                value={form.maskingLevel}
                onChange={(e) => setForm({ ...form, maskingLevel: e.target.value })}
              >
                {MASKING_LEVELS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="grid grid-cols-4 gap-2 pt-1 text-xs">
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.canCreate} onChange={(e) => setForm({ ...form, canCreate: e.target.checked })} className="accent-brand" />
                <span>Add</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.canRead} onChange={(e) => setForm({ ...form, canRead: e.target.checked })} className="accent-brand" />
                <span>View</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.canUpdate} onChange={(e) => setForm({ ...form, canUpdate: e.target.checked })} className="accent-brand" />
                <span>Edit</span>
              </label>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input type="checkbox" checked={form.canDelete} onChange={(e) => setForm({ ...form, canDelete: e.target.checked })} className="accent-brand" />
                <span>Delete</span>
              </label>
            </div>
          </div>

          {/* 2. What Happens Here */}
          <div className="p-3.5 rounded-sm bg-canvas border border-hairline space-y-3">
            <div className="text-xs font-semibold text-ink-primary">2. What This Department Does</div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Select
                label="Action"
                value={form.stageAction}
                onChange={(e) => setForm({ ...form, stageAction: e.target.value })}
              >
                {STAGE_ACTIONS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </Select>
              <Select
                label="Data Format"
                value={form.dataFormat}
                onChange={(e) => setForm({ ...form, dataFormat: e.target.value })}
              >
                {DATA_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </Select>
            </div>
          </div>

          {/* 3. Optional Extras (New Fields / External Users) */}
          <button
            type="button"
            onClick={() => setIsExtraOpen((o) => !o)}
            className="text-xs font-medium text-brand hover:underline"
          >
            {isExtraOpen ? "− Hide extra fields & external users" : "+ Add extra fields or external/non-campus users (Optional)"}
          </button>

          {isExtraOpen && (
            <div className="p-3.5 rounded-sm bg-canvas border border-hairline space-y-3">
              <Input
                label="New Fields Added Here"
                value={form.extraFields}
                onChange={(e) => setForm({ ...form, extraFields: e.target.value })}
                placeholder="e.g. Roll No, Exam Marks, Attendance"
              />
              <label className="flex items-center gap-2 text-xs font-medium text-ink-primary cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.allowsExternalUsers}
                  onChange={(e) => setForm({ ...form, allowsExternalUsers: e.target.checked })}
                  className="accent-brand"
                />
                <span>Allows External / Non-Campus Users (e.g. Canteen Guests)</span>
              </label>
              {form.allowsExternalUsers && (
                <Input
                  label="Who Can Be Added?"
                  value={form.externalUserTypes}
                  onChange={(e) => setForm({ ...form, externalUserTypes: e.target.value })}
                  placeholder="e.g. Outside Visitors, Guest Parents"
                />
              )}
            </div>
          )}

          <div className="sticky bottom-0 bg-surface pt-3 pb-1 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">Save Stage Rules</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
