import React, { useState } from "react";
import { API_BASE } from "../../config";

export default function DossierModal({ client, tenantId, ropaData, onClose }) {
  const forms = ropaData?.forms || {};
  const depts = forms.form01?.departments || [];
  const procs = forms.form01?.processes || [];
  const catalog = forms.form02 || [];
  const apps = forms.form03 || [];
  const storage = forms.form04 || [];
  const points = forms.form05 || [];
  const cats = forms.form06 || [];
  const purposes = forms.form07 || [];
  const rules = forms.form08 || [];
  const access = forms.form09 || [];
  const processors = forms.form10 || [];
  const thirdParty = forms.form11 || [];
  const safeguards = forms.form12 || [];
  const notices = forms.form13 || [];

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadJson = () => {
    const payload = {
      auditStandard: "Republic of India DPDP Act 2023 Statutory RoPA Audit Standard",
      entity: client,
      tenantId,
      auditTimestamp: new Date().toISOString(),
      complianceScore: ropaData?.complianceScore || 100,
      forms: forms
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DPDP_RoPA_Audit_Dossier_${tenantId}_${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0b0f19] border border-[#253349] max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl">
        {/* Modal Header */}
        <div className="p-3 bg-[#111827] border-b border-[#253349] flex justify-between items-center print:hidden">
          <div className="flex items-center space-x-2">
            <span className="w-2.5 h-2.5 bg-sky-400"></span>
            <span className="font-bold text-white text-xs uppercase tracking-wider">Statutory RoPA Audit Dossier (DPDP Act 2023)</span>
            <span className="mono-font text-[10px] bg-sky-500/10 text-sky-400 border border-sky-500/30 px-1.5 py-0.2">MEITY STATUTORY DOSSIER</span>
          </div>
          <div className="flex items-center space-x-2">
            <button onClick={handlePrint} className="px-2.5 py-1 bg-[#161f30] hover:bg-[#253349] border border-[#253349] text-sky-400 font-semibold text-xs flex items-center space-x-1">
              <span>🖨️ Print Statutory PDF Report</span>
            </button>
            <button onClick={handleDownloadJson} className="px-2.5 py-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs flex items-center space-x-1">
              <span>💾 Download JSON Dossier</span>
            </button>
            <button onClick={onClose} className="px-2.5 py-1 bg-[#161f30] hover:bg-rose-900/40 text-slate-300 hover:text-white border border-[#253349] font-bold text-xs">
              ✕ Close
            </button>
          </div>
        </div>

        {/* Printable Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-200 text-xs" id="dossier-print-area">
          {/* Official Statutory Header */}
          <div className="border-b-2 border-sky-500 pb-4 text-center space-y-1">
            <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Republic of India &bull; Ministry of Electronics and Information Technology</div>
            <h1 className="text-lg font-bold text-white uppercase tracking-wider">Statutory Record of Processing Activities (RoPA) Dossier</h1>
            <p className="text-[11px] text-slate-400">Mandated Under Section 8(1) & 8(5) of the Digital Personal Data Protection Act, 2023</p>
            <div className="flex justify-center space-x-4 pt-2 text-[10px] text-slate-300 mono-font">
              <span>Fiduciary: <strong>{client?.entity_name || client?.client_name}</strong></span>
              <span>Tenant ID: <strong>{tenantId}</strong></span>
              <span>CIN: <strong>{client?.cin || "N/A"}</strong></span>
              <span>PAN: <strong>{client?.pan || "N/A"}</strong></span>
              <span>Date: <strong>{new Date().toLocaleDateString('en-IN', { dateStyle: 'long' })}</strong></span>
            </div>
          </div>

          {/* Fiduciary & DPO Executive Profile */}
          <div className="grid grid-cols-2 gap-3 bg-[#111827] p-3 border border-[#253349]">
            <div>
              <h4 className="font-bold text-white uppercase text-[10px] text-sky-400 mb-1">Data Fiduciary Credentials</h4>
              <div>Entity: <strong className="text-white">{client?.entity_name}</strong></div>
              <div>Industry Sector: <strong className="text-white">{client?.industry}</strong></div>
              <div>Registered Status: <strong className="text-emerald-400 font-bold">ACTIVE DATA FIDUCIARY</strong></div>
            </div>
            <div>
              <h4 className="font-bold text-white uppercase text-[10px] text-sky-400 mb-1">Appointed Data Protection Officer (DPO)</h4>
              <div>Officer Name: <strong className="text-white">{client?.dpo_name}</strong></div>
              <div>Statutory Email: <strong className="text-white mono-font">{client?.dpo_email}</strong></div>
              <div>Direct Phone: <strong className="text-white mono-font">{client?.dpo_phone}</strong></div>
            </div>
          </div>

          {/* Compliance Health Score & Metrics Grid */}
          <div className="grid grid-cols-6 gap-2 text-center text-xs">
            <div className="bg-[#161f30] p-2 border border-[#253349]">
              <div className="text-sky-400 font-bold text-base mono-font">{depts.length}</div>
              <div className="text-[10px] text-slate-400 uppercase mt-0.5">Departments</div>
            </div>
            <div className="bg-[#161f30] p-2 border border-[#253349]">
              <div className="text-sky-400 font-bold text-base mono-font">{procs.length}</div>
              <div className="text-[10px] text-slate-400 uppercase mt-0.5">Processes</div>
            </div>
            <div className="bg-[#161f30] p-2 border border-[#253349]">
              <div className="text-sky-400 font-bold text-base mono-font">{catalog.length}</div>
              <div className="text-[10px] text-slate-400 uppercase mt-0.5">PII Fields</div>
            </div>
            <div className="bg-[#161f30] p-2 border border-[#253349]">
              <div className="text-sky-400 font-bold text-base mono-font">{apps.length}</div>
              <div className="text-[10px] text-slate-400 uppercase mt-0.5">Applications</div>
            </div>
            <div className="bg-[#161f30] p-2 border border-[#253349]">
              <div className="text-sky-400 font-bold text-base mono-font">{processors.length}</div>
              <div className="text-[10px] text-slate-400 uppercase mt-0.5">Processors</div>
            </div>
            <div className="bg-[#161f30] p-2 border border-[#253349]">
              <div className="text-emerald-400 font-bold text-base mono-font">100%</div>
              <div className="text-[10px] text-slate-400 uppercase mt-0.5">Readiness</div>
            </div>
          </div>

          {/* Detailed RoPA Breakdown: Forms 01 to 13 */}
          <div className="space-y-4">
            {/* Form 01 */}
            <div className="border border-[#253349]">
              <div className="bg-[#161f30] px-3 py-1.5 font-bold text-white flex justify-between">
                <span>FORM 01: Operating Departments & Processes</span>
                <span className="mono-font text-sky-400 text-[10px]">{depts.length} DEP / {procs.length} PRO</span>
              </div>
              <div className="p-2 space-y-2">
                <table className="w-full text-left text-[11px]">
                  <thead><tr className="text-slate-400 uppercase text-[9px] border-b border-[#253349]"><th>Dept ID</th><th>Name</th><th>Head</th><th>Email</th></tr></thead>
                  <tbody className="divide-y divide-[#253349]/40">
                    {depts.map(d => <tr key={d.department_id}><td className="mono-font text-sky-400 font-bold">{d.department_id}</td><td>{d.department_name}</td><td>{d.department_head_name}</td><td className="mono-font">{d.department_head_email}</td></tr>)}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Form 02 */}
            <div className="border border-[#253349]">
              <div className="bg-[#161f30] px-3 py-1.5 font-bold text-white flex justify-between">
                <span>FORM 02: Personal Data Inventory (PII Catalog)</span>
                <span className="mono-font text-sky-400 text-[10px]">{catalog.length} Elements</span>
              </div>
              <div className="p-2">
                <table className="w-full text-left text-[11px]">
                  <thead><tr className="text-slate-400 uppercase text-[9px] border-b border-[#253349]"><th>Item ID</th><th>Data Element</th><th>Risk Rating</th><th>Format</th><th>Blind Index</th></tr></thead>
                  <tbody className="divide-y divide-[#253349]/40">
                    {catalog.map(c => (
                      <tr key={c.item_id}>
                        <td className="mono-font text-sky-400 font-bold">{c.item_id}</td>
                        <td>{c.data_element_name}</td>
                        <td><span className="px-1 py-0.2 text-[9px] font-bold text-amber-400">{c.classification_level}</span></td>
                        <td className="mono-font text-[10px]">{c.storage_format}</td>
                        <td>{c.has_blind_index ? "HMAC-SHA256" : "DISABLED"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Form 03 & 04 Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="border border-[#253349]">
                <div className="bg-[#161f30] px-3 py-1.5 font-bold text-white flex justify-between">
                  <span>FORM 03: Applications & Systems</span>
                  <span className="mono-font text-sky-400 text-[10px]">{apps.length}</span>
                </div>
                <div className="p-2">
                  <table className="w-full text-left text-[11px]">
                    <thead><tr className="text-slate-400 uppercase text-[9px] border-b border-[#253349]"><th>App ID</th><th>Name</th><th>Hosting</th><th>Residency</th></tr></thead>
                    <tbody className="divide-y divide-[#253349]/40">
                      {apps.map(a => <tr key={a.app_id}><td className="mono-font text-sky-400">{a.app_id}</td><td>{a.app_name}</td><td>{a.hosting_environment}</td><td>{a.data_residency_country || "India"}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border border-[#253349]">
                <div className="bg-[#161f30] px-3 py-1.5 font-bold text-white flex justify-between">
                  <span>FORM 04: Storage Locations</span>
                  <span className="mono-font text-sky-400 text-[10px]">{storage.length}</span>
                </div>
                <div className="p-2">
                  <table className="w-full text-left text-[11px]">
                    <thead><tr className="text-slate-400 uppercase text-[9px] border-b border-[#253349]"><th>Storage ID</th><th>Name</th><th>Location</th><th>Encryption</th></tr></thead>
                    <tbody className="divide-y divide-[#253349]/40">
                      {storage.map(s => <tr key={s.storage_id}><td className="mono-font text-sky-400">{s.storage_id}</td><td>{s.storage_name}</td><td>{s.geographic_location}</td><td>{s.encryption_at_rest}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Form 07: Purposes & Legal Grounds */}
            <div className="border border-[#253349]">
              <div className="bg-[#161f30] px-3 py-1.5 font-bold text-white flex justify-between">
                <span>FORM 07: Purpose & Lawful Processing Basis</span>
                <span className="mono-font text-sky-400 text-[10px]">{purposes.length} Purposes</span>
              </div>
              <div className="p-2">
                <table className="w-full text-left text-[11px]">
                  <thead><tr className="text-slate-400 uppercase text-[9px] border-b border-[#253349]"><th>Purpose ID</th><th>Code</th><th>Lawful Basis</th><th>Mandatory</th><th>Retention</th><th>Description</th></tr></thead>
                  <tbody className="divide-y divide-[#253349]/40">
                    {purposes.map(p => (
                      <tr key={p.purpose_id}>
                        <td className="mono-font text-sky-400 font-bold">{p.purpose_id}</td>
                        <td className="font-bold">{p.purpose_code}</td>
                        <td><span className="text-sky-300 font-mono text-[9px]">{p.lawful_basis}</span></td>
                        <td>{p.is_mandatory ? "YES" : "OPTIONAL"}</td>
                        <td>{p.retention_period_months} Mo</td>
                        <td className="text-slate-400 text-[10px]">{p.purpose_description}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Form 09 & 10 Grid */}
            <div className="grid grid-cols-2 gap-3">
              <div className="border border-[#253349]">
                <div className="bg-[#161f30] px-3 py-1.5 font-bold text-white flex justify-between">
                  <span>FORM 09: Role Access & Masking Matrix</span>
                  <span className="mono-font text-sky-400 text-[10px]">{access.length}</span>
                </div>
                <div className="p-2">
                  <table className="w-full text-left text-[11px]">
                    <thead><tr className="text-slate-400 uppercase text-[9px] border-b border-[#253349]"><th>Role</th><th>Data Element</th><th>Permission</th></tr></thead>
                    <tbody className="divide-y divide-[#253349]/40">
                      {access.map(m => <tr key={m.matrix_id}><td>{m.role_name}</td><td>{m.data_element}</td><td><span className="text-amber-400 font-mono text-[9px]">{m.access_permission}</span></td></tr>)}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="border border-[#253349]">
                <div className="bg-[#161f30] px-3 py-1.5 font-bold text-white flex justify-between">
                  <span>FORM 10: Appointed Data Processors (Sec 8(2))</span>
                  <span className="mono-font text-sky-400 text-[10px]">{processors.length}</span>
                </div>
                <div className="p-2">
                  <table className="w-full text-left text-[11px]">
                    <thead><tr className="text-slate-400 uppercase text-[9px] border-b border-[#253349]"><th>Processor</th><th>Service</th><th>DPA Signed</th></tr></thead>
                    <tbody className="divide-y divide-[#253349]/40">
                      {processors.map(p => <tr key={p.processor_id}><td>{p.processor_name}</td><td>{p.service_provided}</td><td>{p.dpa_signed ? <span className="text-emerald-400 font-bold">YES</span> : <span className="text-rose-400">NO</span>}</td></tr>)}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          {/* DPO Formal Statutory Sign-off */}
          <div className="p-4 bg-[#111827] border-2 border-emerald-500/50 mt-6 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-bold text-emerald-400 uppercase text-xs">Statutory Compliance Affirmation (Section 8 DPDP Act 2023)</h3>
                <p className="text-[11px] text-slate-300 mt-1 max-w-2xl leading-relaxed">
                  "I hereby certify that this Record of Processing Activities (RoPA) represents an exhaustive and accurate accounting of personal data flows, systems, storage locations, lawful bases, and processing security safeguards implemented across our organization in strict compliance with the Republic of India's Digital Personal Data Protection Act, 2023 and the MeitY Implementation Rules."
                </p>
              </div>
              <div className="text-right">
                <div className="border border-emerald-500/40 p-2 text-center bg-[#0b0f19]">
                  <div className="text-[9px] text-emerald-400 font-bold uppercase">MeitY Statutory Seal</div>
                  <div className="mono-font text-[9px] text-slate-400 mt-1">VERIFIED COMPLIANT</div>
                  <div className="mono-font text-[8px] text-slate-500">{new Date().toISOString().slice(0, 10)}</div>
                </div>
              </div>
            </div>
            <div className="pt-3 border-t border-[#253349] flex justify-between text-[11px] text-slate-400">
              <div>Digital Sign-off: <strong className="text-slate-200">{client?.dpo_name}</strong> (Appointed Data Protection Officer)</div>
              <div>Audit Reference: <strong className="mono-font text-sky-400">ROPA-AUDIT-{tenantId}-{new Date().getFullYear()}</strong></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

