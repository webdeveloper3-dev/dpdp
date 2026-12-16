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

export default function Form11Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [tpd, setTpd] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newTpd, setNewTpd] = useState({ principal: "USR-01", name: "", relation: "Spouse", phone: "" });

  const load = async () => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/ropa/third-party?tenant_id=${tenantId}`);
      const j = await res.json();
      if (j.success) setTpd(j.items);
    } catch (e) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewTpd({ principal: "USR-01", name: "", relation: "Spouse", phone: "" });
    setDrawerOpen(true);
  };

  const startEdit = (t) => {
    setEditingId(t.third_party_id);
    setNewTpd({ principal: t.principal_id || "USR-01", name: t.nominee_name || "", relation: t.relationship || "Spouse", phone: t.contact_phone || "" });
    setDrawerOpen(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const tid = editingId || nextId(tpd, 'third_party_id', 'TPD-');
    await fetch(`${API_BASE}/dpdp/ropa/third-party`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenant_id: tenantId,
          entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
          company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01", third_party_id: tid, principal_id: newTpd.principal, nominee_name: newTpd.name, relationship: newTpd.relation, contact_phone: newTpd.phone })
    });
    addToast(`Nominee ${tid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (tid) => {
    const ok = await confirmAction({
      title: `Delete Nominee Record ${tid}?`,
      message: "This will remove the Section 14 nominee record.",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/third-party/${tid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Nominee ${tid} deleted`, "info");
    load();
  };

  const filtered = tpd.filter(t => (scopeEntity === "ALL" || (t.entity_id || "ENT-01") === scopeEntity) && (scopeCompany === "ALL" || (t.company_id || "CMP-01") === scopeCompany)).filter(t => !search.trim() || t.nominee_name?.toLowerCase().includes(search.toLowerCase()) || t.principal_id?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Third-Party &amp; Nominee Register (Sec 14)</h3>
          <p className="text-[12.5px] text-ink-muted">Live emergency contacts, guardians, and nominees submitted by Data Principals via <strong>Consent Management Portal → User Privacy Center</strong>.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search nominees..." className="h-8 pl-8 pr-3 w-48 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand" />
          </div>
          <Button size="sm" onClick={openCreate}><Plus className="w-3.5 h-3.5" />Add Nominee</Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No third-party records" description="Register emergency contacts, parents, or legal nominees." actionLabel="+ Add Nominee" onAction={openCreate} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-4 font-semibold">ID</th>
                <th className="py-3 px-4 font-semibold">Supplied By</th>
                <th className="py-3 px-4 font-semibold">Nominee Name</th>
                <th className="py-3 px-4 font-semibold">Relationship</th>
                <th className="py-3 px-4 font-semibold">Phone</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map(t => (
                <tr key={t.third_party_id} className="hover:bg-hover/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{t.third_party_id}</td>
                  <td className="py-3 px-4 font-mono text-[12px] text-ink-secondary">{t.principal_id}</td>
                  <td className="py-3 px-4 font-medium text-ink-primary">{t.nominee_name}</td>
                  <td className="py-3 px-4 text-ink-secondary">{t.relationship}</td>
                  <td className="py-3 px-4 font-mono text-[12px] text-ink-muted">{t.contact_phone}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => startEdit(t)} aria-label="Edit" className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => handleDelete(t.third_party_id)} aria-label="Delete" className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingId ? `Edit Nominee (${editingId})` : "Register Nominee"} subtitle="Form 11 • Third-Party Data">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Supplied By (Principal ID) *" required value={newTpd.principal} onChange={e => setNewTpd({ ...newTpd, principal: e.target.value })} placeholder="e.g. USR-01" />
          <Input label="Nominee / Individual Name *" required value={newTpd.name} onChange={e => setNewTpd({ ...newTpd, name: e.target.value })} placeholder="Full Legal Name" />
          <Select label="Relationship" value={newTpd.relation} onChange={e => setNewTpd({ ...newTpd, relation: e.target.value })}>
            {getMasterOptions("relationships").map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </Select>
          <Input label="Contact Phone" value={newTpd.phone} onChange={e => setNewTpd({ ...newTpd, phone: e.target.value })} placeholder="+91 98XXX XXXXX" />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Register Nominee"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

