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

export default function Form02Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const [catalog, setCatalog] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newElement, setNewElement] = useState({ itemId: "", name: "", risk: "HIGH", format: "ENCRYPTED_TEXT", procId: "PRO-01" });

  const load = async () => {
    try {
      const [resCat, resProc] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/catalog?tenant_id=${tenantId}`),
        fetch(`${API_BASE}/dpdp/ropa/process?tenant_id=${tenantId}`)
      ]);
      const jsonCat = await resCat.json();
      const jsonProc = await resProc.json();
      if (jsonCat.success) setCatalog(jsonCat.items);
      if (jsonProc.success) setProcesses(jsonProc.items);
    } catch (e) {}
  };

  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewElement({ itemId: "", name: "", risk: "HIGH", format: "ENCRYPTED_TEXT", procId: processes[0]?.process_id || "PRO-01" });
    setDrawerOpen(true);
  };

  const startEdit = (item) => {
    setEditingId(item.item_id);
    setNewElement({
      itemId: item.item_id,
      name: item.data_element_name,
      risk: item.classification_level,
      format: item.storage_format,
      procId: item.process_id || "PRO-01"
    });
    setDrawerOpen(true);
  };

  const handleAddOrUpdate = async (e) => {
    e.preventDefault();
    const nextNum = catalog.reduce((max, item) => {
      const m = String(item.item_id || "").match(/CAT-(\d+)/);
      return m ? Math.max(max, parseInt(m[1], 10)) : max;
    }, 0) + 1;
    const cid = (editingId || newElement.itemId.trim() || ("CAT-" + nextNum.toString().padStart(2, '0'))).toUpperCase();

    await fetch(`${API_BASE}/dpdp/ropa/catalog`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
        item_id: cid,
        process_id: newElement.procId,
        data_element_name: newElement.name,
        classification_level: newElement.risk,
        storage_format: newElement.format,
        has_blind_index: newElement.risk === 'CRITICAL' || newElement.risk === 'HIGH'
      })
    });
    addToast(`PII Field ${cid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (itemId) => {
    if (!confirm(`Delete PII Element ${itemId}?`)) return;
    await fetch(`${API_BASE}/dpdp/ropa/catalog/${itemId}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`PII Field ${itemId} deleted`, "info");
    load();
  };

  const scopedProcesses = processes.filter(p =>
    (scopeEntity === "ALL" || p.entity_id === scopeEntity) &&
    (scopeCompany === "ALL" || p.company_id === scopeCompany)
  );
  const scopedProcIds = new Set(scopedProcesses.map(p => p.process_id));

  const filtered = catalog
    .filter(c => (scopeEntity === "ALL" && scopeCompany === "ALL") || scopedProcIds.has(c.process_id))
    .filter(c =>
      !search.trim() ||
      c.data_element_name?.toLowerCase().includes(search.toLowerCase()) ||
      c.item_id?.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Personal Data (PII) Inventory</h3>
          <p className="text-[12.5px] text-ink-muted">Catalog personal data fields, link to a Process, and assign risk ratings.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search PII fields..."
              className="h-8 pl-8 pr-3 w-48 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add PII Field
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Database} title="No PII fields found" description="Add personal data elements like Aadhaar, Phone, or Email." actionLabel="+ Add PII Field" onAction={openCreate} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-4 font-semibold">Field ID</th>
                <th className="py-3 px-4 font-semibold">Process</th>
                <th className="py-3 px-4 font-semibold">Data Element</th>
                <th className="py-3 px-4 font-semibold">Risk</th>
                <th className="py-3 px-4 font-semibold">Storage Control</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map(c => (
                <tr key={c.item_id} className="hover:bg-hover/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{c.item_id}</td>
                  <td className="py-3 px-4 font-mono text-[12px] text-ink-secondary">{c.process_id || "PRO-01"}</td>
                  <td className="py-3 px-4 font-medium text-ink-primary">{c.data_element_name}</td>
                  <td className="py-3 px-4">
                    <Badge variant={c.classification_level === 'CRITICAL' ? 'danger' : c.classification_level === 'HIGH' ? 'warning' : 'accent'}>
                      {c.classification_level}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 font-mono text-[12px] text-ink-secondary">{c.storage_format}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => startEdit(c)} aria-label="Edit" className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleDelete(c.item_id)} aria-label="Delete" className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingId ? `Edit PII Field (${editingId})` : "Add PII Field"} subtitle="Form 02 • Personal Data Catalog">
        <form onSubmit={handleAddOrUpdate} className="space-y-4">
          <Input label="Field ID (Optional)" value={newElement.itemId} onChange={e => setNewElement({ ...newElement, itemId: e.target.value })} disabled={!!editingId} placeholder="Auto (e.g. CAT-02)" />
          <Select label="Linked Process (PRO)" value={newElement.procId} onChange={e => setNewElement({ ...newElement, procId: e.target.value })}>
            {newElement.procId && !processes.some(p => p.process_id === newElement.procId) && (
              <option value={newElement.procId}>{newElement.procId} (Current)</option>
            )}
            {scopedProcesses.map(p => (
              <option key={p.process_id} value={p.process_id}>{p.process_id} — {p.process_name}</option>
            ))}
          </Select>
          <Input label="Data Element Name *" required value={newElement.name} onChange={e => setNewElement({ ...newElement, name: e.target.value })} placeholder="e.g. Biometric Fingerprint" />
          <Select label="Sensitivity / Risk Rating" value={newElement.risk} onChange={e => setNewElement({ ...newElement, risk: e.target.value })}>
            {getMasterOptions("riskLevels").map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </Select>
          <Select label="Storage Control" value={newElement.format} onChange={e => setNewElement({ ...newElement, format: e.target.value })}>
            {getMasterOptions("storageControls").map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </Select>
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Add PII Field"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

