import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { getMasterOptions } from "../../utils/masterStore";
import { useToast } from "../../components/ui/Toast";
import Drawer from "../../components/ui/Drawer";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { Plus, Search, Pencil, Trash2, UserCheck, Users, ShieldCheck } from "lucide-react";

export default function PrivacyCenterTab({ tenantId }) {
  const { addToast } = useToast();
  const defaultUser = tenantId === "ST_PETER_SCHOOL" ? "STU_101" : "EMP_1001";
  const [user, setUser] = useState(defaultUser);
  const [status, setStatus] = useState(null);
  const [nominees, setNominees] = useState([]);
  const [showAllNominees, setShowAllNominees] = useState(false);
  const [nomDrawerOpen, setNomDrawerOpen] = useState(false);
  const [editingNomId, setEditingNomId] = useState(null);
  const [nomForm, setNomForm] = useState({ principal: defaultUser, name: "", relation: "Parent / Guardian", phone: "" });

  const check = async (targetUser = user) => {
    try {
      const [resConsent, resNom] = await Promise.all([
        fetch(`${API_BASE}/dpdp/consent/status/${encodeURIComponent(targetUser)}?tenant_id=${encodeURIComponent(tenantId)}`),
        fetch(`${API_BASE}/dpdp/ropa/third-party?tenant_id=${encodeURIComponent(tenantId)}`)
      ]);
      const jc = await resConsent.json();
      const jn = await resNom.json();
      if (jc.success) setStatus(jc);
      if (jn.success) setNominees(jn.items || []);
    } catch (e) {}
  };

  useEffect(() => {
    const u = tenantId === "ST_PETER_SCHOOL" ? "STU_101" : "EMP_1001";
    setUser(u);
    check(u);
  }, [tenantId]);

  const handleRevoke = async (pid) => {
    const res = await fetch(`${API_BASE}/dpdp/consent/withdraw`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId, principalId: user, purposeId: pid })
    });
    const j = await res.json();
    addToast(j.message || "Consent updated", j.success ? "success" : "info");
    check(user);
  };

  const openCreateNom = () => {
    setEditingNomId(null);
    setNomForm({
      principal: user || defaultUser,
      name: "",
      relation: getMasterOptions("nomineeRelationships")[0]?.value || "Spouse",
      phone: ""
    });
    setNomDrawerOpen(true);
  };

  const startEditNom = (n) => {
    setEditingNomId(n.third_party_id);
    setNomForm({
      principal: n.principal_id || user,
      name: n.nominee_name || "",
      relation: n.relationship || "Spouse",
      phone: n.contact_phone || ""
    });
    setNomDrawerOpen(true);
  };

  const handleSaveNom = async (e) => {
    e.preventDefault();
    const tid = editingNomId || nextId(nominees, "third_party_id", "TPD-");
    await fetch(`${API_BASE}/dpdp/ropa/third-party`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
        entity_id: "ENT-01",
        company_id: "CMP-01",
        third_party_id: tid,
        principal_id: nomForm.principal.trim() || user,
        nominee_name: nomForm.name.trim(),
        relationship: nomForm.relation,
        contact_phone: nomForm.phone.trim()
      })
    });
    addToast(`Section 14 Nominee ${tid} saved`, "success");
    setNomDrawerOpen(false);
    setEditingNomId(null);
    check(user);
  };

  const handleDeleteNom = async (tid) => {
    if (!confirm(`Remove nominee ${tid}?`)) return;
    await fetch(`${API_BASE}/dpdp/ropa/third-party/${tid}?tenant_id=${encodeURIComponent(tenantId)}`, { method: "DELETE" });
    addToast(`Nominee ${tid} removed`, "info");
    check(user);
  };

  const visibleNominees = showAllNominees
    ? nominees
    : nominees.filter((n) => String(n.principal_id || "").toLowerCase() === String(user || "").toLowerCase());

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <PageHeader
        title="User Privacy Center"
        description="Data Principal self-service for Section 6(4) consent withdrawal and Section 14 nominee registration."
        right={
          <form onSubmit={(e) => { e.preventDefault(); check(user); }} className="flex items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={user}
                onChange={(e) => setUser(e.target.value)}
                placeholder="e.g. STU_101 or EMP_1001"
                className="h-9 pl-8 pr-3 w-48 rounded bg-canvas border border-hairline text-[13px] font-mono text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
            </div>
            <Button type="submit" size="sm">Lookup User</Button>
          </form>
        }
      />

      {/* SECTION 1: CONSENT STATUS & WITHDRAWAL (SEC 6(4)) */}
      <div className="bg-surface border border-hairline rounded p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
          <div className="flex items-center gap-2.5">
            <UserCheck className="w-4 h-4 text-brand" />
            <div>
              <h3 className="text-[14.5px] font-semibold text-ink-primary">Active Consents (Section 6(4))</h3>
              <p className="text-[12px] text-ink-muted">Withdraw consent as easily as it was granted.</p>
            </div>
          </div>
          {status?.record && (
            <div className="flex items-center gap-2">
              <Badge variant="accent">Version {status.record.noticeVersion}</Badge>
              <Badge variant={status.record.status === "WITHDRAWN" ? "danger" : "success"}>{status.record.status}</Badge>
              <Button size="sm" variant="secondary" onClick={() => handleRevoke(null)}>Withdraw All</Button>
            </div>
          )}
        </div>

        {!status?.record ? (
          <div className="p-4 rounded bg-canvas border border-hairline text-[13px] text-ink-secondary space-y-1">
            <div className="font-medium text-ink-primary">
              No consent record found for <span className="font-mono text-brand">{user}</span>
            </div>
            <p className="text-[12px] text-ink-muted">
              Record consent for <span className="font-mono">{user}</span> in <strong>Consent Simulator</strong>, or try{" "}
              <button
                type="button"
                onClick={() => { setUser(defaultUser); check(defaultUser); }}
                className="text-brand underline font-mono"
              >
                {defaultUser}
              </button>.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-hairline border border-hairline rounded">
            {status.record.items.map((item) => (
              <div key={item.purposeId} className="p-3.5 flex items-center justify-between gap-4 hover:bg-hover/50 transition-colors">
                <div className="space-y-0.5">
                  <div className="text-[13px] font-semibold text-ink-primary">{item.purposeCode}</div>
                  <div className="text-[12px] text-ink-muted">{item.description}</div>
                </div>
                <Button
                  size="sm"
                  variant={item.isGranted ? "secondary" : "ghost"}
                  onClick={() => handleRevoke(item.purposeId)}
                  disabled={!item.isGranted}
                >
                  {item.isGranted ? "Withdraw" : "Withdrawn"}
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* SECTION 2: NOMINEE & EMERGENCY CONTACT REGISTER (SEC 14) */}
      <div className="bg-surface border border-hairline rounded p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-hairline">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-brand" />
            <div>
              <h3 className="text-[14.5px] font-semibold text-ink-primary">Nominee &amp; Guardian Register (Section 14)</h3>
              <p className="text-[12px] text-ink-muted">
                Data Principals can nominate a parent, guardian, or representative to exercise rights on their behalf. Synced to Governance Step 4.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setShowAllNominees((v) => !v)}
            >
              {showAllNominees ? `Only ${user}` : `Show All (${nominees.length})`}
            </Button>
            <Button size="sm" onClick={openCreateNom}>
              <Plus className="w-3.5 h-3.5" />
              Register Nominee
            </Button>
          </div>
        </div>

        {visibleNominees.length === 0 ? (
          <EmptyState
            icon={Users}
            title={`No nominees registered for ${showAllNominees ? "this organization" : user}`}
            description="Parents, guardians, or users can register a Section 14 nominee or emergency contact here."
            actionLabel="+ Register Nominee"
            onAction={openCreateNom}
          />
        ) : (
          <div className="overflow-x-auto border border-hairline rounded">
            <table className="w-full text-left text-[13.5px]">
              <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">ID</th>
                  <th className="py-2.5 px-4 font-semibold">User / Principal ID</th>
                  <th className="py-2.5 px-4 font-semibold">Nominee Name</th>
                  <th className="py-2.5 px-4 font-semibold">Relationship</th>
                  <th className="py-2.5 px-4 font-semibold">Phone</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {visibleNominees.map((n) => (
                  <tr key={n.third_party_id} className="hover:bg-hover/60 transition-colors">
                    <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-brand">{n.third_party_id}</td>
                    <td className="py-2.5 px-4 font-mono text-[12px] text-ink-secondary">{n.principal_id}</td>
                    <td className="py-2.5 px-4 font-medium text-ink-primary">{n.nominee_name}</td>
                    <td className="py-2.5 px-4"><Badge variant="neutral">{n.relationship}</Badge></td>
                    <td className="py-2.5 px-4 font-mono text-[12px] text-ink-secondary">{n.contact_phone}</td>
                    <td className="py-2.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button type="button" onClick={() => startEditNom(n)} aria-label="Edit nominee" className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => handleDeleteNom(n.third_party_id)} aria-label="Delete nominee" className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Drawer open={nomDrawerOpen} onClose={() => setNomDrawerOpen(false)} title={editingNomId ? `Edit Nominee (${editingNomId})` : "Register Section 14 Nominee"} subtitle="DPDP Act Section 14 • Right to Nominate">
        <form onSubmit={handleSaveNom} className="space-y-4">
          <Input label="User / Data Principal ID *" required value={nomForm.principal} onChange={(e) => setNomForm({ ...nomForm, principal: e.target.value })} placeholder="e.g. STU_101 or EMP_1001" />
          <Input label="Nominee / Guardian Full Name *" required value={nomForm.name} onChange={(e) => setNomForm({ ...nomForm, name: e.target.value })} placeholder="e.g. Mrs. Meera Fernandes" />
          <Select label="Relationship" value={nomForm.relation} onChange={(e) => setNomForm({ ...nomForm, relation: e.target.value })}>
            {nomForm.relation && !getMasterOptions("nomineeRelationships").some((o) => o.value === nomForm.relation) && (
              <option value={nomForm.relation}>{nomForm.relation}</option>
            )}
            {getMasterOptions("nomineeRelationships").map((opt) => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </Select>
          <Input label="Contact Phone *" required value={nomForm.phone} onChange={(e) => setNomForm({ ...nomForm, phone: e.target.value })} placeholder="+91 98211 33221" />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNomDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingNomId ? "Save Changes" : "Register Nominee"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}

