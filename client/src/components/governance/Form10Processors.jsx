import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { useToast } from "../ui/Toast";
import { useConfirm } from "../ui/ConfirmDialog";
import Drawer from "../ui/Drawer";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";
import { Plus, Search, Pencil, Trash2, Database, AppWindow, HardDrive, FolderKanban, Users, Shield } from "lucide-react";

function parseVendorApps(raw = "") {
  const m = String(raw).match(/^(.*?)\s*\[Apps:\s*([^\]]+)\]\s*$/);
  if (m) {
    return {
      service: m[1].trim(),
      appIds: m[2].split(",").map((s) => s.trim()).filter((s) => s && s !== "None")
    };
  }
  return { service: raw || "", appIds: [] };
}

export default function Form10Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [procs, setProcs] = useState([]);
  const [apps, setApps] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newProc, setNewProc] = useState({ name: "", service: "", dpaSigned: true, country: "India", appIds: [] });

  const load = async () => {
    try {
      const [res, resApp] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/processor?tenant_id=${tenantId}`),
        fetch(`${API_BASE}/dpdp/ropa/application?tenant_id=${tenantId}`)
      ]);
      const j = await res.json();
      const ja = await resApp.json();
      if (j.success) setProcs(j.items || []);
      if (ja.success) setApps(ja.items || []);
    } catch (e) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewProc({ name: "", service: "", dpaSigned: true, country: "India", appIds: [] });
    setDrawerOpen(true);
  };

  const startEdit = (p) => {
    const parsed = parseVendorApps(p.service_provided);
    setEditingId(p.processor_id);
    setNewProc({ name: p.processor_name || "", service: parsed.service, dpaSigned: Boolean(p.dpa_signed), country: p.country_hosted || "India", appIds: parsed.appIds });
    setDrawerOpen(true);
  };

  const toggleApp = (aid) => {
    setNewProc((prev) => {
      const cur = prev.appIds || [];
      return { ...prev, appIds: cur.includes(aid) ? cur.filter((x) => x !== aid) : [...cur, aid] };
    });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const pid = editingId || nextId(procs, 'processor_id', 'PROC-');
    const ok = await confirmAction({
      title: editingId ? `Update Vendor ${pid}?` : `Add Vendor ${pid}?`,
      message: `Save external data processor "${newProc.name}"?`,
      confirmLabel: editingId ? "Save Changes" : "Add Vendor",
      variant: "primary"
    });
    if (!ok) return;
    const serviceWithApps = newProc.appIds?.length
      ? `${newProc.service.trim()} [Apps: ${newProc.appIds.join(", ")}]`
      : newProc.service.trim();
    await fetch(`${API_BASE}/dpdp/ropa/processor`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenant_id: tenantId,
          entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
          company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01", processor_id: pid, processor_name: newProc.name, service_provided: serviceWithApps, dpa_signed: newProc.dpaSigned, country_hosted: newProc.country })
    });
    addToast(`Processor ${pid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (pid) => {
    const ok = await confirmAction({
      title: `Delete Vendor ${pid}?`,
      message: "This will remove the external data processor record.",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/processor/${pid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Processor ${pid} deleted`, "info");
    load();
  };

  const filtered = procs.filter(p => (scopeEntity === "ALL" || (p.entity_id || "ENT-01") === scopeEntity) && (scopeCompany === "ALL" || (p.company_id || "CMP-01") === scopeCompany)).filter(p => !search.trim() || p.processor_name?.toLowerCase().includes(search.toLowerCase()) || p.service_provided?.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">External Vendors &amp; Data Processors (DPAs)</h3>
          <p className="text-[12.5px] text-ink-muted">Track third-party vendors, linked Applications, and Section 8(2) Data Processing Agreements.</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search vendors..." className="h-8 pl-8 pr-3 w-48 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand" />
          </div>
          <Button size="sm" onClick={openCreate}><Plus className="w-3.5 h-3.5" />Add Vendor</Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No external vendors yet" description="Register payment gateways, SMS providers, or cloud vendors." actionLabel="+ Add Vendor" onAction={openCreate} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-4 font-semibold">ID</th>
                <th className="py-3 px-4 font-semibold">Vendor Legal Name</th>
                <th className="py-3 px-4 font-semibold">Service &amp; Linked Apps</th>
                <th className="py-3 px-4 font-semibold">DPA (Sec 8(2))</th>
                <th className="py-3 px-4 font-semibold">Country</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map(p => {
                const parsed = parseVendorApps(p.service_provided);
                return (
                <tr key={p.processor_id} className="hover:bg-hover/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{p.processor_id}</td>
                  <td className="py-3 px-4 font-medium text-ink-primary">{p.processor_name}</td>
                  <td className="py-3 px-4 text-ink-secondary space-y-1">
                    <div>{parsed.service}</div>
                    {parsed.appIds.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {parsed.appIds.map((aid) => <Badge key={aid} variant="accent">{aid}</Badge>)}
                      </div>
                    )}
                  </td>
                  <td className="py-3 px-4"><Badge variant={p.dpa_signed ? "success" : "danger"}>{p.dpa_signed ? "Signed" : "Missing"}</Badge></td>
                  <td className="py-3 px-4 font-mono text-[12px] text-ink-secondary">{p.country_hosted}</td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => startEdit(p)} aria-label="Edit" className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => handleDelete(p.processor_id)} aria-label="Delete" className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingId ? `Edit Vendor (${editingId})` : "Add Data Processor"} subtitle="Form 10 • External Sharing">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Vendor Legal Entity *" required value={newProc.name} onChange={e => setNewProc({ ...newProc, name: e.target.value })} placeholder="e.g. Razorpay Software Pvt Ltd" />
          <Input label="Service Provided *" required value={newProc.service} onChange={e => setNewProc({ ...newProc, service: e.target.value })} placeholder="e.g. Fee Payment Gateway" />
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-secondary">Linked Applications (Form 03)</label>
            <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
              {apps.map((a) => (
                <label key={a.app_id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-hover px-1.5 py-1 rounded-sm">
                  <input type="checkbox" checked={(newProc.appIds || []).includes(a.app_id)} onChange={() => toggleApp(a.app_id)} className="accent-brand" />
                  <span className="font-mono text-brand">{a.app_id}</span>
                  <span className="truncate">{a.app_name}</span>
                </label>
              ))}
            </div>
          </div>
          <Select label="DPA Signed (Sec 8(2))" value={String(newProc.dpaSigned)} onChange={e => setNewProc({ ...newProc, dpaSigned: e.target.value === 'true' })}>
            <option value="true">YES (Active DPA Executed)</option>
            <option value="false">NO (Pending / Missing)</option>
          </Select>
          <Input label="Hosting Country" value={newProc.country} onChange={e => setNewProc({ ...newProc, country: e.target.value })} placeholder="e.g. India" />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Add Vendor"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

