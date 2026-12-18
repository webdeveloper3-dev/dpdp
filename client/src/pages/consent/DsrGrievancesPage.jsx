import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { useToast } from "../../components/ui/Toast";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import Drawer from "../../components/ui/Drawer";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { Plus, Scale, Download, Trash2, CheckCircle2, MessageSquareWarning, Search } from "lucide-react";

export default function DsrTab({ tenantId, subTab: controlledSubTab, setSubTab: onSubTabChange }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [internalSubTab, setInternalSubTab] = useState("dsr"); // dsr | grievances
  const activeSubTab = controlledSubTab || internalSubTab;
  const setActiveSubTab = (next) => {
    setInternalSubTab(next);
    onSubTabChange?.(next);
  };
  const [requests, setRequests] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [search, setSearch] = useState("");
  const [exportPreview, setExportPreview] = useState(null);

  const [dsrDrawerOpen, setDsrDrawerOpen] = useState(false);
  const [dsrForm, setDsrForm] = useState({ principalId: "", requestType: "ACCESS", details: "" });

  const [grvDrawerOpen, setGrvDrawerOpen] = useState(false);
  const [grvForm, setGrvForm] = useState({ principalId: "", complaintSummary: "" });

  const load = async () => {
    try {
      const q = `tenant_id=${encodeURIComponent(tenantId)}`;
      const [rDsr, rGrv] = await Promise.all([
        fetch(`${API_BASE}/dpdp/dsr/requests?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/grievance/tickets?${q}`).then((r) => r.json()).catch(() => ({}))
      ]);
      if (rDsr.success) setRequests(rDsr.requests || []);
      if (rGrv.success) setTickets(rGrv.tickets || []);
    } catch (_) {}
  };

  useEffect(() => { load(); }, [tenantId]);

  const handleSubmitDsr = async (e) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: "Submit DSR Request?",
      message: `Create a ${dsrForm.requestType} request for ${dsrForm.principalId} with a 30-day statutory SLA?`,
      confirmLabel: "Submit DSR",
      variant: "primary"
    });
    if (!ok) return;
    const res = await fetch(`${API_BASE}/dpdp/dsr/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId, ...dsrForm })
    });
    const j = await res.json();
    if (j.success) {
      addToast(j.message || "DSR request submitted", "success");
      setDsrDrawerOpen(false);
      setDsrForm({ principalId: "", requestType: "ACCESS", details: "" });
      load();
    } else {
      addToast(j.message || "Failed to submit DSR", "error");
    }
  };

  const handleExport = async (principalId) => {
    const res = await fetch(`${API_BASE}/dpdp/dsr/export/${encodeURIComponent(principalId)}?tenant_id=${encodeURIComponent(tenantId)}`);
    const j = await res.json();
    if (j.success) {
      setExportPreview({ principalId, data: j.dataPackage });
      addToast(`Exported data summary for ${principalId}`, "success");
    } else {
      addToast(j.message || "Export failed", "error");
    }
  };

  const handleErasure = async (principalId) => {
    const ok = await confirmAction({
      title: `Erase Data for ${principalId}?`,
      message: `This will permanently erase / crypto-shred personal data for ${principalId} under Section 12.`,
      confirmLabel: "Yes, Erase Data",
      variant: "danger"
    });
    if (!ok) return;
    const res = await fetch(`${API_BASE}/dpdp/dsr/erasure`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId, principalId, reason: "Approved via DPO DSR Queue" })
    });
    const j = await res.json();
    addToast(j.message || `Erasure processed for ${principalId}`, j.success ? "success" : "info");
    load();
  };

  const handleSubmitGrievance = async (e) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: "File Grievance Ticket?",
      message: `Submit a Section 13 grievance ticket for ${grvForm.principalId}?`,
      confirmLabel: "Submit Grievance",
      variant: "warning"
    });
    if (!ok) return;
    const res = await fetch(`${API_BASE}/dpdp/grievance/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId, ...grvForm })
    });
    const j = await res.json();
    if (j.success) {
      addToast(j.message || "Grievance filed", "success");
      setGrvDrawerOpen(false);
      setGrvForm({ principalId: "", complaintSummary: "" });
      load();
    } else {
      addToast(j.message || "Failed to file grievance", "error");
    }
  };

  const handleResolveTicket = async (ticketId) => {
    const ok = await confirmAction({
      title: `Mark Ticket ${ticketId} Resolved?`,
      message: "Confirm that DPO resolution has been completed under Section 13 SLA.",
      confirmLabel: "Mark Resolved",
      variant: "primary"
    });
    if (!ok) return;
    const res = await fetch(`${API_BASE}/dpdp/grievance/tickets/${encodeURIComponent(ticketId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "RESOLVED", dpoResponseText: "Resolved by DPO under Section 13 SLA." })
    });
    const j = await res.json();
    if (j.success) {
      addToast(`Ticket ${ticketId} marked resolved`, "success");
      load();
    }
  };

  const daysLeft = (deadline) => {
    if (!deadline) return "30 Days SLA";
    const d = Math.max(0, Math.ceil((new Date(deadline) - Date.now()) / 86400000));
    return `${d} Days Left`;
  };

  const filteredRequests = requests.filter(
    (r) =>
      !search.trim() ||
      r.request_id?.toLowerCase().includes(search.toLowerCase()) ||
      r.principal_id?.toLowerCase().includes(search.toLowerCase()) ||
      r.request_type?.toLowerCase().includes(search.toLowerCase())
  );

  const filteredTickets = tickets.filter(
    (t) =>
      !search.trim() ||
      t.ticket_id?.toLowerCase().includes(search.toLowerCase()) ||
      t.principal_id?.toLowerCase().includes(search.toLowerCase()) ||
      t.complaint_summary?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <PageHeader
        icon={Scale}
        badge="Sections 11–13"
        title="DSR & Grievances"
        description="DPO back-office queue to fulfill user data requests (Access, Correction, Erasure) and resolve complaints within statutory deadlines."
        action={
          <div className="flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => setGrvDrawerOpen(true)}>
              <MessageSquareWarning className="w-3.5 h-3.5" />
              <span>File Grievance</span>
            </Button>
            <Button size="sm" onClick={() => setDsrDrawerOpen(true)}>
              <Plus className="w-3.5 h-3.5" />
              <span>New DSR Request</span>
            </Button>
          </div>
        }
      />

      {/* Tabs + Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-subtle/70 p-1 rounded border border-hairline text-xs">
          <button
            type="button"
            onClick={() => setActiveSubTab("dsr")}
            className={`px-3 py-1.5 rounded-sm font-medium transition-colors ${
              activeSubTab === "dsr" ? "bg-surface text-ink-primary shadow-sm" : "text-ink-muted hover:text-ink-primary"
            }`}
          >
            Data Rights Requests ({filteredRequests.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveSubTab("grievances")}
            className={`px-3 py-1.5 rounded-sm font-medium transition-colors ${
              activeSubTab === "grievances" ? "bg-surface text-ink-primary shadow-sm" : "text-ink-muted hover:text-ink-primary"
            }`}
          >
            Grievance Tickets ({filteredTickets.length})
          </button>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search ticket or user ID..."
            className="h-8 pl-8 pr-3 w-56 rounded bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
          />
        </div>
      </div>

      {/* TAB 1: DSR REQUESTS */}
      {activeSubTab === "dsr" && (
        filteredRequests.length === 0 ? (
          <EmptyState
            icon={Scale}
            title="No DSR requests yet"
            description="When a user requests a copy of their data, correction, or deletion, it appears here with a 30-day SLA timer."
            actionLabel="+ New DSR Request"
            onAction={() => setDsrDrawerOpen(true)}
          />
        ) : (
          <div className="overflow-x-auto bg-surface border border-hairline rounded">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-subtle/70 text-[11px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-3 px-4 font-semibold">Ticket ID</th>
                  <th className="py-3 px-4 font-semibold">User / Principal</th>
                  <th className="py-3 px-4 font-semibold">Right Type</th>
                  <th className="py-3 px-4 font-semibold">Statutory SLA</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">DPO Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredRequests.map((r) => (
                  <tr key={r.request_id} className="hover:bg-hover/60 transition-colors">
                    <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{r.request_id}</td>
                    <td className="py-3 px-4 font-mono text-[12.5px] font-medium text-ink-primary">{r.principal_id}</td>
                    <td className="py-3 px-4"><Badge variant="accent">{r.request_type}</Badge></td>
                    <td className="py-3 px-4 font-mono text-[12px] text-amber-700">
                      {r.request_status === "ACTION_TAKEN" || r.request_status === "COMPLETED" ? "Completed" : daysLeft(r.sla_deadline)}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={r.request_status === "PENDING" ? "warning" : "success"}>{r.request_status}</Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="xs" variant="secondary" onClick={() => handleExport(r.principal_id)}>
                          <Download className="w-3 h-3" />
                          <span>Export</span>
                        </Button>
                        <Button size="xs" variant="secondary" onClick={() => handleErasure(r.principal_id)}>
                          <Trash2 className="w-3 h-3 text-rose-600" />
                          <span>Erase</span>
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* TAB 2: GRIEVANCES */}
      {activeSubTab === "grievances" && (
        filteredTickets.length === 0 ? (
          <EmptyState
            icon={MessageSquareWarning}
            title="No grievance tickets"
            description="User complaints and escalation tickets (Section 13) will appear here."
            actionLabel="+ File Grievance"
            onAction={() => setGrvDrawerOpen(true)}
          />
        ) : (
          <div className="overflow-x-auto bg-surface border border-hairline rounded">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-subtle/70 text-[11px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-3 px-4 font-semibold">Ticket ID</th>
                  <th className="py-3 px-4 font-semibold">User / Principal</th>
                  <th className="py-3 px-4 font-semibold">Complaint Summary</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">DPO Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredTickets.map((t) => (
                  <tr key={t.ticket_id} className="hover:bg-hover/60 transition-colors">
                    <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{t.ticket_id}</td>
                    <td className="py-3 px-4 font-mono text-[12.5px] font-medium text-ink-primary">{t.principal_id}</td>
                    <td className="py-3 px-4 text-ink-secondary max-w-md">{t.complaint_summary}</td>
                    <td className="py-3 px-4">
                      <Badge variant={t.status === "RESOLVED" ? "success" : "warning"}>{t.status || "OPEN"}</Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {t.status !== "RESOLVED" && (
                        <Button size="xs" variant="secondary" onClick={() => handleResolveTicket(t.ticket_id)}>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          <span>Mark Resolved</span>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* Data Export Preview Modal/Card */}
      {exportPreview && (
        <div className="bg-surface border border-hairline border-l-4 border-l-brand rounded p-4 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-ink-primary">
              Section 11 Data Summary Export — <span className="font-mono text-brand">{exportPreview.principalId}</span>
            </span>
            <Button size="xs" variant="ghost" onClick={() => setExportPreview(null)}>Close</Button>
          </div>
          <pre className="text-[11.5px] font-mono bg-canvas border border-hairline rounded p-3 overflow-x-auto max-h-56 text-ink-secondary">
            {JSON.stringify(exportPreview.data, null, 2)}
          </pre>
        </div>
      )}

      {/* Drawer: Submit DSR */}
      <Drawer open={dsrDrawerOpen} onClose={() => setDsrDrawerOpen(false)} title="New Data Subject Request (DSR)" subtitle="DPDP Act Sections 11 & 12">
        <form onSubmit={handleSubmitDsr} className="space-y-4">
          <Input label="User / Principal ID *" required value={dsrForm.principalId} onChange={(e) => setDsrForm({ ...dsrForm, principalId: e.target.value })} placeholder="e.g. STU_101 or EMP_1001" />
          <Select label="Right Exercised" value={dsrForm.requestType} onChange={(e) => setDsrForm({ ...dsrForm, requestType: e.target.value })}>
            <option value="ACCESS">Access / Data Summary (Sec 11)</option>
            <option value="CORRECTION">Correction / Update (Sec 12)</option>
            <option value="ERASURE">Erasure / Deletion (Sec 12)</option>
          </Select>
          <Input label="Request Details" value={dsrForm.details} onChange={(e) => setDsrForm({ ...dsrForm, details: e.target.value })} placeholder="e.g. Parent requested copy or deletion of admission data" />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDsrDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">Submit DSR Request</Button>
          </div>
        </form>
      </Drawer>

      {/* Drawer: File Grievance */}
      <Drawer open={grvDrawerOpen} onClose={() => setGrvDrawerOpen(false)} title="File Grievance Ticket" subtitle="DPDP Act Section 13">
        <form onSubmit={handleSubmitGrievance} className="space-y-4">
          <Input label="User / Principal ID *" required value={grvForm.principalId} onChange={(e) => setGrvForm({ ...grvForm, principalId: e.target.value })} placeholder="e.g. STU_101" />
          <Input label="Complaint Summary *" required value={grvForm.complaintSummary} onChange={(e) => setGrvForm({ ...grvForm, complaintSummary: e.target.value })} placeholder="Describe the privacy grievance..." />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setGrvDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">Submit Grievance</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

