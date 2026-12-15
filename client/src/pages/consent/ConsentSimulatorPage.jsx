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

export default function ConsentSimulatorTab({ tenantId, client }) {
  const [lang, setLang] = useState("en");
  const [principalId, setPrincipalId] = useState("");
  const [isMinor, setIsMinor] = useState(false);
  const [guardianName, setGuardianName] = useState("");
  const [notice, setNotice] = useState(null);
  const [choices, setChoices] = useState({});
  const [receipt, setReceipt] = useState(null);

  useEffect(() => {
    setReceipt(null);
    fetch(`${API_BASE}/dpdp/notice/active?tenant_id=${tenantId}&lang=${lang}`)
      .then(r => r.json())
      .then(res => {
        if (res.success && res.data) {
          setNotice(res.data);
          const init = {};
          (res.data.purposes || []).forEach(p => {
            init[p.purposeId] = p.isMandatory ? true : false;
          });
          setChoices(init);
        } else {
          setNotice(null);
        }
      })
      .catch(() => setNotice(null));
  }, [tenantId, lang]);

  const handleGrant = async (rejectOptional = false) => {
    if (!notice) return;
    const resolvedId = principalId.trim() || (isMinor ? "MINOR_" + Date.now().toString().slice(-4) : "USER_" + Date.now().toString().slice(-4));
    const items = (notice.purposes || []).map(p => ({
      purposeId: p.purposeId,
      isGranted: p.isMandatory ? true : (rejectOptional ? false : Boolean(choices[p.purposeId]))
    }));

    const payload = {
      tenantId,
      principalId: resolvedId,
      noticeId: notice.noticeId,
      noticeVersion: notice.version,
      isMinor,
      guardianPrincipalId: isMinor ? ("GUARDIAN_" + (guardianName || "PARENT")) : null,
      items
    };

    const res = await fetch(`${API_BASE}/dpdp/consent/record`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const j = await res.json();
    if (j.success) setReceipt(j.receipt);
  };

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      <div className="bg-[#111827] p-3 border border-[#253349] text-center">
        <h2 className="text-xs font-bold text-white uppercase tracking-wider">Client Web / Mobile SDK Simulator</h2>
        <p className="text-[11px] text-slate-400 mt-0.5">Live Section 5 Notice &amp; Section 6 Unbundled Purposes loaded from Form 07 &amp; Form 13 ({tenantId}).</p>
      </div>

      <div className="bg-[#111827] border border-[#253349] p-4 space-y-3">
        <div className="flex justify-between items-center pb-2 border-b border-[#253349]">
          <div>
            <span className="font-bold text-white text-xs">{notice?.title || `${client.client_name} Privacy Consent`}</span>
            {notice && <div className="text-[10px] text-slate-400">Notice {notice.noticeId} ({notice.version}) • DPO: {notice.dpoContact?.name} ({notice.dpoContact?.email})</div>}
          </div>
          <select value={lang} onChange={e=>setLang(e.target.value)} className="bg-[#0b0f19] border border-[#253349] text-sky-400 text-xs px-2 py-0.5 outline-none">
            <option value="en">English</option>
            <option value="hi">हिन्दी</option>
            <option value="mr">मराठी</option>
          </select>
        </div>

        {notice?.bodyMarkdown && (
          <p className="text-[11px] text-slate-300 bg-[#0b0f19] p-2.5 border border-[#253349] leading-relaxed">
            {notice.bodyMarkdown}
          </p>
        )}

        <div>
          <label className="text-[10px] font-semibold text-slate-400 uppercase">Principal / Employee / Student ID (Optional — auto-generates if blank)</label>
          <input value={principalId} onChange={e=>setPrincipalId(e.target.value)} placeholder="e.g. EMP_1003 or STU_102" className="w-full bg-[#0b0f19] border border-[#253349] px-2.5 py-1 text-xs text-white mono-font" />
        </div>

        {/* Minor Verification */}
        <div className="p-2.5 bg-[#0b0f19] border border-[#253349] flex items-center justify-between">
          <div>
            <strong className="text-white text-xs">Is the user under 18 years? (Section 9)</strong>
            <p className="text-[10px] text-slate-400">Freezes all tracking and requires Verifiable Parental Consent (VPC).</p>
          </div>
          <input type="checkbox" checked={isMinor} onChange={e=>setIsMinor(e.target.checked)} className="w-4 h-4 accent-sky-500" />
        </div>

        {isMinor && (
          <div className="p-2.5 bg-rose-500/10 border border-rose-500/30 space-y-2">
            <div className="text-rose-400 font-bold text-[11px]">Verifiable Parental Consent (VPC) Required</div>
            <input value={guardianName} onChange={e=>setGuardianName(e.target.value)} placeholder="Parent/Guardian Name or ID" className="w-full bg-[#0b0f19] border border-[#253349] px-2 py-1 text-xs text-white" />
          </div>
        )}

        {/* Dynamic Purposes from Form 07 */}
        <div className="space-y-2 text-xs">
          {!notice ? (
            <div className="p-3 bg-[#0b0f19] border border-[#253349] text-amber-400 text-[11px]">
              No active notice found for {tenantId}. Add one in Form 13 / Multilingual Notices.
            </div>
          ) : (notice.purposes || []).map(p => (
            <label key={p.purposeId} className={`flex items-start space-x-2 p-2 bg-[#0b0f19] border border-[#253349] ${p.isMandatory ? '' : 'cursor-pointer'}`}>
              <input
                type="checkbox"
                checked={p.isMandatory ? true : !!choices[p.purposeId]}
                disabled={p.isMandatory}
                onChange={e=>setChoices({ ...choices, [p.purposeId]: e.target.checked })}
                className="mt-0.5 w-3.5 h-3.5 accent-sky-500"
              />
              <div>
                <strong className="text-white">
                  {p.code} <span className="text-[10px] text-sky-400">({p.isMandatory ? `Required • ${p.lawfulBasis}` : 'Optional'} • {p.retentionMonths} mo)</span>
                </strong>
                <p className="text-[10px] text-slate-400">{p.description}</p>
              </div>
            </label>
          ))}
        </div>

        <div className="flex space-x-2">
          <button onClick={() => handleGrant(true)} disabled={!notice} className="px-3 py-1.5 bg-[#161f30] border border-[#253349] text-slate-200 font-semibold text-xs disabled:opacity-50">
            Reject Optional
          </button>
          <button onClick={() => handleGrant(false)} disabled={!notice} className="flex-1 py-1.5 bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold text-xs disabled:opacity-50">
            Record Consent &amp; Generate SHA-256 Receipt
          </button>
        </div>
      </div>

      {receipt && (
        <div className="bg-[#111827] border border-emerald-500/40 p-3 space-y-1 text-xs">
          <div className="text-emerald-400 font-bold uppercase text-[10px]">✓ Cryptographic Consent Receipt Generated (Section 6)</div>
          <div className="mono-font text-sky-400 text-[11px] break-all bg-[#0b0f19] p-2 border border-[#253349]">
            Receipt ID: {receipt.consentId} | Principal: {receipt.principalId}<br/>
            SHA-256 Hash: {receipt.signatureHash}
          </div>
        </div>
      )}
    </div>
  );
}

