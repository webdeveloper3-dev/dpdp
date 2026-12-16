import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { useToast } from "../../components/ui/Toast";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import Drawer from "../../components/ui/Drawer";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { Plus, Search, Pencil, Trash2, Building2, Languages, CheckSquare, UserCheck, Clock, Lock, AlertTriangle, Code2, ArrowRight } from "lucide-react";

export default function ClientsTab({ clients, selectedTenant, setSelectedTenant, refreshClients, openNewModal }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [editClient, setEditClient] = useState(null);
  const [form, setForm] = useState({ clientName: "", entityName: "", industry: "", cin: "", pan: "", dpoName: "", dpoEmail: "", dpoPhone: "" });

  const startEdit = (c) => {
    setEditClient(c);
    setForm({
      clientName: c.client_name || "",
      entityName: c.entity_name || "",
      industry: c.industry || "",
      cin: c.cin || "",
      pan: c.pan || "",
      dpoName: c.dpo_name || "",
      dpoEmail: c.dpo_email || "",
      dpoPhone: c.dpo_phone || ""
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editClient) return;
    const res = await fetch(`${API_BASE}/dpdp/clients/${editClient.tenant_id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form)
    });
    const j = await res.json();
    if (j.success) {
      addToast(`Client ${form.clientName} updated`, "success");
      setEditClient(null);
      refreshClients?.();
    } else {
      addToast(j.message || "Failed to update client", "error");
    }
  };

  const handleDelete = async (c) => {
    const ok = await confirmAction({
      title: `Delete Client "${c.client_name}"?`,
      message: `Remove client (${c.tenant_id}) and its workspace access?`,
      confirmLabel: "Delete Client",
      variant: "danger"
    });
    if (!ok) return;
    const res = await fetch(`${API_BASE}/dpdp/clients/${c.tenant_id}`, { method: "DELETE" });
    const j = await res.json();
    if (j.success) {
      addToast(`Client ${c.client_name} removed`, "info");
      refreshClients?.();
    } else {
      addToast(j.message || "Failed to delete client", "error");
    }
  };

  const copyKey = (key) => {
    navigator.clipboard?.writeText(key);
    addToast("API key copied to clipboard", "success");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Building2}
        badge={`${clients.length} Clients`}
        title="Enterprise Client Roster"
        description="Manage multi-tenant client applications, isolated RoPA records, DPO contacts, and API keys."
        action={
          <Button size="sm" onClick={openNewModal}>
            <Plus className="w-3.5 h-3.5" />
            Register New Client
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {clients.map((c) => {
          const isCurrent = c.tenant_id === selectedTenant;
          return (
            <div
              key={c.tenant_id}
              className={`bg-surface border rounded-xl p-5 shadow-soft flex flex-col justify-between transition-all ${
                isCurrent ? "border-brand ring-1 ring-brand/20" : "border-hairline"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <Badge variant="neutral">{c.industry || "Enterprise"}</Badge>
                  <div className="flex items-center gap-1">
                    {isCurrent && <Badge variant="success">Active</Badge>}
                    <button
                      type="button"
                      onClick={() => startEdit(c)}
                      aria-label={`Edit ${c.client_name}`}
                      className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(c)}
                      aria-label={`Delete ${c.client_name}`}
                      className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h3 className="text-[16px] font-semibold text-ink-primary mt-3 tracking-tight">
                  {c.client_name}
                </h3>
                <p className="text-[13px] text-ink-muted">{c.entity_name}</p>

                <div className="mt-4 pt-3 border-t border-hairline text-[12.5px] space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-ink-muted">Tenant ID</span>
                    <span className="font-mono text-[12px] font-medium text-brand">{c.tenant_id}</span>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-ink-muted">DPO</span>
                    <span className="text-ink-primary truncate">{c.dpo_name}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-ink-muted">API Key</span>
                    <button
                      type="button"
                      onClick={() => copyKey(c.api_key)}
                      className="font-mono text-[11.5px] text-ink-secondary hover:text-brand underline"
                      title="Click to copy full API key"
                    >
                      {(c.api_key || "").slice(0, 14)}... (Copy)
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <Button
                  variant={isCurrent ? "secondary" : "primary"}
                  size="sm"
                  className="w-full"
                  onClick={() => setSelectedTenant(c.tenant_id)}
                >
                  <span>{isCurrent ? "Open Workspace" : "Switch to Client"}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>

      <Drawer
        open={!!editClient}
        onClose={() => setEditClient(null)}
        title={`Edit Client (${editClient?.tenant_id || ""})`}
        subtitle="Update client profile, DPO contact, and statutory details."
      >
        <form onSubmit={handleUpdate} className="space-y-4">
          <Input label="Client / App Name *" required value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} />
          <Input label="Legal Entity Name *" required value={form.entityName} onChange={(e) => setForm({ ...form, entityName: e.target.value })} />
          <Input label="Industry" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
          <Input label="DPO Name" value={form.dpoName} onChange={(e) => setForm({ ...form, dpoName: e.target.value })} />
          <Input label="DPO Email" type="email" value={form.dpoEmail} onChange={(e) => setForm({ ...form, dpoEmail: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="CIN" value={form.cin} onChange={(e) => setForm({ ...form, cin: e.target.value })} />
            <Input label="PAN" value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value })} />
          </div>
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setEditClient(null)}>Cancel</Button>
            <Button type="submit">Save Changes</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

