import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { getMasterOptions } from "../../utils/masterStore";
import { useToast } from "../ui/Toast";
import Drawer from "../ui/Drawer";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";
import { Plus, Search, Pencil, Trash2, Database, AppWindow, HardDrive, FolderKanban, Users, Shield } from "lucide-react";

export default function Form09Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const [matrix, setMatrix] = useState([]);
  const [piiFields, setPiiFields] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newAccess, setNewAccess] = useState({ role: "", element: "Aadhaar Number", permission: "READ_MASKED", justification: "" });

  const load = async () => {
    try {
      const [res, resCat] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/access-matrix?tenant_id=${tenantId}`),
        fetch(`${API_BASE}/dpdp/ropa/catalog?tenant_id=${tenantId}`)
      ]);
      const j = await res.json();
      const jc = await resCat.json();
      if (j.success) setMatrix(j.items);
      if (jc.success) setPiiFields(jc.items);
    } catch (e) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewAccess({ role: "", element: piiFields[0]?.data_element_name || "Aadhaar Number", permission: "READ_MASKED", justification: "" });
    setDrawerOpen(true);
  };

  const startEdit = (m) => {
    setEditingId(m.matrix_id);
    setNewAccess({ role: m.role_name || "", element: m.data_element || "Aadhaar Number", permission: m.access_permission || "READ_MASKED", justification: m.justification || "" });
    setDrawerOpen(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const mid = editingId || nextId(matrix, 'matrix_id', 'ACC-');
    await fetch(`${API_BASE}/dpdp/ropa/access-matrix`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenant_id: tenantId,
          entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
          company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01", matrix_id: mid, role_name: newAccess.role, data_element: newAccess.element, access_permission: newAccess.permission, justification: newAccess.justification })
    });
    addToast(`Access Rule ${mid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (mid) => {
    if (!confirm(`Delete Access Rule ${mid}?`)) return;
    await fetch(`${API_BASE}/dpdp/ropa/access-matrix/${mid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Access Rule ${mid} deleted`, "info");
    load();
  };

  const filtered = matrix.filter(m => (scopeEntity === "ALL" || (m.entity_id || "ENT-01") === scopeEntity) && (scopeCompany === "ALL" || (m.company_id || "CMP-01") === scopeCompany)).filter(m => !search.trim() || m.role_name?.toLowerCase().includes(search.toLowerCase()) || m.data_element?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Roles &amp; Access Matrix (RBAC)</h3>
          <p className="text-[12.5px] text-ink-muted">Define which staff roles can view or edit sensitive personal data.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search roles..." className="h-8 pl-8 pr-3 w-48 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand" />
          </div>
          <Button size="sm" onClick={openCreate}><Plus className="w-3.5 h-3.5" />Add Role</Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No access rules yet" description="Define role-based masking and least-privilege rules." actionLabel="+ Add Role" onAction={openCreate} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-4 font-semibold">Matrix ID</th>
                <th className="py-3 px-4 font-semibold">Role</th>
                <th className="py-3 px-4 font-semibold">Data Element</th>
                <th className="py-3 px-4 font-semibold">Permission</th>
                <th className="py-3 px-4 font-semibold">Justification</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map(m => (
                <tr key={m.matrix_id} className="hover:bg-hover/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{m.matrix_id}</td>
                  <td className="py-3 px-4 font-medium text-ink-primary">{m.role_name}</td>
                  <td className="py-3 px-4 text-ink-secondary">{m.data_element}</td>
                  <td className="py-3 px-4"><Badge variant="warning">{m.access_permission}</Badge></td>
                  <td className="py-3 px-4 text-ink-muted text-[12.5px] max-w-xs truncate">{m.justification || "—"}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => startEdit(m)} aria-label="Edit" className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => handleDelete(m.matrix_id)} aria-label="Delete" className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingId ? `Edit Access Rule (${editingId})` : "Add Access Rule"} subtitle="Form 09 • Roles & Access">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Designation / Role *" required value={newAccess.role} onChange={e => setNewAccess({ ...newAccess, role: e.target.value })} placeholder="e.g. Class Teacher" />
          <Select label="Data Element (from Step 2 PII Fields) *" required value={newAccess.element} onChange={e => setNewAccess({ ...newAccess, element: e.target.value })}>
            {newAccess.element && !piiFields.some(f => f.data_element_name === newAccess.element) && (
              <option value={newAccess.element}>{newAccess.element} (Current)</option>
            )}
            {piiFields.map(f => (
              <option key={f.item_id} value={f.data_element_name}>{f.item_id} — {f.data_element_name}</option>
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

