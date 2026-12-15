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

export default function BreachTab({ tenantId }) {
  const [incidents, setIncidents] = useState([]);
  const [title, setTitle] = useState("");
  const [severity, setSeverity] = useState("HIGH");
  const [affected, setAffected] = useState(1);

  const load = async () => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/breach/incidents?tenant_id=${tenantId}`);
      const j = await res.json();
      if (j.success) setIncidents(j.incidents || []);
    } catch (e) {}
  };
  useEffect(() => { load(); }, [tenantId]);

  const handleReport = async (e) => {
    e.preventDefault();
    await fetch(`${API_BASE}/dpdp/breach/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId,
        title,
        severity,
        affectedCount: Number(affected) || 0
      })
    });
    setTitle("");
    setAffected(1);
    load();
  };

  const handleNotifyDpbi = async (incidentId) => {
    await fetch(`${API_BASE}/dpdp/breach/notify-dpbi/${incidentId}`, { method: "POST" });
    load();
  };

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="bg-[#111827] p-3 border border-[#253349]">
        <h2 className="text-xs font-bold text-white uppercase tracking-wider">Security Safeguards &amp; 72-Hour DPBI Incident Notification (Section 8(6))</h2>
        <p className="text-[11px] text-slate-400 mt-0.5">Mandatory reporting to the Data Protection Board of India (DPBI) within 72 hours under threat of ₹200 Crore statutory penalty.</p>
      </div>

      <form onSubmit={handleReport} className="bg-[#161f30] p-3 border border-[#253349] grid grid-cols-1 md:grid-cols-4 gap-2 items-end">
        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase">Incident Title</label>
          <input value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Unauthorized DB Export" className="w-full bg-[#0b0f19] border border-[#253349] px-2.5 py-1 text-slate-100 outline-none" required />
        </div>
        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase">Severity Level</label>
          <select value={severity} onChange={e=>setSeverity(e.target.value)} className="w-full bg-[#0b0f19] border border-[#253349] px-2.5 py-1 text-slate-100 outline-none">
            <option value="CRITICAL">CRITICAL</option>
            <option value="HIGH">HIGH</option>
            <option value="MEDIUM">MEDIUM</option>
            <option value="LOW">LOW</option>
          </select>
        </div>
        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase">Affected Principals</label>
          <input type="number" min="0" value={affected} onChange={e=>setAffected(e.target.value)} className="w-full bg-[#0b0f19] border border-[#253349] px-2.5 py-1 text-slate-100 outline-none" />
        </div>
        <button type="submit" className="bg-rose-500 hover:bg-rose-600 text-white font-bold px-3 py-1 text-xs">
          + Log Breach Incident
        </button>
      </form>

      <div className="border border-[#253349] overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-[#0b0f19] text-slate-400 uppercase text-[10px] font-semibold">
            <tr>
              <th className="p-2.5 border-b border-[#253349]">Incident ID</th>
              <th className="p-2.5 border-b border-[#253349]">Incident Title</th>
              <th className="p-2.5 border-b border-[#253349]">Severity</th>
              <th className="p-2.5 border-b border-[#253349]">Affected</th>
              <th className="p-2.5 border-b border-[#253349]">DPBI Status</th>
              <th className="p-2.5 border-b border-[#253349] text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#253349]/50">
            {incidents.length === 0 ? (
              <tr><td colSpan="6" className="p-4 text-center text-slate-500">No breach incidents logged for {tenantId}.</td></tr>
            ) : incidents.map(inc => (
              <tr key={inc.incident_id} className="hover:bg-[#161f30]">
                <td className="p-2.5 mono-font font-bold text-rose-400">{inc.incident_id}</td>
                <td className="p-2.5 font-bold text-white">{inc.incident_title}</td>
                <td className="p-2.5"><span className="px-1.5 py-0.2 text-[9px] bg-rose-500/10 text-rose-400 font-bold border border-rose-500/30">{inc.severity_level}</span></td>
                <td className="p-2.5 mono-font text-slate-300">{inc.affected_principals_count ?? 0}</td>
                <td className="p-2.5">
                  <span className={`px-1.5 py-0.2 text-[9px] border ${inc.reported_to_dpbi ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-amber-500/10 text-amber-400 border-amber-500/30'}`}>
                    {inc.reported_to_dpbi ? 'REPORTED TO DPBI' : '72-HR SLA PENDING'}
                  </span>
                </td>
                <td className="p-2.5 text-right">
                  {!inc.reported_to_dpbi && (
                    <button onClick={() => handleNotifyDpbi(inc.incident_id)} className="px-2 py-0.5 bg-sky-500 text-slate-950 font-bold text-[10px]">
                      Notify DPBI
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

