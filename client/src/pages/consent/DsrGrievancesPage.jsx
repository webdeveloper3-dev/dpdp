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

export default function DsrTab({ tenantId }) {
  const [requests, setRequests] = useState([]);
  const load = async () => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/dsr/requests?tenant_id=${tenantId}`);
      const j = await res.json();
      if (j.success) setRequests(j.requests);
    } catch (e) {}
  };

  useEffect(() => { load(); }, [tenantId]);

  const handleAction = async (requestId, action) => {
    await fetch(`${API_BASE}/dpdp/dsr/action`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId, action })
    });
    load();
  };

  return (
    <div className="space-y-4 max-w-7xl">
      <div className="bg-[#111827] p-3 border border-[#253349] flex justify-between items-center">
        <div>
          <h2 className="text-xs font-bold text-white uppercase tracking-wider">Data Principal Rights (DSR) & Grievances (Sections 11–14)</h2>
          <p className="text-[11px] text-slate-400 mt-0.5">Statutory 30-day SLA countdown clocks for Access, Correction, Erasure, and DPBI escalation.</p>
        </div>
      </div>

      <div className="border border-[#253349]">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0b0f19] text-slate-400 uppercase text-[10px] font-semibold">
            <tr>
              <th className="p-2.5 border-b border-[#253349]">Ticket ID</th>
              <th className="p-2.5 border-b border-[#253349]">Principal</th>
              <th className="p-2.5 border-b border-[#253349]">Right Type</th>
              <th className="p-2.5 border-b border-[#253349]">Statutory 30-Day SLA</th>
              <th className="p-2.5 border-b border-[#253349]">Status</th>
              <th className="p-2.5 border-b border-[#253349] text-right">DPO Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#253349]/50">
            {requests.map(r => (
              <tr key={r.request_id} className="hover:bg-[#161f30]">
                <td className="p-2.5 mono-font font-bold text-sky-400">{r.request_id}</td>
                <td className="p-2.5 font-semibold text-slate-200">{r.principal_id}</td>
                <td className="p-2.5 text-slate-300">{r.request_type}</td>
                <td className="p-2.5 mono-font text-amber-400 text-[11px]">
                  {r.request_status === 'ACTION_TAKEN' ? 'Completed' : (
                    r.sla_deadline
                      ? `${Math.max(0, Math.ceil((new Date(r.sla_deadline) - Date.now()) / 86400000))} Days Remaining`
                      : '30 Days SLA'
                  )}
                </td>
                <td className="p-2.5"><span className="px-1.5 py-0.2 text-[9px] bg-amber-500/10 text-amber-400 border border-amber-500/30">{r.request_status}</span></td>
                <td className="p-2.5 text-right space-x-1.5">
                  <button onClick={()=>handleAction(r.request_id, 'APPROVE_ERASURE')} className="px-2 py-0.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 text-[10px] font-bold">
                    Shred Key
                  </button>
                  <button onClick={()=>handleAction(r.request_id, 'GENERATE_EXPORT')} className="px-2 py-0.5 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 border border-sky-500/30 text-[10px] font-bold">
                    Compile Export
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

