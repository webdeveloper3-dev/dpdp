import React, { useState } from "react";
import { API_BASE } from "../../config";

export default function NewClientModal({ onClose, onSuccess }) {
  const [name, setName] = useState("");
  const [entity, setEntity] = useState("");
  const [industry, setIndustry] = useState("Healthcare & Hospitals");
  const [dpo, setDpo] = useState("");
  const [email, setEmail] = useState("");

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await fetch(`${API_BASE}/dpdp/clients`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientName: name, entityName: entity, industry, dpoName: dpo, dpoEmail: email })
    });
    const j = await res.json();
    if (j.success) {
      alert(j.message);
      onSuccess(j.client);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
      <div className="bg-[#111827] border border-[#253349] p-4 max-w-md w-full space-y-3">
        <div className="flex justify-between items-center pb-2 border-b border-[#253349]">
          <strong className="text-xs uppercase font-bold text-white">Register New Enterprise Client</strong>
          <button onClick={onClose} className="text-slate-400 hover:text-white">&times;</button>
        </div>
        <form onSubmit={handleCreate} className="space-y-2 text-xs">
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Client Brand Name</label>
            <input value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Reliance Retail" className="w-full bg-[#0b0f19] border border-[#253349] px-2 py-1 text-white" required />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Registered Legal Entity</label>
            <input value={entity} onChange={e=>setEntity(e.target.value)} placeholder="e.g. Reliance Retail Ventures Ltd." className="w-full bg-[#0b0f19] border border-[#253349] px-2 py-1 text-white" required />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Industry Vertical</label>
            <select value={industry} onChange={e=>setIndustry(e.target.value)} className="w-full bg-[#0b0f19] border border-[#253349] px-2 py-1 text-white">
              <option value="Healthcare & Hospitals">Healthcare & Hospitals</option>
              <option value="Retail & E-Commerce">Retail & E-Commerce</option>
              <option value="Banking & FinTech">Banking & FinTech</option>
              <option value="EdTech & Education">EdTech & Education</option>
              <option value="Enterprise SaaS">Enterprise SaaS</option>
            </select>
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-semibold">Appointed DPO Name</label>
            <input value={dpo} onChange={e=>setDpo(e.target.value)} placeholder="e.g. Adv. Rajesh Nair" className="w-full bg-[#0b0f19] border border-[#253349] px-2 py-1 text-white" />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase font-semibold">DPO Email</label>
            <input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="dpo@client.com" className="w-full bg-[#0b0f19] border border-[#253349] px-2 py-1 text-white" />
          </div>
          <div className="pt-2 flex justify-end space-x-2">
            <button type="button" onClick={onClose} className="px-3 py-1 bg-[#161f30] text-slate-300">Cancel</button>
            <button type="submit" className="px-3 py-1 bg-sky-500 font-bold text-slate-950">Initialize Client & RoPA</button>
          </div>
        </form>
      </div>
    </div>
  );
}

