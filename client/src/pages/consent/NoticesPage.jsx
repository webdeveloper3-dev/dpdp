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

export default function NoticesTab({ tenantId, client }) {
  const [lang, setLang] = useState("hi");
  const [notice, setNotice] = useState(null);
  const [showAuthorForm, setShowAuthorForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [saveStatus, setSaveStatus] = useState("");

  const languages = [
    { code: "en", name: "English (Official)" },
    { code: "hi", name: "हिन्दी (Hindi)" },
    { code: "mr", name: "मराठी (Marathi)" },
    { code: "bn", name: "বাংলা (Bengali)" },
    { code: "ta", name: "தமிழ் (Tamil)" },
    { code: "te", name: "తెలుగు (Telugu)" },
    { code: "gu", name: "ગુજરાતી (Gujarati)" },
    { code: "kn", name: "ಕನ್ನಡ (Kannada)" },
    { code: "ml", name: "മലയാളം (Malayalam)" },
    { code: "pa", name: "ਪੰਜਾਬੀ (Punjabi)" },
    { code: "or", name: "ଓଡ଼ିଆ (Odia)" },
    { code: "ur", name: "اردو (Urdu)" }
  ];

  const load = async (l) => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/notice/active?tenant_id=${tenantId}&lang=${l}`);
      const j = await res.json();
      if (j.success) {
        setNotice(j.data);
        setNewTitle(j.data.title || "");
        setNewBody(j.data.bodyMarkdown || "");
      } else {
        setNotice(null);
      }
    } catch (e) {}
  };

  useEffect(() => { load(lang); }, [tenantId, lang]);

  const handleSaveNotice = async (e) => {
    e.preventDefault();
    setSaveStatus("Saving...");
    try {
      await fetch(`${API_BASE}/dpdp/notice`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          noticeId: "NOT-" + lang.toUpperCase(),
          versionTag: "v1.0",
          languageCode: lang,
          title: newTitle,
          bodyMarkdown: newBody,
          dpoName: client?.dpo_name,
          dpoEmail: client?.dpo_email,
          dpoPhone: client?.dpo_phone
        })
      });
      setSaveStatus("Saved Successfully!");
      load(lang);
      setTimeout(() => { setShowAuthorForm(false); setSaveStatus(""); }, 1200);
    } catch (err) {
      setSaveStatus("Error saving notice");
    }
  };

  return (
    <div className="space-y-4 max-w-5xl">
      <div className="flex justify-between items-center bg-[#111827] p-3 border border-[#253349]">
        <div>
          <h2 className="text-xs font-bold text-slate-100 uppercase tracking-wider">Multilingual Dynamic Privacy Notices (Section 5)</h2>
          <p className="text-[11px] text-slate-400 mt-0.5">Section 5 mandates itemized notices in English + 22 Scheduled Indian Languages.</p>
        </div>
        <div className="flex items-center space-x-2">
          <button 
            onClick={() => setShowAuthorForm(!showAuthorForm)} 
            className="px-2.5 py-1 bg-[#161f30] hover:bg-sky-500 hover:text-slate-950 text-sky-400 border border-sky-500/30 text-xs font-semibold"
          >
            {showAuthorForm ? "✕ Cancel Authoring" : "+ Author / Edit Language Notice"}
          </button>
          <select value={lang} onChange={e=>setLang(e.target.value)} className="bg-[#0b0f19] border border-[#253349] text-sky-400 px-2 py-1 text-xs font-semibold outline-none">
            {languages.map(l => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        </div>
      </div>

      {/* Author / Edit Form */}
      {showAuthorForm && (
        <form onSubmit={handleSaveNotice} className="bg-[#161f30] p-4 border border-sky-500/40 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-xs font-bold text-sky-400 uppercase tracking-wider">Authoring Notice for: {languages.find(l=>l.code===lang)?.name}</span>
            {saveStatus && <span className="text-emerald-400 font-bold mono-font text-xs">{saveStatus}</span>}
          </div>
          <div>
            <label className="text-[10px] font-semibold text-slate-400 uppercase">Notice Title ({lang.toUpperCase()})</label>
            <input value={newTitle} onChange={e=>setNewTitle(e.target.value)} placeholder="e.g. गोपनीयता सूचना (Privacy Notice)" className="w-full bg-[#0b0f19] border border-[#253349] px-2.5 py-1.5 text-slate-100 outline-none text-xs" required />
          </div>
          <div>
            <label className="text-[10px] font-semibold text-slate-400 uppercase">Notice Body (Plain Language / Markdown)</label>
            <textarea rows="4" value={newBody} onChange={e=>setNewBody(e.target.value)} placeholder="State clearly what personal data is collected, for what purpose, and how consent can be withdrawn..." className="w-full bg-[#0b0f19] border border-[#253349] px-2.5 py-1.5 text-slate-100 outline-none text-xs" required></textarea>
          </div>
          <div className="flex justify-end space-x-2">
            <button type="button" onClick={()=>setShowAuthorForm(false)} className="px-3 py-1 bg-[#111827] text-slate-300 border border-[#253349] text-xs">Cancel</button>
            <button type="submit" className="px-3 py-1 bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs">Save & Publish Notice</button>
          </div>
        </form>
      )}

      <div className="bg-[#111827] border border-[#253349] p-4 space-y-3">
        <div className="flex justify-between items-center pb-2 border-b border-[#253349]">
          <h3 className="text-sm font-bold text-white">{notice ? notice.title : 'Notice in ' + lang.toUpperCase()}</h3>
          <span className="px-1.5 py-0.2 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-[9px] font-mono">PUBLISHED v1.0</span>
        </div>

        <div className="p-3 bg-[#0b0f19] border border-[#253349] text-slate-200 text-xs leading-relaxed whitespace-pre-wrap">
          {notice ? notice.bodyMarkdown : 'No notice text loaded. Click "+ Author / Edit Language Notice" above to configure.'}
        </div>

        <div className="flex justify-between items-center text-[11px] text-slate-400 pt-1">
          <span>Appointed DPO: <strong className="text-slate-200">{notice ? notice.dpoContact.name : client.dpo_name}</strong></span>
          <span>Email: <span className="mono-font text-sky-400">{notice ? notice.dpoContact.email : client.dpo_email}</span></span>
        </div>
      </div>
    </div>
  );
}

