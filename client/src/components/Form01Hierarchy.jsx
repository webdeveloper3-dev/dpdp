import React, { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Building,
  Users,
  Layers,
  GitBranch,
  ChevronRight,
  ArrowLeft,
  Plus,
  Search,
  Pencil,
  Trash2
} from "lucide-react";
import { API_BASE } from "../config";
import { getMasterOptions } from "../utils/masterStore";
import { canCreateOrEdit, canDeleteRecords, isEntityAllowed } from "../utils/auth";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import Input from "./ui/Input";
import Select from "./ui/Select";
import Drawer from "./ui/Drawer";
import EmptyState from "./ui/EmptyState";
import { SkeletonTable } from "./ui/Skeleton";
import { useToast } from "./ui/Toast";

function nextCode(items, field, prefix, pad = 2) {
  const maxNum = (items || []).reduce((max, item) => {
    const m = String(item?.[field] || "").match(new RegExp(`^${prefix}(\\d+)$`));
    return m ? Math.max(max, parseInt(m[1], 10)) : max;
  }, 0);
  return prefix + (maxNum + 1).toString().padStart(pad, "0");
}

export default function Form01Hierarchy({ tenantId, currentUser, onChanged, controlledLevel, onLevelChange, initialRouteIds, onContextChange }) {
  const { addToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  // Drill-down level: "entity" -> "company" -> "department" -> "function" -> "process"
  const [internalLevel, setInternalLevel] = useState("entity");
  const level = controlledLevel || internalLevel;
  const isSuperAdmin = currentUser?.role === "SUPER_ADMIN";
  const allowWrite = canCreateOrEdit(currentUser) && (level !== "entity" || isSuperAdmin);
  const allowDelete = canDeleteRecords(currentUser) && (level !== "entity" || isSuperAdmin);
  const setLevel = (next) => {
    setInternalLevel(next);
    onLevelChange?.(next);
  };
  const [selEnt, setSelEnt] = useState(null);
  const [selCmp, setSelCmp] = useState(null);
  const [selDep, setSelDep] = useState(null);
  const [selFn, setSelFn] = useState(null);

  const [entities, setEntities] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [depts, setDepts] = useState([]);
  const [functions, setFunctions] = useState([]);
  const [procs, setProcs] = useState([]);

  // Drawer & optional fields state
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showMore, setShowMore] = useState(false);
  const [editId, setEditId] = useState(null);

  const [entForm, setEntForm] = useState({
    name: "", type: "Company", address: "", headName: "", headDesig: "", minors: "No", privacyContact: "", outsourced: ""
  });
  const [cmpForm, setCmpForm] = useState({
    entityId: "", name: "", cin: "", pan: "", locations: "", perm: 0, contract: 0, outsourced: 0
  });
  const [depForm, setDepForm] = useState({
    entityId: "", companyId: "", name: "", head: "", email: "", staff: 0, locations: "", handlesPii: "Yes", vendors: ""
  });
  const [fnForm, setFnForm] = useState({
    deptId: "", name: "", exists: true, remarks: ""
  });
  const [proForm, setProForm] = useState({
    entityId: "", companyId: "", deptId: "", fnId: "", name: "", desc: "", frequency: "Daily", format: "Digital", involvesPii: "Yes", otherDepts: "", risk: "HIGH"
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [rE, rC, rD, rF, rP] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/entity?tenant_id=${tenantId}`).then((r) => r.json()),
        fetch(`${API_BASE}/dpdp/ropa/company?tenant_id=${tenantId}`).then((r) => r.json()),
        fetch(`${API_BASE}/dpdp/ropa/department?tenant_id=${tenantId}`).then((r) => r.json()),
        fetch(`${API_BASE}/dpdp/ropa/function?tenant_id=${tenantId}`).then((r) => r.json()),
        fetch(`${API_BASE}/dpdp/ropa/process?tenant_id=${tenantId}`).then((r) => r.json())
      ]);
      const eItems = (rE.success ? rE.items : []).filter((e) => isEntityAllowed(currentUser, e.entity_id));
      const cItems = rC.success ? rC.items : [];
      const dItems = rD.success ? rD.items : [];
      const fItems = rF.success ? rF.items : [];
      const pItems = rP.success ? rP.items : [];
      setEntities(eItems);
      setCompanies(cItems);
      setDepts(dItems);
      setFunctions(fItems);
      setProcs(pItems);

      if (initialRouteIds) {
        if (initialRouteIds.orgEnt) setSelEnt(eItems.find(x => x.entity_id === initialRouteIds.orgEnt) || null);
        if (initialRouteIds.orgCmp) setSelCmp(cItems.find(x => x.company_id === initialRouteIds.orgCmp) || null);
        if (initialRouteIds.orgDep) setSelDep(dItems.find(x => x.department_id === initialRouteIds.orgDep) || null);
        if (initialRouteIds.orgFn) setSelFn(fItems.find(x => x.function_id === initialRouteIds.orgFn) || null);
      }
    } catch (_) {
      addToast("Failed to load organization hierarchy", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSearch("");
    loadAll();
  }, [tenantId]);

  useEffect(() => {
    if (!initialRouteIds || entities.length === 0) return;
    const targetEnt = initialRouteIds.orgEnt ? entities.find((x) => x.entity_id === initialRouteIds.orgEnt) || null : null;
    const targetCmp = initialRouteIds.orgCmp ? companies.find((x) => x.company_id === initialRouteIds.orgCmp) || null : null;
    const targetDep = initialRouteIds.orgDep ? depts.find((x) => x.department_id === initialRouteIds.orgDep) || null : null;
    const targetFn = initialRouteIds.orgFn ? functions.find((x) => x.function_id === initialRouteIds.orgFn) || null : null;

    if ((selEnt?.entity_id || null) !== (targetEnt?.entity_id || null)) setSelEnt(targetEnt);
    if ((selCmp?.company_id || null) !== (targetCmp?.company_id || null)) setSelCmp(targetCmp);
    if ((selDep?.department_id || null) !== (targetDep?.department_id || null)) setSelDep(targetDep);
    if ((selFn?.function_id || null) !== (targetFn?.function_id || null)) setSelFn(targetFn);
  }, [initialRouteIds?.orgEnt, initialRouteIds?.orgCmp, initialRouteIds?.orgDep, initialRouteIds?.orgFn]);

  useEffect(() => {
    onContextChange?.({ ent: selEnt, cmp: selCmp, dep: selDep, fn: selFn });
  }, [selEnt, selCmp, selDep, selFn]);

  const reloadAndNotify = async () => {
    await loadAll();
    onChanged?.();
  };

  // Navigation helpers
  const goToEntityLevel = () => {
    setLevel("entity");
    setSelEnt(null);
    setSelCmp(null);
    setSelDep(null);
    setSelFn(null);
    setSearch("");
  };

  const openEntity = (ent) => {
    setSelEnt(ent);
    setSelCmp(null);
    setSelDep(null);
    setSelFn(null);
    setLevel("company");
    setSearch("");
  };

  const openCompany = (cmp) => {
    setSelCmp(cmp);
    setSelDep(null);
    setSelFn(null);
    setLevel("department");
    setSearch("");
  };

  const openDepartment = (dep) => {
    setSelDep(dep);
    setSelFn(null);
    setLevel("function");
    setSearch("");
  };

  const openFunction = (fn) => {
    setSelFn(fn);
    setLevel("process");
    setSearch("");
  };

  const goBackOne = () => {
    if (level === "process") openDepartment(selDep);
    else if (level === "function") openCompany(selCmp);
    else if (level === "department") openEntity(selEnt);
    else if (level === "company") goToEntityLevel();
  };

  // Open Create Drawer
  const openCreate = () => {
    setEditId(null);
    setShowMore(false);
    if (level === "entity") {
      setEntForm({ name: "", type: "Company", address: "", headName: "", headDesig: "", minors: "No", privacyContact: "", outsourced: "" });
    } else if (level === "company") {
      setCmpForm({ entityId: selEnt?.entity_id || entities[0]?.entity_id || "", name: "", cin: "", pan: "", locations: "", perm: 0, contract: 0, outsourced: 0 });
    } else if (level === "department") {
      setDepForm({ entityId: selEnt?.entity_id || "", companyId: selCmp?.company_id || "", name: "", head: "", email: "", staff: 0, locations: "", handlesPii: "Yes", vendors: "" });
    } else if (level === "function") {
      setFnForm({ deptId: selDep?.department_id || "", name: "", exists: true, remarks: "" });
    } else if (level === "process") {
      setProForm({
        entityId: selEnt?.entity_id || "",
        companyId: selCmp?.company_id || "",
        deptId: selDep?.department_id || "",
        fnId: selFn?.function_id || "",
        name: "",
        desc: "",
        frequency: "Daily",
        format: "Digital",
        involvesPii: "Yes",
        otherDepts: "",
        risk: "HIGH"
      });
    }
    setDrawerOpen(true);
  };

  // Save Handlers
  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (level === "entity") {
        const id = editId || nextCode(entities, "entity_id", "ENT-");
        const res = await fetch(`${API_BASE}/dpdp/ropa/entity`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenant_id: tenantId,
            entity_id: id,
            entity_name: entForm.name,
            entity_type: entForm.type,
            registered_address: entForm.address,
            head_name: entForm.headName,
            head_designation: entForm.headDesig,
            handles_minors_under_18: entForm.minors,
            privacy_contact_person: entForm.privacyContact,
            outsourced_agencies: entForm.outsourced
          })
        });
        const j = await res.json();
        if (!res.ok || !j.success) {
          addToast(j.message || "Failed to save Entity", "error");
          return;
        }
        addToast(`Entity ${id} saved`, "success");
      } else if (level === "company") {
        const id = editId || nextCode(companies, "company_id", "CMP-");
        await fetch(`${API_BASE}/dpdp/ropa/company`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenant_id: tenantId,
            company_id: id,
            entity_id: cmpForm.entityId || selEnt?.entity_id,
            company_name: cmpForm.name,
            cin: cmpForm.cin,
            pan: cmpForm.pan,
            branch_locations: cmpForm.locations,
            staff_permanent: Number(cmpForm.perm) || 0,
            staff_contract: Number(cmpForm.contract) || 0,
            staff_outsourced: Number(cmpForm.outsourced) || 0
          })
        });
        addToast(`Company ${id} saved`, "success");
      } else if (level === "department") {
        const id = editId || nextCode(depts, "department_id", "DEP-");
        await fetch(`${API_BASE}/dpdp/ropa/department`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenant_id: tenantId,
            department_id: id,
            entity_id: depForm.entityId || selEnt?.entity_id,
            company_id: depForm.companyId || selCmp?.company_id,
            department_name: depForm.name,
            department_head_name: depForm.head,
            department_head_email: depForm.email,
            staff_count: Number(depForm.staff) || 0,
            locations: depForm.locations,
            handles_personal_data: depForm.handlesPii,
            uses_external_vendors: depForm.vendors
          })
        });
        addToast(`Department ${id} saved`, "success");
      } else if (level === "function") {
        const id = editId || nextCode(functions, "function_id", "FN-", 3);
        await fetch(`${API_BASE}/dpdp/ropa/function`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenant_id: tenantId,
            function_id: id,
            entity_id: selEnt?.entity_id || "ENT-01",
            company_id: selCmp?.company_id || "CMP-01",
            department_id: fnForm.deptId || selDep?.department_id,
            function_name: fnForm.name,
            exists_flag: Boolean(fnForm.exists),
            remarks: fnForm.remarks
          })
        });
        addToast(`Function ${id} saved`, "success");
      } else if (level === "process") {
        const id = editId || nextCode(procs, "process_id", "PRO-");
        await fetch(`${API_BASE}/dpdp/ropa/process`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            tenant_id: tenantId,
            process_id: id,
            entity_id: proForm.entityId || selEnt?.entity_id,
            company_id: proForm.companyId || selCmp?.company_id,
            department_id: proForm.deptId || selDep?.department_id,
            function_id: proForm.fnId || selFn?.function_id,
            process_name: proForm.name,
            process_description: proForm.desc,
            frequency: proForm.frequency,
            format: proForm.format,
            involves_personal_data: proForm.involvesPii,
            other_departments: proForm.otherDepts,
            risk_level: proForm.risk
          })
        });
        addToast(`Process ${id} saved`, "success");
      }
      setDrawerOpen(false);
      setEditId(null);
      await reloadAndNotify();
    } catch (_) {
      addToast("Failed to save record", "error");
    }
  };

  const handleDelete = async (endpoint, id, label) => {
    if (!confirm(`Delete ${label} (${id})?`)) return;
    await fetch(`${API_BASE}/dpdp/ropa/${endpoint}/${id}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`${label} ${id} deleted`, "info");
    await reloadAndNotify();
  };

  // Filtered rows for the active drill-down level
  const currentRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (level === "entity") {
      return entities.filter((e) => !q || e.entity_name?.toLowerCase().includes(q) || e.entity_id?.toLowerCase().includes(q));
    }
    if (level === "company") {
      return companies
        .filter((c) => !selEnt || c.entity_id === selEnt.entity_id)
        .filter((c) => !q || c.company_name?.toLowerCase().includes(q) || c.company_id?.toLowerCase().includes(q));
    }
    if (level === "department") {
      return depts
        .filter((d) => !selCmp || d.company_id === selCmp.company_id)
        .filter((d) => !q || d.department_name?.toLowerCase().includes(q) || d.department_id?.toLowerCase().includes(q));
    }
    if (level === "function") {
      return functions
        .filter((f) => !selDep || f.department_id === selDep.department_id)
        .filter((f) => !q || f.function_name?.toLowerCase().includes(q) || f.function_id?.toLowerCase().includes(q));
    }
    return procs
      .filter((p) => !selFn || p.function_id === selFn.function_id)
      .filter((p) => !q || p.process_name?.toLowerCase().includes(q) || p.process_id?.toLowerCase().includes(q));
  }, [level, search, entities, companies, depts, functions, procs, selEnt, selCmp, selDep, selFn]);

  const LEVEL_META = {
    entity: { title: "Entity Group", singular: "Entity Group", subtitle: "Select an Entity Group to manage its Companies & Branches.", icon: Building2 },
    company: { title: "Companies / Branches", singular: "Company", subtitle: `Companies under ${selEnt?.entity_name || "Entity"}. Click any row to open Departments.`, icon: Building },
    department: { title: "Departments", singular: "Department", subtitle: `Departments inside ${selCmp?.company_name || "Company"}. Click any row to open Functions.`, icon: Users },
    function: { title: "Functions", singular: "Function", subtitle: `Business functions in ${selDep?.department_name || "Department"}. Click any row to open Processes.`, icon: Layers },
    process: { title: "Processes", singular: "Process", subtitle: `Data-processing activities under ${selFn?.function_name || "Function"}.`, icon: GitBranch }
  };

  const meta = LEVEL_META[level];
  const LevelIcon = meta.icon;

  return (
    <div className="space-y-5">
      {/* Interactive Drill-Down Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-hairline rounded-xl px-4 py-3 shadow-soft">
        <div className="flex flex-wrap items-center gap-1.5 text-[13px]">
          <button
            type="button"
            onClick={goToEntityLevel}
            className={`px-2 py-1 rounded-md font-medium transition-colors ${
              level === "entity" ? "bg-brand/10 text-brand" : "text-ink-secondary hover:bg-hover"
            }`}
          >
            All Entity Groups
          </button>

          {selEnt && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-ink-muted" />
              <button
                type="button"
                onClick={() => openEntity(selEnt)}
                className={`px-2 py-1 rounded-md font-medium transition-colors ${
                  level === "company" ? "bg-brand/10 text-brand" : "text-ink-secondary hover:bg-hover"
                }`}
              >
                {selEnt.entity_name}
              </button>
            </>
          )}

          {selCmp && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-ink-muted" />
              <button
                type="button"
                onClick={() => openCompany(selCmp)}
                className={`px-2 py-1 rounded-md font-medium transition-colors ${
                  level === "department" ? "bg-brand/10 text-brand" : "text-ink-secondary hover:bg-hover"
                }`}
              >
                {selCmp.company_name}
              </button>
            </>
          )}

          {selDep && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-ink-muted" />
              <button
                type="button"
                onClick={() => openDepartment(selDep)}
                className={`px-2 py-1 rounded-md font-medium transition-colors ${
                  level === "function" ? "bg-brand/10 text-brand" : "text-ink-secondary hover:bg-hover"
                }`}
              >
                {selDep.department_name}
              </button>
            </>
          )}

          {selFn && (
            <>
              <ChevronRight className="w-3.5 h-3.5 text-ink-muted" />
              <span className="px-2 py-1 rounded-md font-medium bg-brand/10 text-brand">
                {selFn.function_name}
              </span>
            </>
          )}
        </div>

        {level !== "entity" && (
          <Button variant="secondary" size="xs" onClick={goBackOne}>
            <ArrowLeft className="w-3.5 h-3.5" />
            Back
          </Button>
        )}
      </div>

      {/* Level Toolbar: Title, Search, + Add CTA */}
      <div className="bg-surface border border-hairline rounded-xl shadow-soft overflow-hidden">
        <div className="px-5 py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-brand/10 text-brand flex items-center justify-center flex-shrink-0">
              <LevelIcon className="w-4 h-4" strokeWidth={1.75} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold text-ink-primary">{meta.title}</h2>
                <Badge variant="neutral">{currentRows.length}</Badge>
              </div>
              <p className="text-[12.5px] text-ink-muted">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${meta.title.toLowerCase()}...`}
                className="h-8 pl-8 pr-3 w-48 sm:w-56 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
            </div>
            {allowWrite && (
              <Button size="sm" onClick={openCreate}>
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />
                Add {meta.singular}
              </Button>
            )}
          </div>
        </div>

        {/* Content Table / Skeleton / EmptyState */}
        {loading ? (
          <div className="p-4">
            <SkeletonTable rows={4} cols={4} />
          </div>
        ) : currentRows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={LevelIcon}
              title={`No ${meta.title.toLowerCase()} yet`}
              description={meta.subtitle}
              actionLabel={`+ Add ${meta.singular}`}
              onAction={openCreate}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13.5px]">
              <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-3 px-4 font-semibold">ID</th>
                  <th className="py-3 px-4 font-semibold">{meta.singular} Name</th>
                  <th className="py-3 px-4 font-semibold">
                    {level === "entity" && "Type / Head"}
                    {level === "company" && "Locations"}
                    {level === "department" && "Head / PII"}
                    {level === "function" && "Remarks"}
                    {level === "process" && "Risk & Format"}
                  </th>
                  <th className="py-3 px-4 font-semibold">
                    {level === "process" ? "Frequency" : "Next Level"}
                  </th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {currentRows.map((row) => {
                  const rowId =
                    level === "entity" ? row.entity_id :
                    level === "company" ? row.company_id :
                    level === "department" ? row.department_id :
                    level === "function" ? row.function_id :
                    row.process_id;
                  const rowName =
                    level === "entity" ? row.entity_name :
                    level === "company" ? row.company_name :
                    level === "department" ? row.department_name :
                    level === "function" ? row.function_name :
                    row.process_name;

                  let childCount = "";
                  if (level === "entity") {
                    childCount = `${companies.filter((c) => c.entity_id === row.entity_id).length} Companies`;
                  } else if (level === "company") {
                    childCount = `${depts.filter((d) => d.company_id === row.company_id).length} Depts`;
                  } else if (level === "department") {
                    childCount = `${functions.filter((f) => f.department_id === row.department_id).length} Functions`;
                  } else if (level === "function") {
                    childCount = `${procs.filter((p) => p.function_id === row.function_id).length} Processes`;
                  }

                  const handleDrill = () => {
                    if (level === "entity") openEntity(row);
                    else if (level === "company") openCompany(row);
                    else if (level === "department") openDepartment(row);
                    else if (level === "function") openFunction(row);
                  };

                  const handleEdit = (e) => {
                    e.stopPropagation();
                    setEditId(rowId);
                    setShowMore(false);
                    if (level === "entity") {
                      setEntForm({
                        name: row.entity_name, type: row.entity_type || "Company", address: row.registered_address || "",
                        headName: row.head_name || "", headDesig: row.head_designation || "", minors: row.handles_minors_under_18 || "No",
                        privacyContact: row.privacy_contact_person || "", outsourced: row.outsourced_agencies || ""
                      });
                    } else if (level === "company") {
                      setCmpForm({
                        entityId: row.entity_id, name: row.company_name, cin: row.cin || "", pan: row.pan || "",
                        locations: row.branch_locations || "", perm: row.staff_permanent || 0, contract: row.staff_contract || 0, outsourced: row.staff_outsourced || 0
                      });
                    } else if (level === "department") {
                      setDepForm({
                        entityId: row.entity_id, companyId: row.company_id, name: row.department_name,
                        head: row.department_head_name || "", email: row.department_head_email || "", staff: row.staff_count || 0,
                        locations: row.locations || "", handlesPii: row.handles_personal_data || "Yes", vendors: row.uses_external_vendors || ""
                      });
                    } else if (level === "function") {
                      setFnForm({ deptId: row.department_id, name: row.function_name, exists: row.exists_flag !== false, remarks: row.remarks || "" });
                    } else if (level === "process") {
                      setProForm({
                        entityId: row.entity_id, companyId: row.company_id, deptId: row.department_id, fnId: row.function_id,
                        name: row.process_name, desc: row.process_description || "", frequency: row.frequency || "Daily",
                        format: row.format || "Digital", involvesPii: row.involves_personal_data || "Yes",
                        otherDepts: row.other_departments || "", risk: row.risk_level || "HIGH"
                      });
                    }
                    setDrawerOpen(true);
                  };

                  return (
                    <tr
                      key={rowId}
                      onClick={level !== "process" ? handleDrill : undefined}
                      className={`hover:bg-hover/70 transition-colors ${level !== "process" ? "cursor-pointer" : ""}`}
                    >
                      <td className="py-3.5 px-4 font-mono text-[12px] font-medium text-brand">{rowId}</td>
                      <td className="py-3.5 px-4 font-medium text-ink-primary">{rowName}</td>
                      <td className="py-3.5 px-4 text-ink-secondary text-[13px]">
                        {level === "entity" && `${row.entity_type || "Company"} • ${row.head_name || "—"}`}
                        {level === "company" && (row.branch_locations || "—")}
                        {level === "department" && `${row.department_head_name || "—"} • PII: ${row.handles_personal_data || "Yes"}`}
                        {level === "function" && (row.remarks || "—")}
                        {level === "process" && (
                          <div className="flex items-center gap-2">
                            <Badge variant={row.risk_level === "HIGH" || row.risk_level === "CRITICAL" ? "danger" : "warning"}>
                              {row.risk_level || "HIGH"}
                            </Badge>
                            <span className="text-ink-muted text-[12px]">{row.format || "Digital"}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {level === "process" ? (
                          <span className="text-[12.5px] text-ink-secondary">{row.frequency || "Daily"}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-brand">
                            {childCount}
                            <ChevronRight className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          {allowWrite && (
                            <button
                              type="button"
                              onClick={handleEdit}
                              aria-label={`Edit ${rowName}`}
                              className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {allowDelete && (
                            <button
                              type="button"
                              onClick={() => handleDelete(level, rowId, meta.singular)}
                              aria-label={`Delete ${rowName}`}
                              className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Slide-Over Create / Edit Drawer */}
      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editId ? `Edit ${meta.singular} (${editId})` : `Add ${meta.singular}`}
        subtitle={`Step 1 • ${meta.subtitle}`}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {level === "entity" && (
            <>
              <Input
                label="Entity Legal Name *"
                required
                value={entForm.name}
                onChange={(e) => setEntForm({ ...entForm, name: e.target.value })}
                placeholder="e.g. St. Peter School"
              />
              <Select
                label="Entity Type"
                value={entForm.type}
                onChange={(e) => setEntForm({ ...entForm, type: e.target.value })}
              >
                {getMasterOptions("entityTypes").map((opt) => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </Select>
              <Input
                label="Head of Organisation"
                value={entForm.headName}
                onChange={(e) => setEntForm({ ...entForm, headName: e.target.value })}
                placeholder="Full Name"
              />
              <Select
                label="Handles Under-18 Data? (Sec 9)"
                value={entForm.minors}
                onChange={(e) => setEntForm({ ...entForm, minors: e.target.value })}
              >
                <option value="No">No</option>
                <option value="Yes">Yes (Requires Parental Consent)</option>
              </Select>

              <button
                type="button"
                onClick={() => setShowMore((s) => !s)}
                className="text-[12px] font-medium text-brand hover:underline"
              >
                {showMore ? "− Hide optional details" : "+ Show optional details (Address, Privacy Contact)"}
              </button>

              {showMore && (
                <div className="space-y-4 pt-2 border-t border-hairline">
                  <Input
                    label="Registered Address"
                    value={entForm.address}
                    onChange={(e) => setEntForm({ ...entForm, address: e.target.value })}
                    placeholder="Registered office & locations"
                  />
                  <Input
                    label="Privacy / IT Contact"
                    value={entForm.privacyContact}
                    onChange={(e) => setEntForm({ ...entForm, privacyContact: e.target.value })}
                    placeholder="Name & Email"
                  />
                </div>
              )}
            </>
          )}

          {level === "company" && (
            <>
              <Input
                label="Company / Branch / Unit Name *"
                required
                value={cmpForm.name}
                onChange={(e) => setCmpForm({ ...cmpForm, name: e.target.value })}
                placeholder="e.g. Main Campus / Pune HQ"
              />
              <Input
                label="Branch / Locations"
                value={cmpForm.locations}
                onChange={(e) => setCmpForm({ ...cmpForm, locations: e.target.value })}
                placeholder="City / Campus"
              />
              <button
                type="button"
                onClick={() => setShowMore((s) => !s)}
                className="text-[12px] font-medium text-brand hover:underline"
              >
                {showMore ? "− Hide optional details" : "+ Show optional details (CIN, PAN)"}
              </button>
              {showMore && (
                <div className="space-y-4 pt-2 border-t border-hairline">
                  <Input
                    label="CIN / Registration No"
                    value={cmpForm.cin}
                    onChange={(e) => setCmpForm({ ...cmpForm, cin: e.target.value })}
                    placeholder="Optional"
                  />
                  <Input
                    label="PAN"
                    value={cmpForm.pan}
                    onChange={(e) => setCmpForm({ ...cmpForm, pan: e.target.value })}
                    placeholder="Optional"
                  />
                </div>
              )}
            </>
          )}

          {level === "department" && (
            <>
              <Input
                label="Department Name *"
                required
                value={depForm.name}
                onChange={(e) => setDepForm({ ...depForm, name: e.target.value })}
                placeholder="e.g. Admissions / HR"
              />
              <Input
                label="Department Head"
                value={depForm.head}
                onChange={(e) => setDepForm({ ...depForm, head: e.target.value })}
                placeholder="Manager / Coordinator"
              />
              <Select
                label="Handles Personal Data (PII)?"
                value={depForm.handlesPii}
                onChange={(e) => setDepForm({ ...depForm, handlesPii: e.target.value })}
              >
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </Select>
              <button
                type="button"
                onClick={() => setShowMore((s) => !s)}
                className="text-[12px] font-medium text-brand hover:underline"
              >
                {showMore ? "− Hide optional details" : "+ Show optional details (Email, Staff Count)"}
              </button>
              {showMore && (
                <div className="space-y-4 pt-2 border-t border-hairline">
                  <Input
                    label="Department Email"
                    value={depForm.email}
                    onChange={(e) => setDepForm({ ...depForm, email: e.target.value })}
                    placeholder="dept@company.com"
                  />
                  <Input
                    label="Staff Count"
                    type="number"
                    value={depForm.staff}
                    onChange={(e) => setDepForm({ ...depForm, staff: e.target.value })}
                  />
                </div>
              )}
            </>
          )}

          {level === "function" && (
            <>
              <Input
                label="Function Name *"
                required
                value={fnForm.name}
                onChange={(e) => setFnForm({ ...fnForm, name: e.target.value })}
                placeholder="e.g. Student Onboarding / Payroll"
              />
              <Input
                label="Remarks"
                value={fnForm.remarks}
                onChange={(e) => setFnForm({ ...fnForm, remarks: e.target.value })}
                placeholder="Brief operational notes"
              />
            </>
          )}

          {level === "process" && (
            <>
              <Input
                label="Process Name *"
                required
                value={proForm.name}
                onChange={(e) => setProForm({ ...proForm, name: e.target.value })}
                placeholder="e.g. Monthly Salary Disbursement"
              />
              <Input
                label="Description"
                value={proForm.desc}
                onChange={(e) => setProForm({ ...proForm, desc: e.target.value })}
                placeholder="What personal data is processed?"
              />
              <div className="grid grid-cols-2 gap-3">
                <Select
                  label="Risk Level"
                  value={proForm.risk}
                  onChange={(e) => setProForm({ ...proForm, risk: e.target.value })}
                >
                  {getMasterOptions("riskLevels").map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.value}</option>
                  ))}
                </Select>
                <Select
                  label="Frequency"
                  value={proForm.frequency}
                  onChange={(e) => setProForm({ ...proForm, frequency: e.target.value })}
                >
                  <option value="Daily">Daily</option>
                  <option value="Weekly">Weekly</option>
                  <option value="Monthly">Monthly</option>
                  <option value="One-Time">One-Time</option>
                </Select>
              </div>
            </>
          )}

          <div className="pt-4 border-t border-hairline flex items-center justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">
              {editId ? "Save Changes" : `Create ${meta.singular}`}
            </Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
