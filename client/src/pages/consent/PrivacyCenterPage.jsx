import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { useToast } from "../../components/ui/Toast";
import Drawer from "../../components/ui/Drawer";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { Plus, Search, Pencil, Trash2, Building2, Languages, CheckSquare, UserCheck, Clock, Lock, AlertTriangle, Code2, ArrowRight } from "lucide-react";

export default function PrivacyCenterTab({ tenantId, client }) {
  const [user, setUser] = useState("EMP_1001");
  const [status, setStatus] = useState(null);

  const check = async () => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/consent/status/${user}?tenant_id=${tenantId}`);
      const j = await res.json();
      if (j.success) setStatus(j);
    } catch (e) {}
  };

  const handleRevoke = async (pid) => {
    const res = await fetch(`${API_BASE}/dpdp/consent/withdraw`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId, principalId: user, purposeId: pid })
    });
    const j = await res.json();
    alert(j.message);
    check();
  };

  useEffect(() => { check(); }, [tenantId]);

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      <div className="bg-[#111827] p-3 border border-[#253349] flex items-center justify-between">
        <div>
          <h2 className="text-xs font-bold text-white uppercase tracking-wider">User Self-Service Privacy Center (Section 6(4))</h2>
          <p className="text-[11px] text-slate-400">Right to withdraw consent with single click comparable to granting it.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); check(); }} className="flex items-center space-x-2">
          <input value={user} onChange={e=>setUser(e.target.value)} placeholder="e.g. EMP_1001" className="bg-[#0b0f19] border border-[#253349] px-2 py-1 text-xs text-white mono-font w-32" />
          <button type="submit" className="bg-sky-500 text-slate-950 font-bold px-3 py-1 text-xs">Lookup</button>
        </form>
      </div>

      {status && !status.record && (
        <div className="bg-[#111827] border border-[#253349] p-4 text-xs text-slate-300 space-y-1">
          <div className="font-bold text-amber-400">No consent record found for <span className="mono-font">{user}</span></div>
          <p className="text-[11px] text-slate-400">
            Record consent for <span className="mono-font">{user}</span> first using <strong>Consent Modal Simulator</strong> or <code className="mono-font text-sky-400">POST /api/dpdp/consent/record</code>, or try seeded user <button type="button" onClick={() => setUser("EMP_1001")} className="underline text-sky-400 font-semibold">EMP_1001</button>.
          </p>
        </div>
      )}

      {status && status.record && (
        <div className="bg-[#111827] border border-[#253349] p-4 space-y-3">
          <div className="flex justify-between items-center pb-2 border-b border-[#253349]">
            <div>
              <h3 className="text-xs font-bold text-white">Active Permissions for {user}</h3>
              <p className="text-[10px] text-slate-400">Notice Version: {status.record.noticeVersion} | Status: <strong className="text-emerald-400">{status.record.status}</strong></p>
            </div>
            <button onClick={() => handleRevoke(null)} className="px-2.5 py-1 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-xs font-bold">
              Withdraw All Consents
            </button>
          </div>

          <div className="space-y-2">
            {status.record.items.map(item => (
              <div key={item.purposeId} className="p-2.5 bg-[#0b0f19] border border-[#253349] flex justify-between items-center text-xs">
                <div>
                  <strong className="text-white">{item.purposeCode}</strong>
                  <p className="text-[10px] text-slate-400">{item.description}</p>
                </div>
                <button 
                  onClick={() => handleRevoke(item.purposeId)} 
                  className={`px-2 py-0.5 text-[10px] font-semibold border ${
                    item.isGranted 
                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/30 hover:bg-rose-500/20' 
                      : 'bg-slate-800 text-slate-500 border-slate-700'
                  }`}
                >
                  {item.isGranted ? 'Withdraw' : 'Withdrawn'}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

