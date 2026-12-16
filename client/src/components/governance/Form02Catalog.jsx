import React, { useEffect, useMemo, useState } from "react";
import { API_BASE } from "../../config";
import { getMasterOptions } from "../../utils/masterStore";
import { useToast } from "../ui/Toast";
import { useConfirm } from "../ui/ConfirmDialog";
import Drawer from "../ui/Drawer";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";
import { Plus, Search, Pencil, Trash2, Database, CheckSquare, ListChecks, Link2, X, ArrowUp, ArrowDown, ArrowRight } from "lucide-react";

const INDIVIDUAL_PRESETS = [
  { name: "First Name", type: "TEXT", req: "Required", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Last Name", type: "TEXT", req: "Optional", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Date of Birth", type: "DATE", req: "Required", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Gender", type: "SELECT", req: "Required", risk: "MEDIUM", format: "ENCRYPTED_TEXT" },
  { name: "Mobile Number", type: "PHONE", req: "Required", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Email Address", type: "EMAIL", req: "Optional", risk: "MEDIUM", format: "ENCRYPTED_TEXT" },
  { name: "Residential Address & PIN", type: "TEXT", req: "Required", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Aadhaar Number (Masked)", type: "NUMBER", req: "Optional", risk: "CRITICAL", format: "ENCRYPTED_TEXT" },
  { name: "Father / Mother Full Name", type: "TEXT", req: "Required", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Passport Photograph", type: "PHOTO", req: "Optional", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Birth Certificate", type: "FILE", req: "Required", risk: "CRITICAL", format: "ENCRYPTED_TEXT" },
  { name: "Address Proof Document", type: "FILE", req: "Required", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Transfer Certificate / Marksheet", type: "FILE", req: "Optional", risk: "MEDIUM", format: "ENCRYPTED_TEXT" },
  { name: "Medical Conditions & Allergies", type: "TEXT", req: "Required", risk: "CRITICAL", format: "ENCRYPTED_TEXT" },
  { name: "Blood Group", type: "SELECT", req: "Optional", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Emergency Contact Name & Phone", type: "PHONE", req: "Required", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Religion / Minority Community", type: "SELECT", req: "Optional", risk: "HIGH", format: "ENCRYPTED_TEXT" },
  { name: "Caste Category & Certificate", type: "FILE", req: "Optional", risk: "CRITICAL", format: "ENCRYPTED_TEXT" }
];

const EMPTY_ROW = () => ({
  name: "",
  fieldType: getMasterOptions("fieldTypes")[0]?.value || "TEXT",
  requirement: getMasterOptions("requirementLevels")[0]?.value || "Required",
  risk: getMasterOptions("riskLevels")[1]?.value || "HIGH",
  format: getMasterOptions("storageControls")[0]?.value || "ENCRYPTED_TEXT"
});

function parseFieldMeta(rawName = "") {
  const m = String(rawName).match(/^(.*?)\s*\[([A-Z_]+)\s*•\s*(Required|Optional)\]\s*$/);
  if (m) {
    return { cleanName: m[1].trim(), fieldType: m[2], requirement: m[3] };
  }
  return { cleanName: rawName, fieldType: "TEXT", requirement: "Required" };
}

function formatFieldMeta(cleanName, fieldType, requirement) {
  return `${cleanName.trim()} [${fieldType} • ${requirement}]`;
}

function parseProcIds(rawProcId = "") {
  return String(rawProcId || "")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s && s !== "UNASSIGNED");
}

export default function Form02Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [catalog, setCatalog] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [functions, setFunctions] = useState([]);
  const [lineageHops, setLineageHops] = useState([]);

  const [viewMode, setViewMode] = useState("unified"); // "unified" | "by_process"
  const [expandedRowId, setExpandedRowId] = useState(null);
  const [search, setSearch] = useState("");
  const [procPickerTab, setProcPickerTab] = useState("process"); // "process" | "dept"
  const [procSearch, setProcSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignProcId, setAssignProcId] = useState("PRO-01");
  const [assignItemIds, setAssignItemIds] = useState([]);
  const [assignSaving, setAssignSaving] = useState(false);
  const [quickPickOpen, setQuickPickOpen] = useState(false);
  const [selectedPresets, setSelectedPresets] = useState([]);
  const [quickProcIds, setQuickProcIds] = useState(["PRO-01"]);
  const [bulkSaving, setBulkSaving] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [draftRows, setDraftRows] = useState([EMPTY_ROW()]);
  const [newElement, setNewElement] = useState({
    itemId: "",
    name: "",
    fieldType: "TEXT",
    requirement: "Required",
    risk: "HIGH",
    format: "ENCRYPTED_TEXT",
    procIds: ["PRO-01"]
  });

  const load = async () => {
    try {
      const q = `tenant_id=${encodeURIComponent(tenantId)}`;
      const [resCat, resProc, resDep, resFn, resLin] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/catalog?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/process?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/department?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/function?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/lineage?${q}`).then((r) => r.json()).catch(() => ({}))
      ]);
      if (resCat.success) setCatalog(resCat.items || []);
      if (resProc.success) setProcesses(resProc.items || []);
      if (resDep.success) setDepartments(resDep.items || []);
      if (resFn.success) setFunctions(resFn.items || []);
      if (resLin.success) setLineageHops(resLin.items || []);
    } catch (_) {}
  };

  useEffect(() => {
    load();
  }, [tenantId]);

  const scopedProcesses = useMemo(
    () =>
      processes.filter(
        (p) =>
          (scopeEntity === "ALL" || p.entity_id === scopeEntity) &&
          (scopeCompany === "ALL" || p.company_id === scopeCompany)
      ),
    [processes, scopeEntity, scopeCompany]
  );
  const scopedProcIds = useMemo(() => new Set(scopedProcesses.map((p) => p.process_id)), [scopedProcesses]);

  const getProcChainInfo = (procId) => {
    const proc = processes.find((p) => p.process_id === procId);
    const dept = departments.find((d) => d.department_id === proc?.department_id);
    const fn = functions.find((f) => f.function_id === proc?.function_id);
    return {
      procId,
      procName: proc?.process_name || procId,
      deptId: dept?.department_id || proc?.department_id || "",
      deptName: dept?.department_name || "",
      fnId: fn?.function_id || proc?.function_id || "",
      fnName: fn?.function_name || ""
    };
  };

  const getLineageDeptsForItem = (itemId) => {
    const hops = lineageHops.filter((h) => h.item_id === itemId);
    const ids = [...new Set(hops.map((h) => h.to_dept_id).filter(Boolean))];
    return ids.map((id) => {
      const d = departments.find((x) => x.department_id === id);
      return d ? `${d.department_id} (${d.department_name})` : id;
    });
  };

  const openCreate = (presetProcId) => {
    setEditingId(null);
    setProcSearch("");
    setDraftRows([EMPTY_ROW()]);
    setNewElement({
      itemId: "",
      name: "",
      fieldType: getMasterOptions("fieldTypes")[0]?.value || "TEXT",
      requirement: getMasterOptions("requirementLevels")[0]?.value || "Required",
      risk: "HIGH",
      format: "ENCRYPTED_TEXT",
      procIds: presetProcId ? [presetProcId] : []
    });
    setDrawerOpen(true);
  };

  const openAssignDrawer = (presetProcId) => {
    const pid = presetProcId || scopedProcesses[0]?.process_id || processes[0]?.process_id || "PRO-01";
    setAssignProcId(pid);
    setAssignItemIds(
      catalog.filter((c) => parseProcIds(c.process_id).includes(pid)).map((c) => c.item_id)
    );
    setAssignOpen(true);
  };

  const handleAssignProcChange = (pid) => {
    setAssignProcId(pid);
    setAssignItemIds(
      catalog.filter((c) => parseProcIds(c.process_id).includes(pid)).map((c) => c.item_id)
    );
  };

  const handleSaveAssign = async () => {
    setAssignSaving(true);
    try {
      const selectedSet = new Set(assignItemIds);
      const changed = catalog.filter((c) => {
        const hadIt = parseProcIds(c.process_id).includes(assignProcId);
        const hasIt = selectedSet.has(c.item_id);
        return hadIt !== hasIt;
      });
      for (const c of changed) {
        const prev = parseProcIds(c.process_id);
        const next = selectedSet.has(c.item_id)
          ? [...new Set([...prev, assignProcId])]
          : prev.filter((id) => id !== assignProcId);
        await fetch(`${API_BASE}/dpdp/ropa/catalog`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenant_id: tenantId,
            item_id: c.item_id,
            process_id: next.length > 0 ? next.join(", ") : "UNASSIGNED",
            data_element_name: c.data_element_name,
            classification_level: c.classification_level,
            storage_format: c.storage_format,
            has_blind_index: c.has_blind_index
          })
        });
      }
      addToast(`Updated PII fields assigned to ${assignProcId}`, "success");
      setAssignOpen(false);
      load();
    } finally {
      setAssignSaving(false);
    }
  };

  const openQuickPick = () => {
    setSelectedPresets([]);
    setQuickProcIds([scopedProcesses[0]?.process_id || processes[0]?.process_id || "PRO-01"]);
    setQuickPickOpen(true);
  };

  const startEdit = (item) => {
    const meta = parseFieldMeta(item.data_element_name);
    setEditingId(item.item_id);
    setProcSearch("");
    setNewElement({
      itemId: item.item_id,
      name: meta.cleanName,
      fieldType: meta.fieldType,
      requirement: meta.requirement,
      risk: item.classification_level,
      format: item.storage_format,
      procIds: parseProcIds(item.process_id)
    });
    setDrawerOpen(true);
  };

  const getNextCatNum = () =>
    catalog.reduce((max, item) => {
      const m = String(item.item_id || "").match(/CAT-(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0) + 1;

  const toggleProcSelection = (procId, list, setter) => {
    if (list.includes(procId)) {
      setter(list.filter((id) => id !== procId));
    } else {
      setter([...list, procId]);
    }
  };

  // Upsert a PII field: if the exact clean name already exists, link the new processes to it instead of duplicating!
  const saveCatalogEntry = async ({ itemId, name, fieldType, requirement, risk, format, procIds }) => {
    const cleanLower = name.trim().toLowerCase();
    const existingByName = !itemId
      ? catalog.find((c) => parseFieldMeta(c.data_element_name).cleanName.toLowerCase() === cleanLower)
      : null;

    if (existingByName) {
      const mergedProcs = [...new Set([...parseProcIds(existingByName.process_id), ...procIds])];
      await fetch(`${API_BASE}/dpdp/ropa/catalog`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenant_id: tenantId,
          item_id: existingByName.item_id,
          process_id: mergedProcs.length > 0 ? mergedProcs.join(", ") : "UNASSIGNED",
          data_element_name: formatFieldMeta(name, fieldType, requirement),
          classification_level: risk,
          storage_format: format,
          has_blind_index: risk === "CRITICAL" || risk === "HIGH"
        })
      });
      return { id: existingByName.item_id, merged: true };
    }

    const cid = (itemId || "CAT-" + String(getNextCatNum()).padStart(2, "0")).toUpperCase();
    await fetch(`${API_BASE}/dpdp/ropa/catalog`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
        item_id: cid,
        process_id: procIds.length > 0 ? procIds.join(", ") : "UNASSIGNED",
        data_element_name: formatFieldMeta(name, fieldType, requirement),
        classification_level: risk,
        storage_format: format,
        has_blind_index: risk === "CRITICAL" || risk === "HIGH"
      })
    });
    return { id: cid, merged: false };
  };

  const handleAddOrUpdate = async (e) => {
    e.preventDefault();
    if (editingId) {
      await saveCatalogEntry({
        itemId: editingId,
        name: newElement.name,
        fieldType: newElement.fieldType,
        requirement: newElement.requirement,
        risk: newElement.risk,
        format: newElement.format,
        procIds: newElement.procIds
      });
      addToast(`PII Field ${editingId} updated`, "success");
    } else {
      const validRows = draftRows.filter((r) => r.name.trim().length > 0);
      if (validRows.length === 0) return;
      let nextNum = getNextCatNum();
      let mergedCount = 0;
      for (const row of validRows) {
        const existing = catalog.find(
          (c) => parseFieldMeta(c.data_element_name).cleanName.toLowerCase() === row.name.trim().toLowerCase()
        );
        const res = await saveCatalogEntry({
          itemId: existing ? null : "CAT-" + String(nextNum++).padStart(2, "0"),
          name: row.name,
          fieldType: row.fieldType,
          requirement: row.requirement,
          risk: row.risk,
          format: row.format,
          procIds: newElement.procIds
        });
        if (res.merged) mergedCount++;
      }
      addToast(
        mergedCount > 0
          ? `Linked ${mergedCount} existing field(s) & saved ${validRows.length - mergedCount} new`
          : `Saved ${validRows.length} PII field(s)`,
        "success"
      );
    }
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const updateDraftRow = (idx, patch) => {
    setDraftRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  };

  const togglePreset = (name) => {
    setSelectedPresets((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const handleBulkAddPresets = async () => {
    if (selectedPresets.length === 0) return;
    setBulkSaving(true);
    try {
      let nextNum = getNextCatNum();
      const chosen = INDIVIDUAL_PRESETS.filter((p) => selectedPresets.includes(p.name));
      for (const p of chosen) {
        const existing = catalog.find(
          (c) => parseFieldMeta(c.data_element_name).cleanName.toLowerCase() === p.name.toLowerCase()
        );
        await saveCatalogEntry({
          itemId: existing ? null : "CAT-" + String(nextNum++).padStart(2, "0"),
          name: p.name,
          fieldType: p.type,
          requirement: p.req,
          risk: p.risk,
          format: p.format,
          procIds: quickProcIds
        });
      }
      addToast(`Saved/linked ${chosen.length} individual PII fields`, "success");
      setQuickPickOpen(false);
      load();
    } finally {
      setBulkSaving(false);
    }
  };

  const handleDelete = async (itemId) => {
    const ok = await confirmAction({
      title: `Delete PII Element ${itemId}?`,
      message: "This will remove the personal data field from Form 02.",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/catalog/${itemId}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`PII Field ${itemId} deleted`, "info");
    load();
  };

  const filtered = catalog
    .filter((c) => {
      if (scopeEntity === "ALL" && scopeCompany === "ALL") return true;
      const pids = parseProcIds(c.process_id);
      if (pids.length === 0) return true; // Keep unassigned master fields visible so they can be assigned
      return pids.some((id) => scopedProcIds.has(id));
    })
    .filter(
      (c) =>
        !search.trim() ||
        c.data_element_name?.toLowerCase().includes(search.toLowerCase()) ||
        c.item_id?.toLowerCase().includes(search.toLowerCase()) ||
        c.process_id?.toLowerCase().includes(search.toLowerCase())
    );

  const groupedByProcess = useMemo(() => {
    const map = {};
    filtered.forEach((item) => {
      const pids = parseProcIds(item.process_id);
      pids.forEach((pid) => {
        if (scopeEntity !== "ALL" || scopeCompany !== "ALL") {
          if (!scopedProcIds.has(pid)) return;
        }
        if (!map[pid]) map[pid] = [];
        map[pid].push(item);
      });
    });
    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered, scopeEntity, scopeCompany, scopedProcIds]);

  const renderUsedInCell = (c) => {
    const procIds = parseProcIds(c.process_id);
    if (procIds.length === 0) {
      return (
        <button
          type="button"
          onClick={() => openAssignDrawer()}
          className="text-xs font-medium text-brand hover:underline"
        >
          Assign to Process
        </button>
      );
    }

    const visible = procIds.slice(0, 2);
    const remaining = procIds.length - visible.length;
    const isExpanded = expandedRowId === c.item_id;

    return (
      <div className="flex flex-wrap items-center gap-1.5">
        {visible.map((pid) => {
          const info = getProcChainInfo(pid);
          const shortDept = info.deptName ? info.deptName.split("&")[0].trim() : pid;
          return (
            <span
              key={pid}
              title={`${pid} — ${info.procName} (${info.deptName})`}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm bg-canvas border border-hairline text-xs text-ink-secondary"
            >
              <span className="font-mono font-semibold text-brand">{pid}</span>
              <span className="truncate max-w-[110px]">{shortDept}</span>
            </span>
          );
        })}
        {remaining > 0 && (
          <button
            type="button"
            onClick={() => setExpandedRowId(isExpanded ? null : c.item_id)}
            className="px-2 py-0.5 rounded-sm bg-subtle border border-hairline text-[11px] font-medium text-brand hover:bg-hover"
          >
            {isExpanded ? "Hide" : `+${remaining} more`}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Personal Data (PII) Inventory</h3>
          <p className="text-[12.5px] text-ink-muted">
            Define each PII field once and link it across all Processes, Functions, and Departments that use it.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-sm border border-hairline bg-canvas p-0.5">
            <button
              type="button"
              onClick={() => setViewMode("unified")}
              className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors ${
                viewMode === "unified" ? "bg-brand text-white" : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Unified (Linked)
            </button>
            <button
              type="button"
              onClick={() => setViewMode("by_process")}
              className={`px-2.5 py-1 rounded-sm text-xs font-medium transition-colors ${
                viewMode === "by_process" ? "bg-brand text-white" : "text-ink-secondary hover:text-ink-primary"
              }`}
            >
              Process-Wise
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search PII or Process..."
              className="h-8 pl-8 pr-3 w-44 rounded-sm bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Button variant="secondary" size="sm" onClick={() => openAssignDrawer()}>
            <Link2 className="w-3.5 h-3.5" />
            <span>Assign Fields to Process</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={openQuickPick}>
            <ListChecks className="w-3.5 h-3.5" />
            <span>Quick-Pick Fields</span>
          </Button>
          <Button size="sm" onClick={() => openCreate()}>
            <Plus className="w-3.5 h-3.5" />
            <span>Define New Field</span>
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Database}
          title="No PII fields found"
          description="Quick-pick individual fields (Name, Birthdate, Aadhaar, File Uploads) or add a custom field."
          actionLabel="Quick-Pick Fields"
          onAction={openQuickPick}
        />
      ) : viewMode === "unified" ? (
        <div className="overflow-x-auto border border-hairline rounded">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-subtle text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-2.5 px-3.5 font-semibold">Field ID</th>
                <th className="py-2.5 px-3.5 font-semibold">Data Element</th>
                <th className="py-2.5 px-3.5 font-semibold">Used In (Process • Dept • Function)</th>
                <th className="py-2.5 px-3.5 font-semibold">Type / Req</th>
                <th className="py-2.5 px-3.5 font-semibold">Risk</th>
                <th className="py-2.5 px-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((c) => {
                const meta = parseFieldMeta(c.data_element_name);
                const isExpanded = expandedRowId === c.item_id;
                const procIds = parseProcIds(c.process_id);
                const lineageDepts = getLineageDeptsForItem(c.item_id);
                return (
                  <React.Fragment key={c.item_id}>
                    <tr className="hover:bg-hover/70 transition-colors">
                      <td className="py-2.5 px-3.5 font-mono text-xs font-semibold text-brand">{c.item_id}</td>
                      <td className="py-2.5 px-3.5 font-medium text-ink-primary">{meta.cleanName}</td>
                      <td className="py-2.5 px-3.5">{renderUsedInCell(c)}</td>
                      <td className="py-2.5 px-3.5 whitespace-nowrap">
                        <span className="font-mono text-xs text-ink-secondary">{meta.fieldType}</span>
                        <span className="text-ink-muted mx-1.5">•</span>
                        <span className={`text-xs font-medium ${meta.requirement === "Required" ? "text-brand" : "text-ink-muted"}`}>
                          {meta.requirement}
                        </span>
                      </td>
                      <td className="py-2.5 px-3.5">
                        <Badge
                          variant={
                            c.classification_level === "CRITICAL"
                              ? "danger"
                              : c.classification_level === "HIGH"
                              ? "warning"
                              : "accent"
                          }
                        >
                          {c.classification_level}
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => startEdit(c)}
                            aria-label="Edit"
                            className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c.item_id)}
                            aria-label="Delete"
                            className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr className="bg-canvas/70">
                        <td colSpan={6} className="px-4 py-3 text-xs space-y-1.5">
                          <div className="font-semibold text-ink-secondary">
                            Full Usage Trail for {c.item_id} ({meta.cleanName}):
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {procIds.map((pid) => {
                              const info = getProcChainInfo(pid);
                              return (
                                <span
                                  key={pid}
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-surface border border-hairline text-xs text-ink-secondary"
                                >
                                  <span className="font-mono font-semibold text-brand">{pid}</span>
                                  <span>{info.procName}</span>
                                  {info.deptName && <span className="text-ink-muted">• {info.deptId} {info.deptName}</span>}
                                  {info.fnId && <span className="text-ink-muted">• {info.fnId}</span>}
                                </span>
                              );
                            })}
                          </div>
                          {lineageDepts.length > 0 && (
                            <div className="text-[11px] text-ink-muted">
                              Cross-Dept Lineage: {lineageDepts.join(" → ")}
                            </div>
                          )}
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          {groupedByProcess.map(([procId, items]) => {
            const info = getProcChainInfo(procId);
            return (
              <div key={procId} className="bg-surface border border-hairline rounded overflow-hidden">
                <div className="px-4 py-2.5 bg-subtle border-b border-hairline flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <Badge variant="accent">{procId}</Badge>
                    <span className="text-sm font-semibold text-ink-primary truncate">{info.procName}</span>
                    {info.deptName && (
                      <Badge variant="neutral">
                        {info.deptId} • {info.deptName}
                      </Badge>
                    )}
                    <Badge variant="neutral">{items.length} Fields</Badge>
                  </div>
                  <Button variant="secondary" size="xs" onClick={() => openCreate(procId)}>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add / Link Field to {procId}</span>
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[13px]">
                    <thead className="bg-canvas text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                      <tr>
                        <th className="py-2.5 px-4 font-semibold">Field ID</th>
                        <th className="py-2.5 px-4 font-semibold">Data Element</th>
                        <th className="py-2.5 px-4 font-semibold">Shared Across</th>
                        <th className="py-2.5 px-4 font-semibold">Input Type / Req</th>
                        <th className="py-2.5 px-4 font-semibold">Risk</th>
                        <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {items.map((c) => {
                        const meta = parseFieldMeta(c.data_element_name);
                        const linkedProcs = parseProcIds(c.process_id);
                        return (
                          <tr key={`${procId}-${c.item_id}`} className="hover:bg-hover/70 transition-colors">
                            <td className="py-2.5 px-4 font-mono text-xs font-medium text-brand">{c.item_id}</td>
                            <td className="py-2.5 px-4 font-medium text-ink-primary">{meta.cleanName}</td>
                            <td className="py-2.5 px-4">
                              {linkedProcs.length > 1 ? (
                                <Badge variant="accent">
                                  <Link2 className="w-3 h-3" />
                                  <span>{linkedProcs.join(", ")}</span>
                                </Badge>
                              ) : (
                                <span className="text-xs text-ink-muted">Only {procId}</span>
                              )}
                            </td>
                            <td className="py-2.5 px-4">
                              <div className="flex flex-wrap gap-1">
                                <Badge variant="neutral">{meta.fieldType}</Badge>
                                <Badge variant={meta.requirement === "Required" ? "accent" : "neutral"}>
                                  {meta.requirement}
                                </Badge>
                              </div>
                            </td>
                            <td className="py-2.5 px-4">
                              <Badge
                                variant={
                                  c.classification_level === "CRITICAL"
                                    ? "danger"
                                    : c.classification_level === "HIGH"
                                    ? "warning"
                                    : "accent"
                                }
                              >
                                {c.classification_level}
                              </Badge>
                            </td>
                            <td className="py-2.5 px-4 text-right">
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => startEdit(c)}
                                  aria-label="Edit"
                                  className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDelete(c.item_id)}
                                  aria-label="Delete"
                                  className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Single Edit or Multi-Row Add Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingId ? `Edit & Link PII Field (${editingId})` : "Add or Link PII Fields"}
        subtitle="Select all Processes that use this field — duplicate names automatically link instead of duplicating"
      >
        <form onSubmit={handleAddOrUpdate} className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-xs font-medium text-ink-secondary">
                Linked Processes (PRO) — Click in flow order (#1 = Origin)
              </label>
              <div className="inline-flex rounded-sm border border-hairline bg-canvas p-0.5">
                <button
                  type="button"
                  onClick={() => setProcPickerTab("process")}
                  className={`px-2 py-0.5 rounded-sm text-[11px] font-medium transition-colors ${
                    procPickerTab === "process" ? "bg-brand text-white" : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  Process-Wise
                </button>
                <button
                  type="button"
                  onClick={() => setProcPickerTab("dept")}
                  className={`px-2 py-0.5 rounded-sm text-[11px] font-medium transition-colors ${
                    procPickerTab === "dept" ? "bg-brand text-white" : "text-ink-secondary hover:text-ink-primary"
                  }`}
                >
                  Department-Wise
                </button>
              </div>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={procSearch}
                onChange={(e) => setProcSearch(e.target.value)}
                placeholder="Search process or department..."
                className="w-full h-8 pl-8 pr-3 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand"
              />
            </div>

            {(() => {
              const q = procSearch.trim().toLowerCase();
              const availableProcs = processes.filter((p) => {
                const inScopeOrLinked = scopedProcIds.has(p.process_id) || newElement.procIds.includes(p.process_id);
                if (!inScopeOrLinked) return false;
                if (!q) return true;
                const info = getProcChainInfo(p.process_id);
                return (
                  p.process_id?.toLowerCase().includes(q) ||
                  p.process_name?.toLowerCase().includes(q) ||
                  info.deptName?.toLowerCase().includes(q) ||
                  info.deptId?.toLowerCase().includes(q)
                );
              });

              const renderProcCheckbox = (p) => {
                const info = getProcChainInfo(p.process_id);
                const seqIdx = newElement.procIds.indexOf(p.process_id);
                const checked = seqIdx !== -1;
                return (
                  <label
                    key={p.process_id}
                    className={`flex items-center gap-2 px-2 py-1.5 rounded-sm text-xs cursor-pointer ${
                      checked ? "bg-brand/10 text-ink-primary font-medium" : "text-ink-secondary hover:bg-hover"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        toggleProcSelection(p.process_id, newElement.procIds, (next) =>
                          setNewElement({ ...newElement, procIds: next })
                        )
                      }
                      className="accent-brand"
                    />
                    {checked && (
                      <span className="px-1.5 py-0.5 rounded-sm bg-brand text-white font-mono text-[10px] font-semibold">
                        #{seqIdx + 1}
                      </span>
                    )}
                    <span className="font-mono text-brand">{p.process_id}</span>
                    <span className="truncate">{p.process_name}</span>
                    {procPickerTab === "process" && info.deptName && (
                      <span className="text-[11px] text-ink-muted ml-auto truncate">
                        ({info.deptId} {info.deptName})
                      </span>
                    )}
                  </label>
                );
              };

              if (procPickerTab === "dept") {
                const byDept = Object.entries(
                  availableProcs.reduce((acc, p) => {
                    const info = getProcChainInfo(p.process_id);
                    const key = info.deptId ? `${info.deptId} — ${info.deptName}` : "Other";
                    if (!acc[key]) acc[key] = [];
                    acc[key].push(p);
                    return acc;
                  }, {})
                ).sort(([a], [b]) => a.localeCompare(b));

                return (
                  <div className="max-h-48 overflow-y-auto space-y-2 p-2 rounded-sm bg-canvas border border-hairline">
                    {byDept.length === 0 ? (
                      <div className="text-xs text-ink-muted text-center py-3">No matching processes</div>
                    ) : (
                      byDept.map(([deptTitle, list]) => (
                        <div key={deptTitle} className="space-y-1">
                          <div className="px-1.5 py-0.5 text-[11px] font-semibold text-brand bg-subtle rounded-sm">
                            {deptTitle}
                          </div>
                          {list.map(renderProcCheckbox)}
                        </div>
                      ))
                    )}
                  </div>
                );
              }

              return (
                <div className="max-h-48 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
                  {availableProcs.length === 0 ? (
                    <div className="text-xs text-ink-muted text-center py-3">No matching processes</div>
                  ) : (
                    availableProcs.map(renderProcCheckbox)
                  )}
                </div>
              );
            })()}

            {newElement.procIds.length > 0 && (
              <div className="p-2.5 rounded-sm bg-subtle border border-hairline space-y-1.5">
                <div className="text-[11px] font-semibold text-ink-secondary">
                  Flow Sequence (#1 = Origin Department):
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {newElement.procIds.map((pid, idx) => {
                    const info = getProcChainInfo(pid);
                    return (
                      <React.Fragment key={pid}>
                        <div className="inline-flex items-center gap-1 px-2 py-1 rounded-sm bg-surface border border-hairline text-[11px]">
                          <span className="font-mono font-bold text-brand">#{idx + 1}</span>
                          <span className="font-mono font-semibold text-ink-primary">{pid}</span>
                          {info.deptName && (
                            <span className="text-ink-muted">({info.deptName.split("&")[0].trim()})</span>
                          )}
                          {idx === 0 && (
                            <span className="px-1 rounded-sm bg-brand/10 text-brand text-[10px] font-semibold">
                              Origin
                            </span>
                          )}
                          {newElement.procIds.length > 1 && (
                            <span className="inline-flex items-center ml-0.5">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => {
                                  const next = [...newElement.procIds];
                                  [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                                  setNewElement({ ...newElement, procIds: next });
                                }}
                                className="p-0.5 text-ink-muted hover:text-brand disabled:opacity-30"
                                title="Move earlier"
                              >
                                <ArrowUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === newElement.procIds.length - 1}
                                onClick={() => {
                                  const next = [...newElement.procIds];
                                  [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                                  setNewElement({ ...newElement, procIds: next });
                                }}
                                className="p-0.5 text-ink-muted hover:text-brand disabled:opacity-30"
                                title="Move later"
                              >
                                <ArrowDown className="w-3 h-3" />
                              </button>
                            </span>
                          )}
                        </div>
                        {idx < newElement.procIds.length - 1 && (
                          <ArrowRight className="w-3 h-3 text-brand flex-shrink-0" />
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {editingId ? (
            <>
              <Input label="Field ID" value={newElement.itemId} disabled />
              <Input
                label="Data Element Name *"
                required
                value={newElement.name}
                onChange={(e) => setNewElement({ ...newElement, name: e.target.value })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="Field / Input Type"
                  value={newElement.fieldType}
                  onChange={(e) => setNewElement({ ...newElement, fieldType: e.target.value })}
                >
                  {getMasterOptions("fieldTypes").map((ft) => (
                    <option key={ft.value} value={ft.value}>
                      {ft.label}
                    </option>
                  ))}
                </Select>
                <Select
                  label="Required or Optional"
                  value={newElement.requirement}
                  onChange={(e) => setNewElement({ ...newElement, requirement: e.target.value })}
                >
                  {getMasterOptions("requirementLevels").map((rl) => (
                    <option key={rl.value} value={rl.value}>
                      {rl.label}
                    </option>
                  ))}
                </Select>
              </div>
              <Select
                label="Sensitivity / Risk Rating"
                value={newElement.risk}
                onChange={(e) => setNewElement({ ...newElement, risk: e.target.value })}
              >
                {getMasterOptions("riskLevels").map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
              <Select
                label="Storage Control"
                value={newElement.format}
                onChange={(e) => setNewElement({ ...newElement, format: e.target.value })}
              >
                {getMasterOptions("storageControls").map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </Select>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-ink-secondary">
                  Fields to Add / Link ({draftRows.length})
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="xs"
                  onClick={() => setDraftRows((prev) => [...prev, EMPTY_ROW()])}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Another Field</span>
                </Button>
              </div>

              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {draftRows.map((row, idx) => (
                  <div key={idx} className="p-3 rounded-sm bg-canvas border border-hairline space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-mono font-semibold text-brand">Field #{idx + 1}</span>
                      {draftRows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setDraftRows((prev) => prev.filter((_, i) => i !== idx))}
                          className="p-1 rounded-sm text-ink-muted hover:text-rose-600"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                    <Input
                      label="Data Element Name *"
                      required
                      value={row.name}
                      onChange={(e) => updateDraftRow(idx, { name: e.target.value })}
                      placeholder="e.g. Student Full Name or Date of Birth"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Select
                        label="Field / Input Type"
                        value={row.fieldType}
                        onChange={(e) => updateDraftRow(idx, { fieldType: e.target.value })}
                      >
                        {getMasterOptions("fieldTypes").map((ft) => (
                          <option key={ft.value} value={ft.value}>
                            {ft.label}
                          </option>
                        ))}
                      </Select>
                      <Select
                        label="Required / Optional"
                        value={row.requirement}
                        onChange={(e) => updateDraftRow(idx, { requirement: e.target.value })}
                      >
                        {getMasterOptions("requirementLevels").map((rl) => (
                          <option key={rl.value} value={rl.value}>
                            {rl.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <Select
                        label="Risk Rating"
                        value={row.risk}
                        onChange={(e) => updateDraftRow(idx, { risk: e.target.value })}
                      >
                        {getMasterOptions("riskLevels").map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </Select>
                      <Select
                        label="Storage Control"
                        value={row.format}
                        onChange={(e) => updateDraftRow(idx, { format: e.target.value })}
                      >
                        {getMasterOptions("storageControls").map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editingId ? "Save Changes" : `Save ${draftRows.length > 1 ? `All ${draftRows.length} Fields` : "PII Field"}`}
            </Button>
          </div>
        </form>
      </Drawer>

      {/* Assign Defined PII Fields to Any Process Drawer */}
      <Drawer
        open={assignOpen}
        onClose={() => setAssignOpen(false)}
        title="Assign Defined PII Fields to Process"
        subtitle="Step 2: Pick a Process and check all already-defined fields it uses"
      >
        <div className="space-y-4">
          <Select
            label="Select Process (PRO)"
            value={assignProcId}
            onChange={(e) => handleAssignProcChange(e.target.value)}
          >
            {scopedProcesses.map((p) => {
              const info = getProcChainInfo(p.process_id);
              return (
                <option key={p.process_id} value={p.process_id}>
                  {p.process_id} — {p.process_name} {info.deptName ? `(${info.deptId} ${info.deptName})` : ""}
                </option>
              );
            })}
          </Select>

          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>{assignItemIds.length} field(s) assigned to {assignProcId}</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setAssignItemIds(catalog.map((c) => c.item_id))}
                className="text-brand hover:underline"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setAssignItemIds([])}
                className="text-ink-muted hover:underline"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-[400px] overflow-y-auto pr-1">
            {catalog.map((c) => {
              const meta = parseFieldMeta(c.data_element_name);
              const checked = assignItemIds.includes(c.item_id);
              return (
                <label
                  key={c.item_id}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-sm border cursor-pointer transition-colors ${
                    checked ? "bg-brand/10 border-brand/40" : "bg-canvas border-hairline hover:bg-hover"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setAssignItemIds((prev) =>
                          prev.includes(c.item_id)
                            ? prev.filter((id) => id !== c.item_id)
                            : [...prev, c.item_id]
                        )
                      }
                      className="accent-brand"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-ink-primary truncate">
                        <span className="font-mono text-brand mr-1.5">{c.item_id}</span>
                        {meta.cleanName}
                      </div>
                      <div className="text-[11px] font-mono text-ink-muted">
                        {meta.fieldType} • {meta.requirement}
                      </div>
                    </div>
                  </div>
                  <Badge variant={c.classification_level === "CRITICAL" ? "danger" : c.classification_level === "HIGH" ? "warning" : "neutral"}>
                    {c.classification_level}
                  </Badge>
                </label>
              );
            })}
          </div>

          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setAssignOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveAssign} loading={assignSaving}>
              <Link2 className="w-3.5 h-3.5" />
              <span>Save Fields for {assignProcId}</span>
            </Button>
          </div>
        </div>
      </Drawer>

      {/* Quick-Pick Individual Fields Drawer */}
      <Drawer
        open={quickPickOpen}
        onClose={() => setQuickPickOpen(false)}
        title="Quick-Pick Individual PII Fields"
        subtitle="Select multiple standard fields and link them to one or more Processes"
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-secondary">
              Target Processes (PRO) — Check all that use these fields
            </label>
            <div className="max-h-32 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
              {scopedProcesses.map((p) => (
                <label
                  key={p.process_id}
                  className="flex items-center gap-2 px-2 py-1 rounded-sm text-xs cursor-pointer hover:bg-hover"
                >
                  <input
                    type="checkbox"
                    checked={quickProcIds.includes(p.process_id)}
                    onChange={() => toggleProcSelection(p.process_id, quickProcIds, setQuickProcIds)}
                    className="accent-brand"
                  />
                  <span className="font-mono text-brand">{p.process_id}</span>
                  <span className="truncate">{p.process_name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-ink-muted">
            <span>{selectedPresets.length} selected</span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSelectedPresets(INDIVIDUAL_PRESETS.map((p) => p.name))}
                className="text-brand hover:underline"
              >
                Select All
              </button>
              <button
                type="button"
                onClick={() => setSelectedPresets([])}
                className="text-ink-muted hover:underline"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-[360px] overflow-y-auto pr-1">
            {INDIVIDUAL_PRESETS.map((p) => {
              const checked = selectedPresets.includes(p.name);
              return (
                <label
                  key={p.name}
                  className={`flex items-center justify-between gap-2 p-2.5 rounded-sm border cursor-pointer transition-colors ${
                    checked ? "bg-brand/10 border-brand/40" : "bg-canvas border-hairline hover:bg-hover"
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => togglePreset(p.name)}
                      className="rounded-sm accent-brand"
                    />
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-ink-primary truncate">{p.name}</div>
                      <div className="text-[11px] font-mono text-ink-muted">
                        {p.type} • {p.req}
                      </div>
                    </div>
                  </div>
                  <Badge variant={p.risk === "CRITICAL" ? "danger" : p.risk === "HIGH" ? "warning" : "neutral"}>
                    {p.risk}
                  </Badge>
                </label>
              );
            })}
          </div>

          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setQuickPickOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleBulkAddPresets} loading={bulkSaving} disabled={selectedPresets.length === 0}>
              <CheckSquare className="w-3.5 h-3.5" />
              <span>Save / Link {selectedPresets.length || ""} Fields</span>
            </Button>
          </div>
        </div>
      </Drawer>
    </div>
  );
}
