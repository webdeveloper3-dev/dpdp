import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { getMasterOptions } from "../../utils/masterStore";
import { useToast } from "../ui/Toast";
import { useConfirm } from "../ui/ConfirmDialog";
import Drawer from "../ui/Drawer";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";
import { Plus, Search, Pencil, Trash2, Users, Link2, ChevronDown, ChevronUp } from "lucide-react";

const cleanPiiName = (raw = "") => String(raw).replace(/\s*\[.*?\]\s*$/, "").trim();

export default function Form09Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [matrix, setMatrix] = useState([]);
  const [piiFields, setPiiFields] = useState([]);
  const [lineage, setLineage] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [apps, setApps] = useState([]);
  const [viewMode, setViewMode] = useState("all"); // all | synced | custom
  const [expandedSynced, setExpandedSynced] = useState({});
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newAccess, setNewAccess] = useState({ role: "", element: "", appId: "", permission: "READ_MASKED", justification: "" });

  const load = async () => {
    try {
      const q = `tenant_id=${encodeURIComponent(tenantId)}`;
      const [res, resCat, resLin, resDep, resApp] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/access-matrix?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/catalog?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/lineage?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/department?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/application?${q}`).then((r) => r.json()).catch(() => ({}))
      ]);
      if (res.success) setMatrix(res.items || []);
      if (resCat.success) setPiiFields(resCat.items || []);
      if (resLin.success) setLineage(resLin.items || []);
      if (resDep.success) setDepartments(resDep.items || []);
      if (resApp.success) setApps(resApp.items || []);
    } catch (e) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    const firstPii = piiFields[0] ? `${piiFields[0].item_id} — ${cleanPiiName(piiFields[0].data_element_name)}` : "Student Aadhaar Number (Masked)";
    setNewAccess({ role: "", element: firstPii, appId: "", permission: "READ_MASKED", justification: "" });
    setDrawerOpen(true);
  };

  const startEdit = (m) => {
    setEditingId(m.matrix_id);
    const rawEl = String(m.data_element || "");
    const appMatch = rawEl.match(/\[App:\s*([^\]]+)\]/);
    const cleanEl = rawEl.replace(/\s*\[App:\s*[^\]]+\]\s*$/, "").trim();
    setNewAccess({
      role: m.role_name || "",
      element: cleanEl || "",
      appId: appMatch ? appMatch[1].trim() : "",
      permission: m.access_permission || "READ_MASKED",
      justification: m.justification || ""
    });
    setDrawerOpen(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const mid = editingId || nextId(matrix, 'matrix_id', 'ACC-');
    const ok = await confirmAction({
      title: editingId ? `Update Access Rule ${mid}?` : `Add Access Rule ${mid}?`,
      message: `Save RBAC rule for "${newAccess.role}" (${newAccess.permission})?`,
      confirmLabel: editingId ? "Save Changes" : "Add Rule",
      variant: "primary"
    });
    if (!ok) return;
    const dataEl = newAccess.appId ? `${newAccess.element} [App: ${newAccess.appId}]` : newAccess.element;
    await fetch(`${API_BASE}/dpdp/ropa/access-matrix`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
        entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
        company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01",
        matrix_id: mid,
        role_name: newAccess.role,
        data_element: dataEl,
        access_permission: newAccess.permission,
        justification: newAccess.justification
      })
    });
    addToast(`Access Rule ${mid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (mid) => {
    const ok = await confirmAction({
      title: `Delete Access Rule ${mid}?`,
      message: "This will remove the RBAC access rule.",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/access-matrix/${mid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Access Rule ${mid} deleted`, "info");
    load();
  };

  const scopedScope = (row) =>
    (scopeEntity === "ALL" || (row.entity_id || "ENT-01") === scopeEntity) &&
    (scopeCompany === "ALL" || (row.company_id || "CMP-01") === scopeCompany);

  const filtered = matrix
    .filter(scopedScope)
    .filter(m => !search.trim() || m.role_name?.toLowerCase().includes(search.toLowerCase()) || m.data_element?.toLowerCase().includes(search.toLowerCase()) || m.matrix_id?.toLowerCase().includes(search.toLowerCase()));

  const syncedGroupsMap = new Map();
  lineage.filter(scopedScope).forEach((l) => {
    const cat = piiFields.find((c) => c.item_id === l.item_id);
    const dep = departments.find((d) => d.department_id === l.to_dept_id);
    const crud = [
      l.can_create ? "Add" : null,
      l.can_read ? "View" : null,
      l.can_update ? "Edit" : null,
      l.can_delete ? "Delete" : null
    ].filter(Boolean).join(" / ") || "View Only";
    const role = l.responsible_role || dep?.department_head_name || "Department Owner";
    const dept = dep ? `${dep.department_id} ${dep.department_name}` : l.to_dept_id;
    const masking = l.masking_level || "MASKED";
    const element = cat ? `${cat.item_id} — ${cleanPiiName(cat.data_element_name)}` : l.item_id;
    const key = `${role}::${dept}::${masking}::${crud}`;
    if (!syncedGroupsMap.has(key)) {
      syncedGroupsMap.set(key, { id: key, role, dept, masking, crud, elements: [] });
    }
    const grp = syncedGroupsMap.get(key);
    if (element && !grp.elements.includes(element)) grp.elements.push(element);
  });

  const syncedFromLineage = Array.from(syncedGroupsMap.values()).filter(
    (s) =>
      !search.trim() ||
      s.role.toLowerCase().includes(search.toLowerCase()) ||
      s.dept.toLowerCase().includes(search.toLowerCase()) ||
      s.elements.some((el) => el.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Roles &amp; Access Matrix (RBAC)</h3>
          <p className="text-[12.5px] text-ink-muted">Auto-synced with Step 2 Cross-Dept Lineage roles, plus granular least-privilege safeguards (Sec 8(5)).</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex bg-subtle/70 p-0.5 rounded border border-hairline text-[12px]">
            {[
              { id: "all", label: "All" },
              { id: "custom", label: `RBAC Rules (${filtered.length})` },
              { id: "synced", label: `From Lineage (${syncedFromLineage.length})` }
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setViewMode(t.id)}
                className={`px-2.5 py-1 rounded-sm font-medium transition-colors ${viewMode === t.id ? "bg-surface text-ink-primary shadow-sm" : "text-ink-muted hover:text-ink-primary"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search roles or PII..." className="h-8 pl-8 pr-3 w-48 rounded bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand" />
          </div>
          <Button size="sm" onClick={openCreate}><Plus className="w-3.5 h-3.5" />Add Role</Button>
        </div>
      </div>

      {(viewMode === "all" || viewMode === "custom") && (
        filtered.length === 0 ? (
          <EmptyState icon={Users} title="No custom access rules yet" description="Define role-based masking and least-privilege rules." actionLabel="+ Add Role" onAction={openCreate} />
        ) : (
          <div className="overflow-x-auto border border-hairline rounded bg-surface">
            <table className="w-full text-left text-[13.5px]">
              <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-3 px-4 font-semibold">Matrix ID</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Data Element &amp; App</th>
                  <th className="py-3 px-4 font-semibold">Permission</th>
                  <th className="py-3 px-4 font-semibold">Justification</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filtered.map(m => {
                  const rawEl = String(m.data_element || "");
                  const appMatch = rawEl.match(/\[App:\s*([^\]]+)\]/);
                  const cleanEl = rawEl.replace(/\s*\[App:\s*[^\]]+\]\s*$/, "").trim();
                  return (
                  <tr key={m.matrix_id} className="hover:bg-hover/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{m.matrix_id}</td>
                    <td className="py-3 px-4 font-medium text-ink-primary">{m.role_name}</td>
                    <td className="py-3 px-4 text-ink-secondary">
                      <div>{cleanEl}</div>
                      {appMatch && <Badge variant="accent">{appMatch[1]}</Badge>}
                    </td>
                    <td className="py-3 px-4"><Badge variant={m.access_permission === "READ_UNMASKED" ? "success" : "warning"}>{m.access_permission}</Badge></td>
                    <td className="py-3 px-4 text-ink-muted text-[12.5px] max-w-xs truncate">{m.justification || "—"}</td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => startEdit(m)} aria-label="Edit" className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => handleDelete(m.matrix_id)} aria-label="Delete" className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {(viewMode === "all" || viewMode === "synced") && syncedFromLineage.length > 0 && (
        <div className="space-y-2 pt-2">
          <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-primary">
            <Link2 className="w-3.5 h-3.5 text-brand" />
            Synced Department &amp; Owner Access (from Step 2 Cross-Dept Lineage)
          </div>
          <div className="overflow-x-auto border border-hairline rounded bg-surface">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-subtle/70 text-[11px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Owner / Role</th>
                  <th className="py-2.5 px-4 font-semibold">Department</th>
                  <th className="py-2.5 px-4 font-semibold">PII Field</th>
                  <th className="py-2.5 px-4 font-semibold">Visibility</th>
                  <th className="py-2.5 px-4 font-semibold">CRUD Rights</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {syncedFromLineage.map((s) => {
                  const isOpen = Boolean(expandedSynced[s.id]);
                  const showToggle = s.elements.length > 2;
                  const visibleEls = showToggle && !isOpen ? s.elements.slice(0, 2) : s.elements;
                  return (
                    <tr key={s.id} className="hover:bg-hover/60 transition-colors align-top">
                      <td className="py-2.5 px-4 font-medium text-ink-primary whitespace-nowrap">{s.role}</td>
                      <td className="py-2.5 px-4 text-ink-secondary whitespace-nowrap">{s.dept}</td>
                      <td className="py-2.5 px-4 text-ink-secondary">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {visibleEls.map((el) => (
                            <Badge key={el} variant="neutral">{el}</Badge>
                          ))}
                          {showToggle && (
                            <button
                              type="button"
                              onClick={() => setExpandedSynced((prev) => ({ ...prev, [s.id]: !prev[s.id] }))}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[11px] font-medium bg-subtle border border-hairline text-ink-primary hover:bg-hover transition-colors"
                            >
                              {isOpen ? "Hide" : `+${s.elements.length - 2} more (${s.elements.length} total)`}
                              {isOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap"><Badge variant={s.masking === "UNMASKED" ? "success" : "warning"}>{s.masking}</Badge></td>
                      <td className="py-2.5 px-4 font-mono text-[11.5px] text-ink-secondary whitespace-nowrap">{s.crud}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingId ? `Edit Access Rule (${editingId})` : "Add Access Rule"} subtitle="Form 09 • Roles & Access">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Designation / Role *" required value={newAccess.role} onChange={e => setNewAccess({ ...newAccess, role: e.target.value })} placeholder="e.g. Class Teacher" />
          <Select label="Data Element (from Step 2 PII Fields) *" required value={newAccess.element} onChange={e => setNewAccess({ ...newAccess, element: e.target.value })}>
            {newAccess.element && !piiFields.some(f => `${f.item_id} — ${cleanPiiName(f.data_element_name)}` === newAccess.element) && (
              <option value={newAccess.element}>{newAccess.element}</option>
            )}
            {piiFields.map(f => {
              const label = `${f.item_id} — ${cleanPiiName(f.data_element_name)}`;
              return <option key={f.item_id} value={label}>{label}</option>;
            })}
          </Select>
          <Select label="Application / System (Optional)" value={newAccess.appId} onChange={e => setNewAccess({ ...newAccess, appId: e.target.value })}>
            <option value="">All Applications / General</option>
            {apps.map(a => (
              <option key={a.app_id} value={a.app_id}>{a.app_id} — {a.app_name}</option>
            ))}
          </Select>
          <Select label="Access Permission" value={newAccess.permission} onChange={e => setNewAccess({ ...newAccess, permission: e.target.value })}>
            {getMasterOptions("accessPermissions").map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </Select>
          <Input label="Business Justification" value={newAccess.justification} onChange={e => setNewAccess({ ...newAccess, justification: e.target.value })} placeholder="e.g. Identity verification" />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Add Rule"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

