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
import { Plus, Search, Pencil, Trash2, AppWindow } from "lucide-react";

function parseAppHosting(hostingRaw = "", vendorRaw = "") {
  const procM = String(hostingRaw).match(/\[Procs:\s*([^\]]+)\]/);
  const procIds = procM ? procM[1].split(",").map((s) => s.trim()).filter((s) => s && s !== "None") : [];
  const withoutProcs = String(hostingRaw).replace(/\s*\[Procs:\s*[^\]]+\]/g, "");
  const m = withoutProcs.match(/^(.*?)\s*\[ManagedBy:\s*([^\]]+)\]\s*$/);
  const hosting = m ? m[1].trim() : withoutProcs.trim();
  const rawVendors = (m ? m[2] : vendorRaw || "").trim();
  const vendors = rawVendors
    ? rawVendors.split(",").map((s) => s.trim()).filter(Boolean)
    : [];
  return { hosting, vendors, procIds };
}

export default function Form03Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [apps, setApps] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newApp, setNewApp] = useState({
    name: "",
    type: "Web Application",
    hosting: "MilesWeb India Cloud",
    residency: "India",
    selectedVendors: ["In-House / Internal"],
    procIds: []
  });

  const load = async () => {
    try {
      const [resApp, resProc, resPro] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/application?tenant_id=${tenantId}`),
        fetch(`${API_BASE}/dpdp/ropa/processor?tenant_id=${tenantId}`),
        fetch(`${API_BASE}/dpdp/ropa/process?tenant_id=${tenantId}`)
      ]);
      const jApp = await resApp.json();
      const jProc = await resProc.json();
      const jPro = await resPro.json();
      if (jApp.success) setApps(jApp.items || []);
      if (jProc.success) setVendors(jProc.items || []);
      if (jPro.success) setProcesses(jPro.items || []);
    } catch (_) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewApp({
      name: "",
      type: getMasterOptions("systemTypes")[0]?.value || "Web Application",
      hosting: "MilesWeb India Cloud",
      residency: "India",
      selectedVendors: ["In-House / Internal"],
      procIds: []
    });
    setDrawerOpen(true);
  };

  const startEdit = (a) => {
    const parsed = parseAppHosting(a.hosting_environment, a.vendor_legal_name);
    setEditingId(a.app_id);
    setNewApp({
      name: a.app_name || "",
      type: a.app_type || "Web Application",
      hosting: parsed.hosting || "",
      residency: a.data_residency_country || "India",
      selectedVendors: parsed.vendors.length > 0 ? parsed.vendors : ["In-House / Internal"],
      procIds: parsed.procIds
    });
    setDrawerOpen(true);
  };

  const toggleProc = (pid) => {
    setNewApp((prev) => {
      const cur = prev.procIds || [];
      return { ...prev, procIds: cur.includes(pid) ? cur.filter((x) => x !== pid) : [...cur, pid] };
    });
  };

  const toggleVendor = (label) => {
    setNewApp((prev) => {
      const exists = prev.selectedVendors.includes(label);
      const next = exists
        ? prev.selectedVendors.filter((v) => v !== label)
        : [...prev.selectedVendors, label];
      return { ...prev, selectedVendors: next };
    });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const aid = editingId || nextId(apps, "app_id", "APP-");
    const ok = await confirmAction({
      title: editingId ? `Update Application ${aid}?` : `Register Application ${aid}?`,
      message: `Save "${newApp.name}" (${newApp.type}) to Applications & Systems?`,
      confirmLabel: editingId ? "Save Changes" : "Register System",
      variant: "primary"
    });
    if (!ok) return;
    const procsTag = newApp.procIds?.length ? ` [Procs: ${newApp.procIds.join(", ")}]` : "";
    const hostingWithMeta = `${newApp.hosting.trim()}${procsTag}`;

    await fetch(`${API_BASE}/dpdp/ropa/application`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
        entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
        company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01",
        app_id: aid,
        app_name: newApp.name,
        app_type: newApp.type,
        hosting_environment: hostingWithMeta,
        data_residency_country: newApp.residency
      })
    });
    addToast(`Application ${aid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (aid) => {
    const ok = await confirmAction({
      title: `Delete Application ${aid}?`,
      message: "This will remove the application from your RoPA register.",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/application/${aid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Application ${aid} deleted`, "info");
    load();
  };

  const filtered = apps
    .filter(
      (a) =>
        (scopeEntity === "ALL" || (a.entity_id || "ENT-01") === scopeEntity) &&
        (scopeCompany === "ALL" || (a.company_id || "CMP-01") === scopeCompany)
    )
    .filter(
      (a) =>
        !search.trim() ||
        a.app_name?.toLowerCase().includes(search.toLowerCase()) ||
        a.app_id?.toLowerCase().includes(search.toLowerCase()) ||
        a.hosting_environment?.toLowerCase().includes(search.toLowerCase())
    );

  const vendorChoices = [
    "In-House / Internal",
    ...vendors.map((v) => `${v.processor_id} — ${v.processor_name}`)
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Applications &amp; Systems</h3>
          <p className="text-[12.5px] text-ink-muted">
            Document software apps, portals, and APIs, and link the Processes that use them. Linked Vendors sync automatically from Step 3.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search applications..."
              className="h-8 pl-8 pr-3 w-48 rounded-sm bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add System
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={AppWindow}
          title="No applications registered"
          description="Add web portals, mobile apps, or accounting software."
          actionLabel="+ Add System"
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-4 font-semibold">App ID</th>
                <th className="py-3 px-4 font-semibold">Application Name</th>
                <th className="py-3 px-4 font-semibold">Managed By / Vendors</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">Hosting</th>
                <th className="py-3 px-4 font-semibold">Residency</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((a) => {
                const parsed = parseAppHosting(a.hosting_environment, a.vendor_legal_name);
                const syncedVendors = vendors
                  .filter((v) => String(v.service_provided || "").includes(a.app_id))
                  .map((v) => `${v.processor_id} — ${v.processor_name}`);
                const list = syncedVendors.length > 0 ? syncedVendors : (parsed.vendors.length > 0 ? parsed.vendors : ["In-House / Internal"]);
                return (
                  <tr key={a.app_id} className="hover:bg-hover/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{a.app_id}</td>
                    <td className="py-3 px-4 font-medium text-ink-primary space-y-1">
                      <div>{a.app_name}</div>
                      {parsed.procIds.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {parsed.procIds.map((pid) => <Badge key={pid} variant="neutral">{pid}</Badge>)}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {list.map((v, i) => (
                          <Badge key={i} variant={v.includes("In-House") ? "neutral" : "accent"}>
                            {v}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-ink-secondary">{a.app_type}</td>
                    <td className="py-3 px-4 text-ink-secondary">{parsed.hosting}</td>
                    <td className="py-3 px-4">
                      <Badge variant="success">{a.data_residency_country || "India"}</Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(a)}
                          aria-label="Edit"
                          className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(a.app_id)}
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
        title={editingId ? `Edit System (${editingId})` : "Register Application / System"}
        subtitle="Form 03 • Applications & Systems"
      >
        <form onSubmit={handleAdd} className="space-y-4">
          <Input
            label="Application / System Name *"
            required
            value={newApp.name}
            onChange={(e) => setNewApp({ ...newApp, name: e.target.value })}
            placeholder="e.g. SchoolAid Portal"
          />
          <Select
            label="System Type"
            value={newApp.type}
            onChange={(e) => setNewApp({ ...newApp, type: e.target.value })}
          >
            {getMasterOptions("systemTypes").map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </Select>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-secondary">
              Used By Processes (Form 01)
            </label>
            <div className="max-h-32 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
              {processes.map((pr) => {
                const checked = (newApp.procIds || []).includes(pr.process_id);
                return (
                  <label key={pr.process_id} className="flex items-center gap-2 px-2 py-1 rounded-sm text-xs cursor-pointer hover:bg-hover">
                    <input type="checkbox" checked={checked} onChange={() => toggleProc(pr.process_id)} className="accent-brand" />
                    <span className="font-mono text-brand">{pr.process_id}</span>
                    <span className="truncate text-ink-primary">{pr.process_name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <Input
            label="Hosting Environment"
            value={newApp.hosting}
            onChange={(e) => setNewApp({ ...newApp, hosting: e.target.value })}
            placeholder="e.g. MilesWeb India Cloud"
          />
          <Input
            label="Data Residency"
            value={newApp.residency}
            onChange={(e) => setNewApp({ ...newApp, residency: e.target.value })}
            placeholder="e.g. India"
          />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingId ? "Save Changes" : "Register System"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
