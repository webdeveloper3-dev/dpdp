import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { useToast } from "../ui/Toast";
import Drawer from "../ui/Drawer";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";
import { Plus, Search, Pencil, Trash2, Database, AppWindow, HardDrive, FolderKanban, Users, Shield } from "lucide-react";

export default function Form06Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const [cats, setCats] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newCat, setNewCat] = useState({ name: "", isMinor: false, safeguards: false });

  const load = async () => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/ropa/principal-category?tenant_id=${tenantId}`);
      const j = await res.json();
      if (j.success) setCats(j.items);
    } catch (e) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewCat({ name: "", isMinor: false, safeguards: false });
    setDrawerOpen(true);
  };

  const startEdit = (c) => {
    setEditingId(c.category_id);
    setNewCat({
      name: c.category_name || "",
      isMinor: Boolean(c.is_minor_category),
      safeguards: Boolean(c.special_safeguards_required)
    });
    setDrawerOpen(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const cid = editingId || nextId(cats, 'category_id', 'DPR-');
    await fetch(`${API_BASE}/dpdp/ropa/principal-category`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
          entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
          company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01",
        category_id: cid,
        category_name: newCat.name,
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
    if (!confirm(`Delete Category ${cid}?`)) return;
    await fetch(`${API_BASE}/dpdp/ropa/principal-category/${cid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Category ${cid} deleted`, "info");
    load();
  };

  const filtered = cats.filter(c => (scopeEntity === "ALL" || (c.entity_id || "ENT-01") === scopeEntity) && (scopeCompany === "ALL" || (c.company_id || "CMP-01") === scopeCompany)).filter(c =>
    !search.trim() ||
    c.category_name?.toLowerCase().includes(search.toLowerCase()) ||
    c.category_id?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Data Principal Categories</h3>
          <p className="text-[12.5px] text-ink-muted">Group individuals whose data you process, with Section 9 safeguards for Minors (&lt;18).</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search categories..."
              className="h-8 pl-8 pr-3 w-48 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add Category
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={Users} title="No user groups registered" description="Add categories like Employees, Students (<18), or Parents." actionLabel="+ Add Category" onAction={openCreate} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-4 font-semibold">Category ID</th>
                <th className="py-3 px-4 font-semibold">Category Name</th>
                <th className="py-3 px-4 font-semibold">Minor (&lt;18)</th>
                <th className="py-3 px-4 font-semibold">Statutory Safeguards</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map(c => (
                <tr key={c.category_id} className="hover:bg-hover/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{c.category_id}</td>
                  <td className="py-3 px-4 font-medium text-ink-primary">{c.category_name}</td>
                  <td className="py-3 px-4">
                    <Badge variant={c.is_minor_category ? "danger" : "neutral"}>
                      {c.is_minor_category ? "YES (<18)" : "NO"}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Badge variant={c.special_safeguards_required ? "warning" : "neutral"}>
                      {c.special_safeguards_required ? "Section 9 VPC & Blocker" : "Standard"}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button type="button" onClick={() => startEdit(c)} aria-label="Edit" className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors">
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button type="button" onClick={() => handleDelete(c.category_id)} aria-label="Delete" className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors">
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

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingId ? `Edit Category (${editingId})` : "Register User Category"} subtitle="Form 06 • Data Principal Categories">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Category Name *" required value={newCat.name} onChange={e => setNewCat({ ...newCat, name: e.target.value })} placeholder="e.g. School Students (<18)" />
          <Select label="Minor Category (<18)" value={String(newCat.isMinor)} onChange={e => setNewCat({ ...newCat, isMinor: e.target.value === 'true', safeguards: e.target.value === 'true' })}>
            <option value="false">NO (Adult Data Principals)</option>
            <option value="true">YES (Minors Under 18 Years)</option>
          </Select>
          <Select label="Section 9 Protections" value={String(newCat.safeguards)} onChange={e => setNewCat({ ...newCat, safeguards: e.target.value === 'true' })}>
            <option value="true">Active (VPC &amp; Tracking Blocker)</option>
            <option value="false">Standard Processing</option>
          </Select>
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Register Category"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

