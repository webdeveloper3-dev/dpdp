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
import { Plus, Search, Pencil, Trash2, HardDrive } from "lucide-react";

function parseLocationMeta(raw = "") {
  const m = String(raw).match(/^(.*?)\s*\[App:\s*([^|]+)\s*\|\s*Host:\s*([^\]]+)\]\s*$/);
  if (m) {
    return {
      location: m[1].trim(),
      appIds: m[2].split(",").map((s) => s.trim()).filter((s) => s && s !== "General"),
      hostVendors: m[3].split(",").map((s) => s.trim()).filter(Boolean)
    };
  }
  return { location: raw, appIds: [], hostVendors: [] };
}

export default function Form04Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [storage, setStorage] = useState([]);
  const [apps, setApps] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newStorage, setNewStorage] = useState({
    name: "",
    type: "Cloud Object Store (S3)",
    location: "Mumbai (MilesWeb India)",
    encryption: "AES-256-GCM",
    appIds: [],
    hostVendors: ["In-House / On-Premise"]
  });

  const load = async () => {
    try {
      const [resSto, resApp, resProc] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/storage?tenant_id=${tenantId}`),
        fetch(`${API_BASE}/dpdp/ropa/application?tenant_id=${tenantId}`),
        fetch(`${API_BASE}/dpdp/ropa/processor?tenant_id=${tenantId}`)
      ]);
      const [jSto, jApp, jProc] = await Promise.all([resSto.json(), resApp.json(), resProc.json()]);
      if (jSto.success) setStorage(jSto.items || []);
      if (jApp.success) setApps(jApp.items || []);
      if (jProc.success) setVendors(jProc.items || []);
    } catch (_) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewStorage({
      name: "",
      type: getMasterOptions("storageMediums")[0]?.value || "Cloud Object Store (S3)",
      location: "Mumbai (MilesWeb India)",
      encryption: getMasterOptions("encryptionMethods")[0]?.value || "AES-256-GCM",
      appIds: apps[0]?.app_id ? [apps[0].app_id] : [],
      hostVendors: ["In-House / On-Premise"]
    });
    setDrawerOpen(true);
  };

  const startEdit = (s) => {
    const meta = parseLocationMeta(s.geographic_location);
    setEditingId(s.storage_id);
    setNewStorage({
      name: s.storage_name || "",
      type: s.storage_type || "Cloud Object Store (S3)",
      location: meta.location || "",
      encryption: s.encryption_at_rest || "AES-256-GCM",
      appIds: meta.appIds,
      hostVendors: meta.hostVendors.length > 0 ? meta.hostVendors : ["In-House / On-Premise"]
    });
    setDrawerOpen(true);
  };

  const toggleArr = (key, val) => {
    setNewStorage((prev) => {
      const cur = prev[key] || [];
      const next = cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val];
      return { ...prev, [key]: next };
    });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const sid = editingId || nextId(storage, "storage_id", "STO-");
    const ok = await confirmAction({
      title: editingId ? `Update Storage ${sid}?` : `Add Storage ${sid}?`,
      message: `Save storage location "${newStorage.name}" (${newStorage.type})?`,
      confirmLabel: editingId ? "Save Changes" : "Add Storage",
      variant: "primary"
    });
    if (!ok) return;
    const appPart = newStorage.appIds.length > 0 ? newStorage.appIds.join(", ") : "General";
    const hostPart = newStorage.hostVendors.length > 0 ? newStorage.hostVendors.join(", ") : "In-House / On-Premise";
    const formattedLoc = `${newStorage.location.trim()} [App: ${appPart} | Host: ${hostPart}]`;

    await fetch(`${API_BASE}/dpdp/ropa/storage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
        entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
        company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01",
        storage_id: sid,
        storage_name: newStorage.name,
        storage_type: newStorage.type,
        geographic_location: formattedLoc,
        encryption_at_rest: newStorage.encryption
      })
    });
    addToast(`Storage ${sid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (sid) => {
    const ok = await confirmAction({
      title: `Delete Storage Location ${sid}?`,
      message: "This will remove the storage location from your RoPA register.",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/storage/${sid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Storage ${sid} deleted`, "info");
    load();
  };

  const filtered = storage
    .filter(
      (s) =>
        (scopeEntity === "ALL" || (s.entity_id || "ENT-01") === scopeEntity) &&
        (scopeCompany === "ALL" || (s.company_id || "CMP-01") === scopeCompany)
    )
    .filter(
      (s) =>
        !search.trim() ||
        s.storage_name?.toLowerCase().includes(search.toLowerCase()) ||
        s.storage_id?.toLowerCase().includes(search.toLowerCase())
    );

  const vendorChoices = [
    "In-House / On-Premise",
    ...vendors.map((v) => `${v.processor_id} — ${v.processor_name}`)
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Databases &amp; Storage Locations</h3>
          <p className="text-[12.5px] text-ink-muted">
            Track digital databases, S3 buckets, and physical record rooms linked to multiple Apps and Hosting Vendors.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search storage..."
              className="h-8 pl-8 pr-3 w-48 rounded-sm bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add Storage
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={HardDrive}
          title="No storage locations registered"
          description="Add your cloud databases, S3 buckets, or physical archives."
          actionLabel="+ Add Storage"
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-4 font-semibold">Storage ID</th>
                <th className="py-3 px-4 font-semibold">Storage Name</th>
                <th className="py-3 px-4 font-semibold">Apps &amp; Hosting Vendors</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Location</th>
                <th className="py-3 px-4 font-semibold">Encryption</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((s) => {
                const meta = parseLocationMeta(s.geographic_location);
                return (
                  <tr key={s.storage_id} className="hover:bg-hover/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{s.storage_id}</td>
                    <td className="py-3 px-4 font-medium text-ink-primary">{s.storage_name}</td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {meta.appIds.map((id) => (
                          <Badge key={id} variant="accent">{id}</Badge>
                        ))}
                        {meta.hostVendors.map((v, i) => (
                          <Badge key={i} variant={v.includes("In-House") ? "neutral" : "accent"}>{v}</Badge>
                        ))}
                        {meta.appIds.length === 0 && meta.hostVendors.length === 0 && (
                          <span className="text-xs text-ink-muted">—</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-ink-secondary">{s.storage_type}</td>
                    <td className="py-3 px-4 text-ink-secondary">{meta.location}</td>
                    <td className="py-3 px-4">
                      <Badge variant="accent">{s.encryption_at_rest}</Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(s)}
                          aria-label="Edit"
                          className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(s.storage_id)}
                          aria-label="Delete"
                          className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                        >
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

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingId ? `Edit Storage (${editingId})` : "Register Storage Location"}
        subtitle="Form 04 • Storage & Locations"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <Input
            label="Storage Repository Name *"
            required
            value={newStorage.name}
            onChange={(e) => setNewStorage({ ...newStorage, name: e.target.value })}
            placeholder="e.g. SchoolAid Cloud MySQL Database"
          />
          <Select
            label="Storage Medium Type"
            value={newStorage.type}
            onChange={(e) => setNewStorage({ ...newStorage, type: e.target.value })}
          >
            {getMasterOptions("storageMediums").map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-secondary">
              Connected Applications (Select one or multiple)
            </label>
            <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
              {apps.map((a) => {
                const checked = newStorage.appIds.includes(a.app_id);
                return (
                  <label
                    key={a.app_id}
                    className={`flex items-center gap-2 px-2 py-1 rounded-sm text-xs cursor-pointer ${
                      checked ? "bg-brand/10 text-ink-primary font-medium" : "text-ink-secondary hover:bg-hover"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleArr("appIds", a.app_id)}
                      className="accent-brand"
                    />
                    <span className="font-mono text-brand">{a.app_id}</span>
                    <span className="truncate">{a.app_name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-secondary">
              Hosted / Managed By Vendors (Select one or multiple)
            </label>
            <div className="max-h-32 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
              {vendorChoices.map((label) => {
                const checked = newStorage.hostVendors.includes(label);
                return (
                  <label
                    key={label}
                    className={`flex items-center gap-2 px-2 py-1 rounded-sm text-xs cursor-pointer ${
                      checked ? "bg-brand/10 text-ink-primary font-medium" : "text-ink-secondary hover:bg-hover"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleArr("hostVendors", label)}
                      className="accent-brand"
                    />
                    <span className="truncate">{label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <Input
            label="Geographic Location"
            value={newStorage.location}
            onChange={(e) => setNewStorage({ ...newStorage, location: e.target.value })}
            placeholder="e.g. Mumbai (MilesWeb India)"
          />
          <Select
            label="Encryption at Rest"
            value={newStorage.encryption}
            onChange={(e) => setNewStorage({ ...newStorage, encryption: e.target.value })}
          >
            {getMasterOptions("encryptionMethods").map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingId ? "Save Changes" : "Register Storage"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
