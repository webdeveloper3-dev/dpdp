import React, { useMemo, useState, useEffect } from "react";
import {
  ArrowRight,
  Building2,
  Database,
  Eye,
  FilePlus2,
  HardDrive,
  Pencil,
  Search,
  Share2,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users
} from "lucide-react";
import Badge from "../ui/Badge";

const cleanPiiName = (raw = "") => String(raw).replace(/\s*\[.*?\]\s*$/, "").trim();

const parsePiiMeta = (raw = "") => {
  const m = String(raw).match(/\[(?:Type:\s*([^|\]]+))?\s*(?:\|\s*Req:\s*([^|\]]+))?\s*(?:\|\s*Procs:\s*([^\]]+))?\]/i);
  return {
    name: cleanPiiName(raw),
    inputType: m?.[1]?.trim() || "TEXT",
    req: m?.[2]?.trim() || "Required",
    procs: m?.[3] ? m?.[3].split(",").map((s) => s.trim()).filter(Boolean) : []
  };
};

const humanMode = (raw = "") => {
  const u = String(raw).toUpperCase();
  if (u.includes("PHYSICAL_TO_DIGITAL") || u.includes("SCAN")) return "Paper Form → Scanned into System";
  if (u.includes("PHYSICAL") || u.includes("PAPER")) return "Paper Form (Physical)";
  return "Online Portal / Digital Form";
};

const humanDisposal = (raw = "") => {
  const u = String(raw).toUpperCase();
  if (u.includes("CRYPTO")) return "Permanent Digital Wipe (Crypto Shredding)";
  if (u.includes("AUTO_PURGE") || u.includes("PURGE")) return "Automatic System Deletion (Auto-Purge)";
  if (u.includes("CROSS_CUT") || u.includes("SHRED")) return "Physical Paper Shredding";
  return raw || "Permanent Erasure";
};

const riskVariant = (level = "") => {
  const u = String(level).toUpperCase();
  if (u === "CRITICAL") return "danger";
  if (u === "HIGH") return "warning";
  return "neutral";
};

export default function PiiLifecycleFlow({ scopedData, allData, lineageHops = [] }) {
  const [flowMode, setFlowMode] = useState("user"); // user | field
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [search, setSearch] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [selectedId, setSelectedId] = useState("");

  const piiList = useMemo(() => {
    return (scopedData.cat || []).map((c) => {
      const meta = parsePiiMeta(c.data_element_name);
      const procIds = String(c.process_id || "")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s && s !== "UNASSIGNED");
      return {
        ...c,
        cleanName: meta.name,
        inputType: meta.inputType,
        req: meta.req,
        procIds: procIds.length ? procIds : meta.procs
      };
    });
  }, [scopedData.cat]);

  const filteredPii = useMemo(() => {
    return piiList.filter((c) => {
      if (riskFilter !== "ALL" && String(c.classification_level || "").toUpperCase() !== riskFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        c.item_id?.toLowerCase().includes(q) ||
        c.cleanName?.toLowerCase().includes(q) ||
        c.inputType?.toLowerCase().includes(q)
      );
    });
  }, [piiList, riskFilter, search]);

  useEffect(() => {
    if (!filteredPii.some((c) => c.item_id === selectedId)) {
      setSelectedId(filteredPii[0]?.item_id || "");
    }
  }, [filteredPii, selectedId]);

  const buildStagesForField = (field) => {
    if (!field) return [];
    const seen = new Set();
    const autoDepts = [];
    field.procIds.forEach((pid) => {
      const proc = (allData.pro || []).find((p) => p.process_id === pid);
      if (!proc) return;
      const depId = proc.department_id || "DEP-01";
      if (!seen.has(depId)) {
        seen.add(depId);
        autoDepts.push({ depId, procId: pid, procName: proc.process_name });
      }
    });
    const saved = lineageHops.filter((h) => h.item_id === field.item_id);
    const result = autoDepts.map((entry, idx) => {
      const match = saved.find((h) => h.to_dept_id === entry.depId);
      const depObj = (allData.dep || []).find((d) => d.department_id === entry.depId);
      if (match) {
        return { ...match, procId: entry.procId, procName: entry.procName, deptName: depObj?.department_name || entry.depId };
      }
      return {
        lineage_id: `auto-${field.item_id}-${entry.depId}`,
        item_id: field.item_id,
        stage_order: idx + 1,
        from_dept_id: idx === 0 ? "ORIGIN" : autoDepts[idx - 1].depId,
        to_dept_id: entry.depId,
        deptName: depObj?.department_name || entry.depId,
        procId: entry.procId,
        procName: entry.procName,
        responsible_role: depObj?.department_head_name || "Department Staff",
        can_create: idx === 0 ? 1 : 0,
        can_read: 1,
        can_update: idx === 0 ? 1 : 0,
        can_delete: 0,
        masking_level: idx === 0 ? "UNMASKED" : "MASKED"
      };
    });
    saved.forEach((h) => {
      if (!seen.has(h.to_dept_id)) {
        const depObj = (allData.dep || []).find((d) => d.department_id === h.to_dept_id);
        result.push({ ...h, deptName: depObj?.department_name || h.to_dept_id });
      }
    });
    return result.sort((a, b) => (Number(a.stage_order) || 0) - (Number(b.stage_order) || 0));
  };

  const selectedField = filteredPii.find((c) => c.item_id === selectedId) || filteredPii[0] || null;
  const stages = useMemo(() => buildStagesForField(selectedField), [selectedField, allData.pro, allData.dep, lineageHops]);

  const linkedCollectionPoints = useMemo(() => {
    if (!selectedField) return [];
    const matched = (scopedData.col || []).filter((col) => {
      const raw = `${col.consent_mechanism || ""} ${col.point_name || ""}`;
      return selectedField.procIds.some((pid) => raw.includes(pid));
    });
    return matched.length ? matched : (scopedData.col || []);
  }, [selectedField, scopedData.col]);

  const isPaymentField = useMemo(() => {
    if (!selectedField) return false;
    if (/fee|payment|receipt|bank|pan|billing/i.test(selectedField.cleanName || "")) return true;
    return selectedField.procIds.some((pid) => {
      const pr = (allData.pro || []).find((p) => p.process_id === pid);
      return pr && /fee|payment|receipt|concession|billing/i.test(pr.process_name || "");
    });
  }, [selectedField, allData.pro]);

  const linkedApps = useMemo(() => {
    if (!selectedField) return [];
    const allApps = scopedData.app || [];
    const filtered = allApps.filter((app) => {
      const txt = `${app.app_name || ""} ${app.vendor_legal_name || ""}`;
      const isPayApp = /razorpay|ccavenue|payment|checkout|gateway/i.test(txt);
      if (isPayApp && !isPaymentField) return false;
      return true;
    });
    return filtered;
  }, [selectedField, scopedData.app, isPaymentField]);

  const linkedVendors = useMemo(() => {
    if (!selectedField) return [];
    const allVendors = scopedData.proc || [];
    const appVendorText = linkedApps.map((a) => a.vendor_legal_name || "").join(" ");
    if (!appVendorText.trim()) {
      return allVendors.filter((v) => {
        const isPayVendor = /razorpay|ccavenue|payment|gateway/i.test(`${v.processor_name} ${v.service_provided}`);
        return !isPayVendor || isPaymentField;
      });
    }
    return allVendors.filter((v) => appVendorText.includes(v.processor_id) || appVendorText.toLowerCase().includes((v.processor_name || "").toLowerCase()));
  }, [selectedField, scopedData.proc, linkedApps, isPaymentField]);

  const linkedPurposes = useMemo(() => {
    if (!selectedField) return [];
    return (scopedData.pur || []).filter((pur) => {
      const raw = `${pur.purpose_description || ""}`;
      return raw.includes(selectedField.item_id) || selectedField.procIds.some((pid) => raw.includes(pid));
    });
  }, [selectedField, scopedData.pur]);

  const deptLabel = (id) => {
    if (!id || id === "ORIGIN") return "User / Parent Submission";
    const d = (allData.dep || []).find((x) => x.department_id === id);
    return d ? `${d.department_name} (${d.department_id})` : id;
  };

  const userGroups = scopedData.pri || [];
  useEffect(() => {
    if (!userGroups.some((g) => g.category_id === selectedGroupId)) {
      setSelectedGroupId(userGroups[0]?.category_id || "");
    }
  }, [userGroups, selectedGroupId]);

  const selectedGroup = userGroups.find((g) => g.category_id === selectedGroupId) || userGroups[0] || null;

  // Build Department -> Role -> Exact Fields & Permissions map for the selected User Group (or all user data)
  const deptAccessSummary = useMemo(() => {
    const map = new Map();
    piiList.forEach((field) => {
      const stList = buildStagesForField(field);
      stList.forEach((st, idx) => {
        const key = `${st.to_dept_id}::${st.responsible_role || st.deptName}`;
        if (!map.has(key)) {
          map.set(key, {
            key,
            deptId: st.to_dept_id,
            deptName: st.deptName || st.to_dept_id,
            role: st.responsible_role || "Department Staff",
            isOrigin: idx === 0,
            masking: st.masking_level || "MASKED",
            canCreate: Boolean(st.can_create),
            canRead: Boolean(st.can_read),
            canUpdate: Boolean(st.can_update),
            canDelete: Boolean(st.can_delete),
            createdFields: [],
            sharedFields: [],
            fields: []
          });
        }
        const entry = map.get(key);
        if (!entry.fields.some((f) => f.item_id === field.item_id)) {
          entry.fields.push(field);
        }
        if (idx === 0) {
          if (!entry.createdFields.some((f) => f.item_id === field.item_id)) entry.createdFields.push(field);
          entry.isOrigin = true;
        } else {
          if (!entry.sharedFields.some((f) => f.item_id === field.item_id)) entry.sharedFields.push(field);
        }
        if (st.can_create) entry.canCreate = true;
        if (st.can_update) entry.canUpdate = true;
        if (st.can_delete) entry.canDelete = true;
        if (st.masking_level === "UNMASKED") entry.masking = "UNMASKED";
      });
    });
    return Array.from(map.values());
  }, [piiList, allData.pro, allData.dep, lineageHops]);

  const originStage = stages[0];
  const retentionRule = (scopedData.ret || [])[0];
  const creators = stages.filter((s) => s.can_create).map((s) => s.responsible_role || s.deptName);
  const editors = stages.filter((s) => s.can_update).map((s) => s.responsible_role || s.deptName);
  const deleters = stages.filter((s) => s.can_delete).map((s) => s.responsible_role || s.deptName);

  return (
    <div className="space-y-5">
      {/* Header & Mode Switcher */}
      <div className="bg-surface border border-hairline rounded p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">
            How User Data Flows (Create → Store → Access &amp; Edit → Share → Delete)
          </h3>
          <p className="text-[12.5px] text-ink-muted">
            View the complete end-to-end journey for a User Group (all their fields, departments, roles, apps, vendors &amp; deletion at once) or trace one specific field.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-subtle/70 p-0.5 rounded border border-hairline text-xs">
            <button
              type="button"
              onClick={() => setFlowMode("user")}
              className={`px-3 py-1.5 rounded-sm font-medium transition-colors ${
                flowMode === "user" ? "bg-surface text-ink-primary shadow-sm" : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              By User (All Data at Once)
            </button>
            <button
              type="button"
              onClick={() => setFlowMode("field")}
              className={`px-3 py-1.5 rounded-sm font-medium transition-colors ${
                flowMode === "field" ? "bg-surface text-ink-primary shadow-sm" : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              By Single Field ({piiList.length})
            </button>
          </div>
          {flowMode === "field" && (
            <>
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Name, Aadhaar, Mobile..."
                  className="h-8 pl-8 pr-3 w-52 rounded bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>
              <select
                value={riskFilter}
                onChange={(e) => setRiskFilter(e.target.value)}
                className="h-8 px-2.5 rounded bg-canvas border border-hairline text-xs text-ink-primary outline-none focus:border-brand"
              >
                <option value="ALL">All Risk Levels ({piiList.length})</option>
                <option value="CRITICAL">CRITICAL</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
              </select>
            </>
          )}
        </div>
      </div>

      {/* MODE 1: BY USER (ALL USER DATA AT ONCE) */}
      {flowMode === "user" && (
        <div className="space-y-4">
          {/* User Group Selector */}
          {userGroups.length > 0 && (
            <div className="bg-surface border border-hairline rounded p-3 flex flex-wrap items-center gap-2">
              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-muted mr-1">
                Select User Type:
              </span>
              {userGroups.map((g) => {
                const label = cleanPiiName(g.category_name);
                const active = selectedGroup?.category_id === g.category_id;
                return (
                  <button
                    key={g.category_id}
                    type="button"
                    onClick={() => setSelectedGroupId(g.category_id)}
                    className={`px-3 py-1.5 rounded text-xs font-medium border transition-colors flex items-center gap-1.5 ${
                      active
                        ? "bg-brand text-white border-brand"
                        : "bg-canvas text-ink-primary border-hairline hover:border-brand/60"
                    }`}
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{label}</span>
                    {Boolean(g.is_minor_category) && (
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-sm ${active ? "bg-white/20 text-white" : "bg-amber-500/15 text-amber-800"}`}>
                        Minor &lt;18
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}

          {/* Complete User Data Story Card */}
          <div className="bg-surface border border-hairline rounded p-5 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
              <div>
                <h4 className="text-[16px] font-semibold text-ink-primary">
                  Complete Data Journey: {selectedGroup ? cleanPiiName(selectedGroup.category_name) : "User / Data Principal"}
                </h4>
                <p className="text-[12.5px] text-ink-muted">
                  Everything collected from this user, where it is created &amp; stored, which departments/roles can see or edit each field, external vendors, and final deletion.
                </p>
              </div>
              <Badge variant="accent">{piiList.length} Personal Data Fields</Badge>
            </div>

            {/* Step 1: All Fields Created + Where Submitted */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              <div className="lg:col-span-7 p-4 rounded bg-canvas border border-hairline border-l-4 border-l-emerald-600 space-y-2.5">
                <div className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                  <FilePlus2 className="w-4 h-4" />
                  1. All Data Collected From This User ({piiList.length} Fields)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {piiList.map((f) => (
                    <button
                      key={f.item_id}
                      type="button"
                      onClick={() => { setSelectedId(f.item_id); setFlowMode("field"); }}
                      title="Click to trace this single field"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-surface border border-hairline hover:border-brand text-xs text-ink-primary transition-colors"
                    >
                      <span className="font-mono text-[11px] font-semibold text-brand">{f.item_id}</span>
                      <span>{f.cleanName}</span>
                      <Badge variant={riskVariant(f.classification_level)}>{f.classification_level || "HIGH"}</Badge>
                    </button>
                  ))}
                </div>
                <div className="text-[11.5px] text-ink-muted pt-1">
                  Submitted via:{" "}
                  <strong className="text-ink-primary">
                    {(scopedData.col || []).map((c) => `${c.point_name} (${humanMode(c.channel_type)})`).join(" • ") || "Admission Portal / Office Form"}
                  </strong>
                </div>
              </div>

              <div className="lg:col-span-5 p-4 rounded bg-canvas border border-hairline border-l-4 border-l-brand space-y-2.5">
                <div className="text-xs font-semibold text-brand flex items-center gap-1.5">
                  <Database className="w-4 h-4" />
                  2. Systems &amp; Databases Storing This User&apos;s Data
                </div>
                <div className="space-y-1.5 text-xs">
                  {(scopedData.app || []).map((app) => (
                    <div key={app.app_id} className="bg-surface border border-hairline rounded-sm p-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-ink-primary truncate">{app.app_name}</div>
                        <div className="text-[11px] text-ink-muted truncate">
                          Host: {app.hosting_provider || "India Cloud"} {app.vendor_legal_name ? `• By: ${app.vendor_legal_name}` : ""}
                        </div>
                      </div>
                      <Badge variant="accent">App</Badge>
                    </div>
                  ))}
                  {(scopedData.str || []).map((st) => (
                    <div key={st.storage_id} className="bg-surface border border-hairline rounded-sm p-2 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-ink-primary truncate">{st.storage_name}</div>
                        <div className="text-[11px] text-ink-muted truncate">{st.physical_region || "India"}</div>
                      </div>
                      <Badge variant="success">{st.encryption_type || "Encrypted"}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 3: Department & Role Access Breakdown (Which Role Sees Which Fields + Permissions) */}
            <div className="p-4 rounded bg-canvas border border-hairline space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                  <Building2 className="w-4 h-4 text-brand" />
                  3. Which Departments &amp; Staff Roles Can Access This User&apos;s Data (And Exactly Which Fields They See)
                </div>
                <Badge variant="accent">{deptAccessSummary.length} Department Roles</Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {deptAccessSummary.map((d) => (
                  <div key={d.key} className="bg-surface border border-hairline rounded p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-1">
                      <Badge variant={d.isOrigin ? "accent" : "neutral"}>
                        {d.isOrigin ? "Origin • Creates Data" : "Shared Department"}
                      </Badge>
                      <Badge variant={d.masking === "UNMASKED" ? "success" : "warning"}>
                        {d.masking === "UNMASKED" ? "Full View" : "Masked View"}
                      </Badge>
                    </div>
                    <div>
                      <div className="font-semibold text-ink-primary">{d.deptId} — {d.deptName}</div>
                      <div className="text-[11px] text-ink-muted">Role / Owner: <strong className="text-ink-primary">{d.role}</strong></div>
                    </div>
                    {d.createdFields.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-medium text-emerald-700">Created here ({d.createdFields.length}):</div>
                        <div className="flex flex-wrap gap-1">
                          {d.createdFields.map((f) => (
                            <Badge key={f.item_id} variant="success">{f.cleanName}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    {d.sharedFields.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[11px] font-medium text-ink-muted">Received from other depts ({d.sharedFields.length}):</div>
                        <div className="flex flex-wrap gap-1">
                          {d.sharedFields.map((f) => (
                            <Badge key={f.item_id} variant="neutral">{f.cleanName}</Badge>
                          ))}
                        </div>
                      </div>
                    )}
                    <div className="pt-1.5 border-t border-hairline grid grid-cols-2 gap-1 text-[11px]">
                      <Badge variant={d.canCreate ? "success" : "neutral"}>Create: {d.canCreate ? "Yes" : "No"}</Badge>
                      <Badge variant={d.canRead ? "success" : "neutral"}>View: {d.canRead ? "Yes" : "No"}</Badge>
                      <Badge variant={d.canUpdate ? "success" : "neutral"}>Edit: {d.canUpdate ? "Yes" : "No"}</Badge>
                      <Badge variant={d.canDelete ? "danger" : "neutral"}>Delete: {d.canDelete ? "Yes" : "No"}</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Step 4 & 5: External Vendors + Retention & Deletion */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 rounded bg-canvas border border-hairline space-y-2">
                <div className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                  <Share2 className="w-4 h-4 text-amber-700" />
                  4. External Vendors / 3rd Parties Receiving User Data
                </div>
                <div className="space-y-1.5 text-xs">
                  {(scopedData.proc || []).length > 0 ? (
                    scopedData.proc.map((v) => (
                      <div key={v.processor_id} className="bg-surface border border-hairline rounded-sm p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-ink-primary truncate">{v.processor_name}</div>
                          <div className="text-[11px] text-ink-muted truncate">{v.service_provided} • {v.country || "India"}</div>
                        </div>
                        <Badge variant={v.dpa_signed ? "success" : "warning"}>{v.dpa_signed ? "DPA Signed" : "No DPA"}</Badge>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-ink-muted">No external vendors configured.</div>
                  )}
                </div>
              </div>

              <div className="p-4 rounded bg-canvas border border-hairline border-l-4 border-l-rose-600 space-y-2">
                <div className="text-xs font-semibold text-rose-700 flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4" />
                  5. When &amp; How This User&apos;s Data Is Deleted
                </div>
                <div className="space-y-1.5 text-xs">
                  {(scopedData.ret || []).length > 0 ? (
                    scopedData.ret.map((r) => (
                      <div key={r.rule_id} className="bg-surface border border-hairline rounded-sm p-2.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-ink-primary">{r.data_category}</span>
                          <Badge variant="danger">Kept {r.retention_months} Months</Badge>
                        </div>
                        <div className="text-[11px] text-ink-muted">Deleted When: {r.trigger_event || "Purpose Completed"}</div>
                        <div className="text-[11px] text-rose-700 font-medium">Method: {humanDisposal(r.disposal_method)}</div>
                      </div>
                    ))
                  ) : (
                    <div className="text-xs text-ink-muted">Erased permanently after purpose fulfillment (Sec 8(7)).</div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: SINGLE FIELD SPLIT VIEW */}
      {flowMode === "field" && (
        <>
      {/* Main Split: Field Picker + Simple Step-by-Step Lifecycle */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: PII Field Picker */}
        <div className="lg:col-span-4 bg-surface border border-hairline rounded p-3 space-y-2 max-h-[760px] overflow-y-auto">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted px-1">
            Select User Data Field ({filteredPii.length})
          </div>
          {filteredPii.length === 0 ? (
            <div className="p-4 text-xs text-ink-muted text-center border border-dashed border-hairline rounded">
              No PII fields match your search.
            </div>
          ) : (
            filteredPii.map((c) => {
              const active = selectedField?.item_id === c.item_id;
              return (
                <button
                  key={c.item_id}
                  type="button"
                  onClick={() => setSelectedId(c.item_id)}
                  className={`w-full text-left p-3 rounded border transition-colors space-y-1.5 ${
                    active
                      ? "bg-brand/5 border-brand border-l-4"
                      : "bg-canvas border-hairline hover:border-brand/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-semibold text-brand">{c.item_id}</span>
                    <div className="flex items-center gap-1">
                      <Badge variant="neutral">{c.inputType}</Badge>
                      <Badge variant={riskVariant(c.classification_level)}>{c.classification_level || "HIGH"}</Badge>
                    </div>
                  </div>
                  <div className="text-[13px] font-semibold text-ink-primary">{c.cleanName}</div>
                  <div className="flex items-center justify-between text-[11px] text-ink-muted">
                    <span>{c.req}</span>
                    <span>{c.procIds.length} Process{c.procIds.length === 1 ? "" : "es"}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Right: Clear 5-Step Journey */}
        <div className="lg:col-span-8 space-y-4">
          {!selectedField ? (
            <div className="bg-surface border border-hairline rounded p-8 text-center text-sm text-ink-muted">
              Select a user data field on the left to inspect its flow.
            </div>
          ) : (
            <div className="bg-surface border border-hairline rounded p-5 space-y-5">
              {/* Selected Field Title + Quick CRUD Summary */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hairline">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="accent">{selectedField.item_id}</Badge>
                    <h4 className="text-[17px] font-semibold text-ink-primary">{selectedField.cleanName}</h4>
                    <Badge variant={riskVariant(selectedField.classification_level)}>{selectedField.classification_level || "HIGH"}</Badge>
                  </div>
                  <p className="text-[12.5px] text-ink-muted mt-1">
                    Format: <strong>{selectedField.inputType}</strong> • Mandatory: <strong>{selectedField.req}</strong> • Protection: <strong>{selectedField.storage_control || "Encrypted"}</strong>
                  </p>
                </div>
              </div>

              {/* 5-Step Visual Pipeline Strip (Create -> Store -> Access/Edit -> Share -> Delete) */}
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                <div className="p-2.5 rounded bg-emerald-500/5 border border-emerald-500/30 space-y-1">
                  <div className="text-[10.5px] font-bold uppercase text-emerald-700 flex items-center gap-1">
                    <FilePlus2 className="w-3.5 h-3.5" /> 1. Created
                  </div>
                  <div className="text-xs font-semibold text-ink-primary truncate">
                    {originStage ? originStage.deptName : "Not Linked"}
                  </div>
                  <div className="text-[11px] text-ink-muted truncate">
                    By: {creators[0] || "—"}
                  </div>
                </div>

                <div className="p-2.5 rounded bg-brand/5 border border-brand/30 space-y-1">
                  <div className="text-[10.5px] font-bold uppercase text-brand flex items-center gap-1">
                    <Database className="w-3.5 h-3.5" /> 2. Stored In
                  </div>
                  <div className="text-xs font-semibold text-ink-primary truncate">
                    {linkedApps[0]?.app_name || "No App Linked"}
                  </div>
                  <div className="text-[11px] text-ink-muted truncate">
                    {scopedData.str?.[0]?.storage_name || "No Storage Linked"}
                  </div>
                </div>

                <div className="p-2.5 rounded bg-subtle/80 border border-hairline space-y-1">
                  <div className="text-[10.5px] font-bold uppercase text-ink-primary flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-brand" /> 3. Viewed By
                  </div>
                  <div className="text-xs font-semibold text-ink-primary">
                    {stages.length} Department{stages.length === 1 ? "" : "s"}
                  </div>
                  <div className="text-[11px] text-ink-muted truncate">
                    {stages.map((s) => s.to_dept_id).join(" → ") || "—"}
                  </div>
                </div>

                <div className="p-2.5 rounded bg-amber-500/5 border border-amber-500/30 space-y-1">
                  <div className="text-[10.5px] font-bold uppercase text-amber-700 flex items-center gap-1">
                    <Pencil className="w-3.5 h-3.5" /> 4. Edited By
                  </div>
                  <div className="text-xs font-semibold text-ink-primary truncate">
                    {editors.length ? editors.join(", ") : "Origin Staff Only"}
                  </div>
                  <div className="text-[11px] text-ink-muted truncate">
                    Other depts: View Only
                  </div>
                </div>

                <div className="p-2.5 rounded bg-rose-500/5 border border-rose-500/30 space-y-1">
                  <div className="text-[10.5px] font-bold uppercase text-rose-700 flex items-center gap-1">
                    <Trash2 className="w-3.5 h-3.5" /> 5. Deleted
                  </div>
                  <div className="text-xs font-semibold text-ink-primary truncate">
                    {deleters.length ? deleters.join(", ") : "Auto / DPO Only"}
                  </div>
                  <div className="text-[11px] text-ink-muted truncate">
                    {retentionRule ? `After ${retentionRule.retention_months} Mo` : "After Retention"}
                  </div>
                </div>
              </div>

              {/* Detail Block A: How It Is Collected & Stored (Simple English) */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 rounded bg-canvas border border-hairline space-y-2">
                  <div className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                    <UserCheck className="w-4 h-4 text-emerald-700" />
                    Where User Submits This Data
                  </div>
                  <div className="space-y-1.5">
                    {linkedCollectionPoints.map((col) => (
                      <div key={col.point_id} className="bg-surface border border-hairline rounded-sm p-2.5 text-xs space-y-0.5">
                        <div className="font-semibold text-ink-primary">{col.point_name}</div>
                        <div className="text-[11px] text-ink-muted flex items-center justify-between gap-2">
                          <span>How: {humanMode(col.channel_type)}</span>
                          <Badge variant="success">Notice Shown</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="p-3.5 rounded bg-canvas border border-hairline space-y-2">
                  <div className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                    <HardDrive className="w-4 h-4 text-brand" />
                    Which System, Vendor &amp; Database Holds It
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {linkedApps.slice(0, 2).map((app) => (
                      <div key={app.app_id} className="bg-surface border border-hairline rounded-sm p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-ink-primary truncate">{app.app_name}</div>
                          <div className="text-[11px] text-ink-muted truncate">
                            Hosted: {app.hosting_provider || "India Cloud"} {app.vendor_legal_name ? `• Managed by: ${app.vendor_legal_name}` : ""}
                          </div>
                        </div>
                        <Badge variant="accent">App</Badge>
                      </div>
                    ))}
                    {(scopedData.str || []).slice(0, 2).map((st) => (
                      <div key={st.storage_id} className="bg-surface border border-hairline rounded-sm p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-semibold text-ink-primary truncate">{st.storage_name}</div>
                          <div className="text-[11px] text-ink-muted truncate">Location: {st.physical_region || "India"}</div>
                        </div>
                        <Badge variant="success">{st.encryption_type || "Encrypted"}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Detail Block B: Department-by-Department Flow & Permissions */}
              <div className="p-3.5 rounded bg-canvas border border-hairline space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-brand" />
                    Department-by-Department Access &amp; Permissions (Who Can Create, View, Edit, Delete)
                  </div>
                  <Badge variant="accent">{stages.length} Step{stages.length === 1 ? "" : "s"}</Badge>
                </div>

                {stages.length === 0 ? (
                  <div className="text-xs text-ink-muted p-3 border border-dashed border-hairline rounded">
                    Link this field to a Process in <strong>2. Data &amp; Storage → PII Fields</strong> to see its department flow.
                  </div>
                ) : (
                  <div className="flex items-stretch gap-2.5 overflow-x-auto pb-1">
                    {stages.map((st, idx) => (
                      <React.Fragment key={st.lineage_id || idx}>
                        <div className="min-w-[240px] max-w-[265px] flex-shrink-0 bg-surface border border-hairline rounded p-3 space-y-2 text-xs">
                          <div className="flex items-center justify-between gap-1">
                            <Badge variant={idx === 0 ? "accent" : "neutral"}>
                              {idx === 0 ? "Step 1 • Origin" : `Step ${idx + 1} • Shared`}
                            </Badge>
                            <Badge variant={st.masking_level === "UNMASKED" ? "success" : "warning"}>
                              {st.masking_level === "UNMASKED" ? "Full View" : "Masked View"}
                            </Badge>
                          </div>

                          <div>
                            <div className="font-semibold text-ink-primary">{deptLabel(st.to_dept_id)}</div>
                            <div className="text-[11px] text-ink-muted">Comes from: {deptLabel(st.from_dept_id)}</div>
                            {st.procName && <div className="text-[11px] text-brand mt-0.5">Process: {st.procName}</div>}
                          </div>

                          <div className="text-[11px] bg-subtle/60 px-2 py-1.5 rounded-sm">
                            <span className="text-ink-muted">Responsible Staff: </span>
                            <span className="font-semibold text-ink-primary">{st.responsible_role || "Department Staff"}</span>
                          </div>

                          {st.extra_fields && (
                            <div className="text-[11px] text-ink-secondary">
                              <strong>Also adds:</strong> {st.extra_fields}
                            </div>
                          )}

                          {Boolean(st.allows_external_users) && (
                            <div className="text-[11px] text-amber-700 font-medium">
                              External Access: {st.external_user_types || "Allowed"}
                            </div>
                          )}

                          <div className="pt-1.5 border-t border-hairline grid grid-cols-2 gap-1 text-[11px]">
                            <Badge variant={st.can_create ? "success" : "neutral"}>Create: {st.can_create ? "Yes" : "No"}</Badge>
                            <Badge variant={st.can_read ? "success" : "neutral"}>View: {st.can_read ? "Yes" : "No"}</Badge>
                            <Badge variant={st.can_update ? "success" : "neutral"}>Edit: {st.can_update ? "Yes" : "No"}</Badge>
                            <Badge variant={st.can_delete ? "danger" : "neutral"}>Delete: {st.can_delete ? "Yes" : "No"}</Badge>
                          </div>
                        </div>
                        {idx < stages.length - 1 && (
                          <div className="flex items-center flex-shrink-0">
                            <ArrowRight className="w-4 h-4 text-brand" />
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>

              {/* Detail Block C: Why Used, External Sharing & Final Deletion */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded bg-canvas border border-hairline space-y-2">
                  <div className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-brand" />
                    Why We Collect It (Purpose)
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {linkedPurposes.length > 0 ? (
                      linkedPurposes.map((p) => (
                        <div key={p.purpose_id} className="bg-surface border border-hairline rounded-sm p-2">
                          <div className="font-semibold text-ink-primary">{p.purpose_code}</div>
                          <div className="text-[11px] text-ink-muted">{p.is_mandatory ? "Mandatory for Service" : "Optional Consent"}</div>
                        </div>
                      ))
                    ) : (
                      <div className="text-[11px] text-ink-muted">Linked via Step 3 Purposes.</div>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded bg-canvas border border-hairline space-y-2">
                  <div className="text-xs font-semibold text-ink-primary flex items-center gap-1.5">
                    <Share2 className="w-4 h-4 text-amber-700" />
                    External Vendors (3rd Parties)
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {linkedVendors.length > 0 ? (
                      linkedVendors.map((v) => (
                        <div key={v.processor_id} className="bg-surface border border-hairline rounded-sm p-2 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-medium text-ink-primary truncate">{v.processor_name}</div>
                            <div className="text-[11px] text-ink-muted truncate">{v.service_provided}</div>
                          </div>
                          <Badge variant={v.dpa_signed ? "success" : "warning"}>{v.dpa_signed ? "DPA Signed" : "Pending"}</Badge>
                        </div>
                      ))
                    ) : (
                      <div className="text-[11px] text-ink-muted">No external vendor sharing for this field.</div>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded bg-canvas border border-hairline border-l-4 border-l-rose-600 space-y-2">
                  <div className="text-xs font-semibold text-rose-700 flex items-center gap-1.5">
                    <Trash2 className="w-4 h-4" />
                    When &amp; How It Is Deleted
                  </div>
                  <div className="space-y-1.5 text-xs">
                    {(scopedData.ret || []).length > 0 ? (
                      scopedData.ret.slice(0, 2).map((r) => (
                        <div key={r.rule_id} className="bg-surface border border-hairline rounded-sm p-2 space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-semibold text-ink-primary">{r.data_category}</span>
                            <Badge variant="danger">{r.retention_months} Mo</Badge>
                          </div>
                          <div className="text-[11px] text-ink-muted">When: {r.trigger_event || "Purpose Completed"}</div>
                          <div className="text-[11px] text-rose-700 font-medium">How: {humanDisposal(r.disposal_method)}</div>
                        </div>
                      ))
                    ) : (
                      <div className="text-[11px] text-ink-muted">Deleted per Sec 8(7) retention policy.</div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Summary Table: Complete User Data Matrix */}
      <div className="bg-surface border border-hairline rounded overflow-hidden">
        <div className="px-4 py-3 border-b border-hairline bg-subtle/50 flex items-center justify-between">
          <div>
            <h4 className="text-[13.5px] font-semibold text-ink-primary">Complete User Data Matrix (Every Field from Creation to Deletion)</h4>
            <p className="text-[11.5px] text-ink-muted">Click any row to view its full flow above.</p>
          </div>
          <Badge variant="accent">{filteredPii.length} Fields</Badge>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-subtle/70 text-[11px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-2.5 px-4 font-semibold">User Data Field</th>
                <th className="py-2.5 px-4 font-semibold">Created At (Origin)</th>
                <th className="py-2.5 px-4 font-semibold">Shared Across Departments</th>
                <th className="py-2.5 px-4 font-semibold">Who Can Edit</th>
                <th className="py-2.5 px-4 font-semibold">Who Can Delete</th>
                <th className="py-2.5 px-4 font-semibold">Final Erasure</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filteredPii.map((c) => {
                const stList = buildStagesForField(c);
                const origin = stList[0];
                const ed = stList.filter((s) => s.can_update).map((s) => s.responsible_role || s.deptName);
                const del = stList.filter((s) => s.can_delete).map((s) => s.responsible_role || s.deptName);
                return (
                  <tr
                    key={c.item_id}
                    onClick={() => setSelectedId(c.item_id)}
                    className={`cursor-pointer transition-colors ${
                      selectedField?.item_id === c.item_id ? "bg-brand/5" : "hover:bg-hover/60"
                    }`}
                  >
                    <td className="py-2.5 px-4 font-medium text-ink-primary">
                      <span className="font-mono text-brand mr-1.5">{c.item_id}</span>
                      {c.cleanName}
                    </td>
                    <td className="py-2.5 px-4 text-ink-secondary">
                      {origin ? `${origin.deptName} (${origin.responsible_role})` : "—"}
                    </td>
                    <td className="py-2.5 px-4">
                      <div className="flex flex-wrap items-center gap-1">
                        {stList.map((s, idx) => (
                          <React.Fragment key={s.to_dept_id}>
                            <Badge variant={idx === 0 ? "accent" : "neutral"}>{s.deptName}</Badge>
                            {idx < stList.length - 1 && <span className="text-ink-muted">→</span>}
                          </React.Fragment>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 text-ink-secondary">{ed.length ? ed.join(", ") : "Origin Staff Only"}</td>
                    <td className="py-2.5 px-4 text-ink-secondary">{del.length ? del.join(", ") : "DPO / Retention Job"}</td>
                    <td className="py-2.5 px-4 text-[11.5px] text-rose-700">
                      {retentionRule ? `${retentionRule.retention_months} Mo • ${humanDisposal(retentionRule.disposal_method)}` : "Sec 8(7) Wipe"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
        </>
      )}
    </div>
  );
}
