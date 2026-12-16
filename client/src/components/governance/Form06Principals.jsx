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
import { Plus, Search, Pencil, Trash2, Users } from "lucide-react";

function parseGroupMeta(raw = "") {
  const m = String(raw).match(/^(.*?)\s*\[Procs:\s*([^|]*)\s*\|\s*Purposes:\s*([^\]]*)\]\s*$/);
  if (m) {
    const split = (s) => s.split(",").map((x) => x.trim()).filter((x) => x && x !== "None");
    return { name: m[1].trim(), procIds: split(m[2]), purposeIds: split(m[3]) };
  }
  return { name: raw, procIds: [], purposeIds: [] };
}

export default function Form06Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [cats, setCats] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [purposes, setPurposes] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newCat, setNewCat] = useState({ name: "", isMinor: false, safeguards: false, procIds: [], purposeIds: [] });

  const load = async () => {
    try {
      const q = `tenant_id=${encodeURIComponent(tenantId)}`;
      const [rPri, rPro, rPur] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/principal-category?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/process?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/purpose?${q}`).then((r) => r.json()).catch(() => ({}))
      ]);
      if (rPri.success) setCats(rPri.items || []);
      if (rPro.success) setProcesses(rPro.items || []);
      if (rPur.success) setPurposes(rPur.items || []);
    } catch (_) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewCat({ name: "", isMinor: false, safeguards: false, procIds: [], purposeIds: [] });
    setDrawerOpen(true);
  };

  const startEdit = (c) => {
    const meta = parseGroupMeta(c.category_name);
    setEditingId(c.category_id);
    setNewCat({
      name: meta.name || "",
      isMinor: Boolean(c.is_minor_category),
      safeguards: Boolean(c.special_safeguards_required),
      procIds: meta.procIds,
      purposeIds: meta.purposeIds
    });
    setDrawerOpen(true);
  };

  const toggleArr = (key, val) => {
    setNewCat((prev) => {
      const cur = prev[key] || [];
      return { ...prev, [key]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val] };
    });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const cid = editingId || nextId(cats, "category_id", "DPR-");
    const ok = await confirmAction({
      title: editingId ? `Update User Group ${cid}?` : `Add User Group ${cid}?`,
      message: `Save "${newCat.name}" to Data Principal Categories?`,
      confirmLabel: editingId ? "Save Changes" : "Add Group",
      variant: "primary"
    });
    if (!ok) return;
    const hasLinks = newCat.procIds.length || newCat.purposeIds.length;
    const formattedName = hasLinks
      ? `${newCat.name.trim()} [Procs: ${newCat.procIds.join(", ") || "None"} | Purposes: ${newCat.purposeIds.join(", ") || "None"}]`
      : newCat.name;

    await fetch(`${API_BASE}/dpdp/ropa/principal-category`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
        entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
        company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01",
        category_id: cid,
        category_name: formattedName,
        is_minor_category: newCat.isMinor,
        special_safeguards_required: newCat.safeguards
      })
    });
    addToast(`Category ${cid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (cid) => {
    const ok = await confirmAction({
      title: `Delete User Group ${cid}?`,
      message: "This will remove the Data Principal category.",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/principal-category/${cid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Category ${cid} deleted`, "info");
    load();
  };

  const filtered = cats
    .filter(
      (c) =>
        (scopeEntity === "ALL" || (c.entity_id || "ENT-01") === scopeEntity) &&
        (scopeCompany === "ALL" || (c.company_id || "CMP-01") === scopeCompany)
    )
    .filter(
      (c) =>
        !search.trim() ||
        c.category_name?.toLowerCase().includes(search.toLowerCase()) ||
        c.category_id?.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Data Principal Categories</h3>
          <p className="text-[12.5px] text-ink-muted">
            Group individuals whose data you process (with Section 9 safeguards for Minors &lt;18) and link to Processes &amp; Purposes.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search user groups..."
              className="h-8 pl-8 pr-3 w-48 rounded-sm bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add Group
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No user groups defined"
          description="Define groups like Students, Parents, Employees, or Visitors."
          actionLabel="+ Add Group"
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-4 font-semibold">Group ID</th>
                <th className="py-3 px-4 font-semibold">User Group</th>
                <th className="py-3 px-4 font-semibold">Linked Processes &amp; Purposes</th>
                <th className="py-3 px-4 font-semibold">Under-18 (Sec 9)</th>
                <th className="py-3 px-4 font-semibold">VPC Safeguard</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((c) => {
                const meta = parseGroupMeta(c.category_name);
                return (
                  <tr key={c.category_id} className="hover:bg-hover/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-medium text-brand">{c.category_id}</td>
                    <td className="py-3 px-4 font-medium text-ink-primary">{meta.name}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {meta.procIds.map((id) => <Badge key={id} variant="accent">{id}</Badge>)}
                        {meta.purposeIds.map((id) => <Badge key={id} variant="neutral">{id}</Badge>)}
                        {!meta.procIds.length && !meta.purposeIds.length && (
                          <span className="text-xs text-ink-muted">Click Edit to link</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={c.is_minor_category ? "warning" : "neutral"}>
                        {c.is_minor_category ? "Minor (<18)" : "Adult"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={c.special_safeguards_required ? "accent" : "neutral"}>
                        {c.special_safeguards_required ? "Required" : "Standard"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => startEdit(c)} aria-label="Edit" className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDelete(c.category_id)} aria-label="Delete" className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors">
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
      )}

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingId ? `Edit Group (${editingId})` : "Add Data Principal Group"} subtitle="Form 06 • User Groups & Minors">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Category / Group Name *" required value={newCat.name} onChange={(e) => setNewCat({ ...newCat, name: e.target.value })} placeholder="e.g. School Students (<18)" />

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-secondary">Linked Processes (Form 01)</label>
            <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
              {processes.map((pr) => (
                <label key={pr.process_id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-hover px-1.5 py-1 rounded-sm">
                  <input type="checkbox" checked={newCat.procIds.includes(pr.process_id)} onChange={() => toggleArr("procIds", pr.process_id)} className="accent-brand" />
                  <span className="font-mono text-brand">{pr.process_id}</span>
                  <span className="truncate">{pr.process_name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-secondary">Linked Purposes (Form 07)</label>
            <div className="max-h-24 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
              {purposes.map((pu) => (
                <label key={pu.purpose_id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-hover px-1.5 py-1 rounded-sm">
                  <input type="checkbox" checked={newCat.purposeIds.includes(pu.purpose_id)} onChange={() => toggleArr("purposeIds", pu.purpose_id)} className="accent-brand" />
                  <span className="font-mono text-brand">{pu.purpose_id}</span>
                  <span className="truncate">{pu.purpose_code}</span>
                </label>
              ))}
            </div>
          </div>

          <Select label="Contains Minors (<18)? (Sec 9)" value={newCat.isMinor ? "true" : "false"} onChange={(e) => setNewCat({ ...newCat, isMinor: e.target.value === "true" })}>
            <option value="false">No (Adults 18+)</option>
            <option value="true">Yes (Under-18 Minors — VPC Required)</option>
          </Select>
          <Select label="Special Safeguards Required?" value={newCat.safeguards ? "true" : "false"} onChange={(e) => setNewCat({ ...newCat, safeguards: e.target.value === "true" })}>
            <option value="false">Standard Processing</option>
            <option value="true">Yes (Block Tracking / Behavioral Profiling)</option>
          </Select>
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Add Group"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
