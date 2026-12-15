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

export default function CryptoTab({ tenantId }) {
  const [aadhaar, setAadhaar] = useState("987654321012");
  const [phone, setPhone] = useState("9820098765");
  const [out, setOut] = useState(null);

  const handleTest = async () => {
    const res = await fetch(`${API_BASE}/dpdp/crypto/demo-encrypt`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ aadhaar, phone, pan: "ABCDE1234F", email: "gopal.gawas@asciionline.com" })
    });
    const j = await res.json();
    setOut(j);
  };

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="bg-[#111827] p-3 border border-[#253349]">
        <h2 className="text-xs font-bold text-white uppercase tracking-wider">Cryptographic Subsystem & Dynamic Masking (Section 8(5))</h2>
        <p className="text-[11px] text-slate-400 mt-0.5">Enforces AES-256-GCM authenticated encryption at rest and HMAC-SHA256 blind indexing for fast SQL searches.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="bg-[#111827] border border-[#253349] p-3.5 space-y-2 text-xs">
          <strong className="text-white">Input Sensitive PII</strong>
          <div>
            <label className="text-[10px] text-slate-400 uppercase">Aadhaar (Plaintext)</label>
            <input value={aadhaar} onChange={e=>setAadhaar(e.target.value)} className="w-full bg-[#0b0f19] border border-[#253349] px-2 py-1 text-white mono-font" />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase">Mobile Phone (Plaintext)</label>
            <input value={phone} onChange={e=>setPhone(e.target.value)} className="w-full bg-[#0b0f19] border border-[#253349] px-2 py-1 text-white mono-font" />
          </div>
          <button onClick={handleTest} className="w-full py-1.5 bg-sky-500 hover:bg-sky-600 text-slate-950 font-bold text-xs">
            Encrypt (AES-256-GCM) & Generate Blind Index
          </button>
        </div>

        <div className="bg-[#111827] border border-[#253349] p-3.5 space-y-2 text-xs">
          <strong className="text-white">Cryptographic Payloads</strong>
          {out ? (
            <div className="mono-font text-[11px] space-y-1.5 text-sky-400 bg-[#0b0f19] p-2.5 border border-[#253349] break-all">
              <div><strong>Encrypted Aadhaar:</strong><br/><span className="text-slate-300">{out.encryptedAtRest.aadhaarCiphertext}</span></div>
              <div><strong>Blind Index (HMAC-SHA256):</strong><br/><span className="text-amber-400">{out.encryptedAtRest.phoneBlindIndex}</span></div>
              <div><strong>Masked Output:</strong><br/><span className="text-emerald-400">{out.maskedForNonAdmins.aadhaar} | {out.maskedForNonAdmins.phone}</span></div>
            </div>
          ) : (
            <p className="text-slate-500 italic">Click Encrypt to inspect payload...</p>
          )}
        </div>
      </div>
    </div>
  );
}

