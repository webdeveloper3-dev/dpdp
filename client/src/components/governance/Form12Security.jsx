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
import { Plus, Search, Pencil, Trash2, Database, AppWindow, HardDrive, FolderKanban, Users, Shield } from "lucide-react";

export default function Form12Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [safeguards, setSafeguards] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newSafe, setNewSafe] = useState({ title: "", type: "Technical Control", status: "IMPLEMENTED", frequency: "Continuous / Real-time" });

  const load = async () => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/ropa/security-safeguard?tenant_id=${tenantId}`);
      const j = await res.json();
      if (j.success) setSafeguards(j.items);
    } catch (e) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewSafe({ title: "", type: "Technical Control", status: "IMPLEMENTED", frequency: "Continuous / Real-time" });
    setDrawerOpen(true);
  };

  const startEdit = (s) => {
    setEditingId(s.safeguard_id);
    setNewSafe({ title: s.safeguard_title || "", type: s.control_type || "Technical Control", status: s.implementation_status || "IMPLEMENTED", frequency: s.audit_frequency || "Continuous / Real-time" });
    setDrawerOpen(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const sid = editingId || nextId(safeguards, 'safeguard_id', 'SAF-');
    const ok = await confirmAction({
      title: editingId ? `Update Safeguard ${sid}?` : `Add Safeguard ${sid}?`,
      message: `Save security safeguard "${newSafe.title}"?`,
      confirmLabel: editingId ? "Save Changes" : "Add Safeguard",
      variant: "primary"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/security-safeguard`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenant_id: tenantId,
          entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
          company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01", safeguard_id: sid, safeguard_title: newSafe.title, control_type: newSafe.type, implementation_status: newSafe.status, audit_frequency: newSafe.frequency })
    });
    addToast(`Safeguard ${sid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (sid) => {
    const ok = await confirmAction({
      title: `Delete Safeguard ${sid}?`,
      message: "This will remove the security control record.",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/security-safeguard/${sid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Safeguard ${sid} deleted`, "info");
    load();
  };

  const filtered = safeguards.filter(s => (scopeEntity === "ALL" || (s.entity_id || "ENT-01") === scopeEntity) && (scopeCompany === "ALL" || (s.company_id || "CMP-01") === scopeCompany)).filter(s => !search.trim() || s.safeguard_title?.toLowerCase().includes(search.toLowerCase()) || s.safeguard_id?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Security Safeguards (Sec 8(5))</h3>
          <p className="text-[12.5px] text-ink-muted">Technical, organizational, and physical security controls protecting personal data.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search safeguards..." className="h-8 pl-8 pr-3 w-48 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand" />
          </div>
          <Button size="sm" onClick={openCreate}><Plus className="w-3.5 h-3.5" />Add Safeguard</Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Shield} title="No security safeguards yet" description="Document locks, encryption, and access audits." actionLabel="+ Add Safeguard" onAction={openCreate} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-4 font-semibold">ID</th>
                <th className="py-3 px-4 font-semibold">Safeguard Title</th>
                <th className="py-3 px-4 font-semibold">Control Type</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold">Audit Frequency</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map(s => (
                <tr key={s.safeguard_id} className="hover:bg-hover/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{s.safeguard_id}</td>
                  <td className="py-3 px-4 font-medium text-ink-primary">{s.safeguard_title}</td>
                  <td className="py-3 px-4 text-ink-secondary">{s.control_type}</td>
                  <td className="py-3 px-4"><Badge variant="success">{s.implementation_status}</Badge></td>
                  <td className="py-3 px-4 font-mono text-[12px] text-ink-muted">{s.audit_frequency}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => startEdit(s)} aria-label="Edit" className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => handleDelete(s.safeguard_id)} aria-label="Delete" className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingId ? `Edit Safeguard (${editingId})` : "Register Security Safeguard"} subtitle="Form 12 • Security Safeguards">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Safeguard Title *" required value={newSafe.title} onChange={e => setNewSafe({ ...newSafe, title: e.target.value })} placeholder="e.g. Locked Admission Cupboard" />
          <Select label="Control Type" value={newSafe.type} onChange={e => setNewSafe({ ...newSafe, type: e.target.value })}>
            {getMasterOptions("controlTypes").map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </Select>
          <Select label="Status" value={newSafe.status} onChange={e => setNewSafe({ ...newSafe, status: e.target.value })}>
            <option value="IMPLEMENTED">IMPLEMENTED (Active)</option>
            <option value="IN_PROGRESS">IN_PROGRESS</option>
            <option value="PLANNED">PLANNED</option>
          </Select>
          <Input label="Audit Cadence" value={newSafe.frequency} onChange={e => setNewSafe({ ...newSafe, frequency: e.target.value })} placeholder="e.g. Quarterly" />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Register Safeguard"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

