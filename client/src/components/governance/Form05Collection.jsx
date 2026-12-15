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

function parseChannelMeta(raw = "") {
  const m = String(raw).match(/^([A-Z_]+)\s*•\s*(.+)$/);
  if (m) return { mode: m[1], channel: m[2].trim() };
  const upper = String(raw).toUpperCase();
  if (upper.includes("SCAN") || upper.includes("ENTERED")) return { mode: "PHYSICAL_TO_DIGITAL", channel: raw };
  if (upper.includes("PAPER") || upper.includes("DESK") || upper.includes("PHYSICAL")) return { mode: "PHYSICAL", channel: raw };
  return { mode: "DIGITAL", channel: raw || "Web Portal / Online Form" };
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
  const [points, setPoints] = useState([]);
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [newPoint, setNewPoint] = useState({
    name: "",
    mode: "DIGITAL",
    channel: getMasterOptions("channelMediums")[0]?.value || "Web Portal / Online Form",
    notice: true,
    consent: "Unbundled Opt-In Checkbox"
  });

  const load = async () => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/ropa/collection-point?tenant_id=${tenantId}`);
      const j = await res.json();
      if (j.success) setPoints(j.items);
    } catch (e) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setNewPoint({
      name: "",
      mode: getMasterOptions("intakeModes")[0]?.value || "DIGITAL",
      channel: getMasterOptions("channelMediums")[0]?.value || "Web Portal / Online Form",
      notice: true,
      consent: "Unbundled Opt-In Checkbox"
    });
    setDrawerOpen(true);
  };

  const startEdit = (p) => {
    const parsed = parseChannelMeta(p.channel_type);
    setEditingId(p.point_id);
    setNewPoint({
      name: p.point_name || "",
      mode: parsed.mode,
      channel: parsed.channel,
      notice: Boolean(p.is_notice_displayed),
      consent: p.consent_mechanism || "Unbundled Opt-In Checkbox"
    });
    setDrawerOpen(true);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    const pid = editingId || nextId(points, 'point_id', 'COL-');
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
        consent_mechanism: newPoint.consent
      })
    });
    addToast(`Collection Point ${pid} saved`, "success");
    setDrawerOpen(false);
    setEditingId(null);
    load();
  };

  const handleDelete = async (pid) => {
    if (!confirm(`Delete Collection Point ${pid}?`)) return;
    await fetch(`${API_BASE}/dpdp/ropa/collection-point/${pid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Collection Point ${pid} deleted`, "info");
    load();
  };

  const filtered = points.filter(p => (scopeEntity === "ALL" || (p.entity_id || "ENT-01") === scopeEntity) && (scopeCompany === "ALL" || (p.company_id || "CMP-01") === scopeCompany)).filter(p =>
    !search.trim() ||
    p.point_name?.toLowerCase().includes(search.toLowerCase()) ||
    p.point_id?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Collection Points &amp; Intake Channels</h3>
          <p className="text-[12.5px] text-ink-muted">Detail every touchpoint where personal data is collected (web forms, apps, physical desks).</p>
        </div>
        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search touchpoints..."
              className="h-8 pl-8 pr-3 w-48 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add Touchpoint
          </Button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState icon={FolderKanban} title="No collection points found" description="Add web forms, mobile screens, or physical intake counters." actionLabel="+ Add Touchpoint" onAction={openCreate} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13.5px]">
            <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
              <tr>
                <th className="py-3 px-4 font-semibold">Point ID</th>
                <th className="py-3 px-4 font-semibold">Touchpoint Name</th>
                <th className="py-3 px-4 font-semibold">Intake Mode</th>
                <th className="py-3 px-4 font-semibold">Channel</th>
                <th className="py-3 px-4 font-semibold">Notice (Sec 5)</th>
                <th className="py-3 px-4 font-semibold">Consent Mechanism</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {filtered.map(p => {
                const parsed = parseChannelMeta(p.channel_type);
                const modeInfo = MODE_LABELS[parsed.mode] || MODE_LABELS.DIGITAL;
                return (
                <tr key={p.point_id} className="hover:bg-hover/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{p.point_id}</td>
                  <td className="py-3 px-4 font-medium text-ink-primary">{p.point_name}</td>
                  <td className="py-3 px-4"><Badge variant={modeInfo.variant}>{modeInfo.label}</Badge></td>
                  <td className="py-3 px-4 text-xs text-ink-secondary">{parsed.channel}</td>
                  <td className="py-3 px-4">
                    <Badge variant={p.is_notice_displayed ? "success" : "danger"}>
                      {p.is_notice_displayed ? "Verified" : "Missing"}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-ink-secondary">{p.consent_mechanism || "Explicit Opt-In"}</td>
                  <td className="py-3 px-4 text-right">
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
          <Input label="Touchpoint Name *" required value={newPoint.name} onChange={e => setNewPoint({ ...newPoint, name: e.target.value })} placeholder="e.g. Student Admission Portal" />
          <Select label="Intake / Conversion Mode" value={newPoint.mode} onChange={e => setNewPoint({ ...newPoint, mode: e.target.value })}>
            {getMasterOptions("intakeModes").map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </Select>
          <Select label="Channel Medium" value={newPoint.channel} onChange={e => setNewPoint({ ...newPoint, channel: e.target.value })}>
            {getMasterOptions("channelMediums").map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
          </Select>
          <Select label="Notice Displayed (Sec 5)" value={String(newPoint.notice)} onChange={e => setNewPoint({ ...newPoint, notice: e.target.value === 'true' })}>
            <option value="true">YES (Verified Section 5 Notice)</option>
            <option value="false">NO (Notice Missing)</option>
          </Select>
          <Input label="Consent Mechanism" value={newPoint.consent} onChange={e => setNewPoint({ ...newPoint, consent: e.target.value })} placeholder="e.g. Unbundled Opt-In Checkbox" />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Add Touchpoint"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

