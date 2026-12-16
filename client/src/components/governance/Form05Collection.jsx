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
import { Plus, Search, Pencil, Trash2, FolderKanban } from "lucide-react";

function parseChannelMeta(raw = "") {
  const m = String(raw).match(/^([A-Z_]+)\s*•\s*(.+)$/);
  if (m) return { mode: m[1], channel: m[2].trim() };
  const upper = String(raw).toUpperCase();
  if (upper.includes("SCAN") || upper.includes("ENTERED")) return { mode: "PHYSICAL_TO_DIGITAL", channel: raw };
  if (upper.includes("PAPER") || upper.includes("DESK") || upper.includes("PHYSICAL")) return { mode: "PHYSICAL", channel: raw };
  return { mode: "DIGITAL", channel: raw || "Web Portal / Online Form" };
}

function parseConsentLinks(raw = "") {
  const m = String(raw).match(/^(.*?)\s*\[Procs:\s*([^|]*)\s*\|\s*Apps:\s*([^|]*)\s*\|\s*Groups:\s*([^\]]*)\]\s*$/);
  if (m) {
    const split = (s) => s.split(",").map((x) => x.trim()).filter((x) => x && x !== "None");
    return { mechanism: m[1].trim(), procIds: split(m[2]), appIds: split(m[3]), groupIds: split(m[4]) };
  }
  return { mechanism: raw || "Explicit Opt-In", procIds: [], appIds: [], groupIds: [] };
}

const MODE_LABELS = {
  DIGITAL: { label: "Digital", variant: "accent" },
  PHYSICAL: { label: "Physical", variant: "warning" },
  PHYSICAL_TO_DIGITAL: { label: "Physical → Digital", variant: "success" },
  DIGITAL_TO_PHYSICAL: { label: "Digital → Physical", variant: "neutral" },
  HYBRID: { label: "Hybrid", variant: "accent" }
};

export default function Form05Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [points, setPoints] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [apps, setApps] = useState([]);
  const [groups, setGroups] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newPoint, setNewPoint] = useState({
    name: "",
    mode: "DIGITAL",
    channel: getMasterOptions("channelMediums")[0]?.value || "Web Portal / Online Form",
    notice: true,
    consent: "Unbundled Opt-In Checkbox",
    procIds: [],
    appIds: [],
    groupIds: []
  });

  const load = async () => {
    try {
      const q = `tenant_id=${encodeURIComponent(tenantId)}`;
      const [rCol, rPro, rApp, rPri] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/collection-point?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/process?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/application?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/principal-category?${q}`).then((r) => r.json()).catch(() => ({}))
      ]);
      if (rCol.success) setPoints(rCol.items || []);
      if (rPro.success) setProcesses(rPro.items || []);
      if (rApp.success) setApps(rApp.items || []);
      if (rPri.success) setGroups(rPri.items || []);
    } catch (_) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewPoint({
      name: "",
      mode: getMasterOptions("intakeModes")[0]?.value || "DIGITAL",
      channel: getMasterOptions("channelMediums")[0]?.value || "Web Portal / Online Form",
      notice: true,
      consent: "Unbundled Opt-In Checkbox",
      procIds: processes[0]?.process_id ? [processes[0].process_id] : [],
      appIds: [],
      groupIds: []
    });
    setDrawerOpen(true);
  };

  const startEdit = (p) => {
    const parsed = parseChannelMeta(p.channel_type);
    const links = parseConsentLinks(p.consent_mechanism);
    setEditingId(p.point_id);
    setNewPoint({
      name: p.point_name || "",
      mode: parsed.mode,
      channel: parsed.channel,
      notice: Boolean(p.is_notice_displayed),
      consent: links.mechanism || "Unbundled Opt-In Checkbox",
      procIds: links.procIds,
      appIds: links.appIds,
      groupIds: links.groupIds
    });
    setDrawerOpen(true);
  };

  const toggleArr = (key, val) => {
    setNewPoint((prev) => {
      const cur = prev[key] || [];
      return { ...prev, [key]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val] };
    });
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const pid = editingId || nextId(points, "point_id", "COL-");
    const ok = await confirmAction({
      title: editingId ? `Update Collection Point ${pid}?` : `Add Collection Point ${pid}?`,
      message: `Save "${newPoint.name}" (${newPoint.mode})?`,
      confirmLabel: editingId ? "Save Changes" : "Add Collection Point",
      variant: "primary"
    });
    if (!ok) return;
    const hasLinks = newPoint.procIds.length || newPoint.appIds.length || newPoint.groupIds.length;
    const consentWithLinks = hasLinks
      ? `${newPoint.consent.trim()} [Procs: ${newPoint.procIds.join(", ") || "None"} | Apps: ${newPoint.appIds.join(", ") || "None"} | Groups: ${newPoint.groupIds.join(", ") || "None"}]`
      : newPoint.consent;

    await fetch(`${API_BASE}/dpdp/ropa/collection-point`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
        entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
        company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01",
        point_id: pid,
        point_name: newPoint.name,
        channel_type: `${newPoint.mode} • ${newPoint.channel}`,
        is_notice_displayed: newPoint.notice,
        consent_mechanism: consentWithLinks
      })
    });
    addToast(`Collection Point ${pid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (pid) => {
    const ok = await confirmAction({
      title: `Delete Collection Point ${pid}?`,
      message: "This will remove the intake channel from your RoPA register.",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/collection-point/${pid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Collection Point ${pid} deleted`, "info");
    load();
  };

  const filtered = points
    .filter(
      (p) =>
        (scopeEntity === "ALL" || (p.entity_id || "ENT-01") === scopeEntity) &&
        (scopeCompany === "ALL" || (p.company_id || "CMP-01") === scopeCompany)
    )
    .filter(
      (p) =>
        !search.trim() ||
        p.point_name?.toLowerCase().includes(search.toLowerCase()) ||
        p.point_id?.toLowerCase().includes(search.toLowerCase())
    );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Collection Points &amp; Intake Channels</h3>
          <p className="text-[12.5px] text-ink-muted">
            Detail every touchpoint (Digital, Physical, Physical → Digital) and link it to Processes, Apps, and User Groups.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search touchpoints..."
              className="h-8 pl-8 pr-3 w-48 rounded-sm bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add Touchpoint
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No collection points found"
          description="Add web forms, mobile screens, or physical intake counters."
          actionLabel="+ Add Touchpoint"
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-3.5 font-semibold">Point ID</th>
                <th className="py-3 px-3.5 font-semibold">Touchpoint Name</th>
                <th className="py-3 px-3.5 font-semibold">Intake Mode</th>
                <th className="py-3 px-3.5 font-semibold">Connected (Process • App • Group)</th>
                <th className="py-3 px-3.5 font-semibold">Notice (Sec 5)</th>
                <th className="py-3 px-3.5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map((p) => {
                const parsed = parseChannelMeta(p.channel_type);
                const links = parseConsentLinks(p.consent_mechanism);
                const modeInfo = MODE_LABELS[parsed.mode] || MODE_LABELS.DIGITAL;
                return (
                  <tr key={p.point_id} className="hover:bg-hover/70 transition-colors">
                    <td className="py-3 px-3.5 font-mono text-xs font-medium text-brand">{p.point_id}</td>
                    <td className="py-3 px-3.5">
                      <div className="font-medium text-ink-primary">{p.point_name}</div>
                      <div className="text-[11px] text-ink-muted">{parsed.channel} • {links.mechanism}</div>
                    </td>
                    <td className="py-3 px-3.5">
                      <Badge variant={modeInfo.variant}>{modeInfo.label}</Badge>
                    </td>
                    <td className="py-3 px-3.5">
                      <div className="flex flex-wrap gap-1">
                        {links.procIds.map((id) => <Badge key={id} variant="accent">{id}</Badge>)}
                        {links.appIds.map((id) => <Badge key={id} variant="neutral">{id}</Badge>)}
                        {links.groupIds.map((id) => <Badge key={id} variant="warning">{id}</Badge>)}
                        {!links.procIds.length && !links.appIds.length && !links.groupIds.length && (
                          <span className="text-xs text-ink-muted">Click Edit to link</span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-3.5">
                      <Badge variant={p.is_notice_displayed ? "success" : "danger"}>
                        {p.is_notice_displayed ? "Verified" : "Missing"}
                      </Badge>
                    </td>
                    <td className="py-3 px-3.5 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => startEdit(p)} aria-label="Edit" className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors">
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDelete(p.point_id)} aria-label="Delete" className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors">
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

      <Drawer open={drawerOpen} onClose={() => setDrawerOpen(false)} title={editingId ? `Edit Touchpoint (${editingId})` : "Add Collection Point"} subtitle="Form 05 • Collection Points">
        <form onSubmit={handleAdd} className="space-y-4">
          <Input label="Touchpoint Name *" required value={newPoint.name} onChange={(e) => setNewPoint({ ...newPoint, name: e.target.value })} placeholder="e.g. SchoolAid Admission Portal" />
          <Select label="Intake / Conversion Mode" value={newPoint.mode} onChange={(e) => setNewPoint({ ...newPoint, mode: e.target.value })}>
            {getMasterOptions("intakeModes").map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </Select>
          <Select label="Channel Medium" value={newPoint.channel} onChange={(e) => setNewPoint({ ...newPoint, channel: e.target.value })}>
            {getMasterOptions("channelMediums").map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </Select>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-secondary">Linked Processes (Form 01)</label>
            <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
              {processes.map((pr) => (
                <label key={pr.process_id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-hover px-1.5 py-1 rounded-sm">
                  <input type="checkbox" checked={newPoint.procIds.includes(pr.process_id)} onChange={() => toggleArr("procIds", pr.process_id)} className="accent-brand" />
                  <span className="font-mono text-brand">{pr.process_id}</span>
                  <span className="truncate">{pr.process_name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-secondary">Runs On Application(s) (Form 03)</label>
            <div className="max-h-24 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
              {apps.map((a) => (
                <label key={a.app_id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-hover px-1.5 py-1 rounded-sm">
                  <input type="checkbox" checked={newPoint.appIds.includes(a.app_id)} onChange={() => toggleArr("appIds", a.app_id)} className="accent-brand" />
                  <span className="font-mono text-brand">{a.app_id}</span>
                  <span className="truncate">{a.app_name}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-ink-secondary">User Groups Collected From (Form 06)</label>
            <div className="max-h-24 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
              {groups.map((g) => (
                <label key={g.category_id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-hover px-1.5 py-1 rounded-sm">
                  <input type="checkbox" checked={newPoint.groupIds.includes(g.category_id)} onChange={() => toggleArr("groupIds", g.category_id)} className="accent-brand" />
                  <span className="font-mono text-brand">{g.category_id}</span>
                  <span className="truncate">{String(g.category_name || "").replace(/\s*\[.*?\]\s*$/, "")}</span>
                </label>
              ))}
            </div>
          </div>

          <Select label="Section 5 Notice Displayed?" value={newPoint.notice ? "true" : "false"} onChange={(e) => setNewPoint({ ...newPoint, notice: e.target.value === "true" })}>
            <option value="true">YES (Verified Notice Displayed)</option>
            <option value="false">NO (Pending Implementation)</option>
          </Select>
          <Input label="Consent Mechanism" value={newPoint.consent} onChange={(e) => setNewPoint({ ...newPoint, consent: e.target.value })} />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Add Touchpoint"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
