import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { getMasterOptions } from "../../utils/masterStore";
import { useToast } from "../ui/Toast";
import Drawer from "../ui/Drawer";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";
import { Plus, Search, Pencil, Trash2, Database, AppWindow, HardDrive, FolderKanban, Users, Shield } from "lucide-react";

export default function Form07Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const [form7Section, setForm7Section] = useState("partA"); // partA, partB, partC, hierarchy
  const [purposes, setPurposes] = useState([]);
  const [purposeSearch, setPurposeSearch] = useState("");
  const [purposeDrawerOpen, setPurposeDrawerOpen] = useState(false);
  const [editingPurposeId, setEditingPurposeId] = useState(null);
  const [newPurpose, setNewPurpose] = useState({ code: "", desc: "", retention: 24, basis: "EXPLICIT_CONSENT", mandatory: true });

  const DEFAULT_ACTIVITIES = [
    { id: "ACT-01", name: "Collection and recording (entry into system, register or file)", done: false, byWhom: "", details: "" },
    { id: "ACT-02", name: "Storage and organising (indexing, sorting, filing)", done: false, byWhom: "", details: "" },
    { id: "ACT-03", name: "Updating, correcting or altering data", done: false, byWhom: "", details: "" },
    { id: "ACT-04", name: "Viewing / retrieving / looking up data", done: false, byWhom: "", details: "" },
    { id: "ACT-05", name: "Using data to prepare reports, lists, certificates, ID cards, receipts", done: false, byWhom: "", details: "" },
    { id: "ACT-06", name: "Sharing with other departments (Internal cross-flows)", done: false, byWhom: "", details: "" },
    { id: "ACT-07", name: "Sharing with outsiders (External Processors)", done: false, byWhom: "", details: "" },
    { id: "ACT-08", name: "Combining or matching data from different sources or applications", done: false, byWhom: "", details: "" },
    { id: "ACT-09", name: "Sending messages, calls, emails, notifications, newsletters", done: false, byWhom: "", details: "" },
    { id: "ACT-10", name: "Printing, photocopying, scanning", done: false, byWhom: "", details: "" },
    { id: "ACT-11", name: "Publishing: notice boards, website, social media, results lists", done: false, byWhom: "", details: "" },
    { id: "ACT-12", name: "Analytics, statistics, research, surveys or profiling of individuals", done: false, byWhom: "", details: "" },
    { id: "ACT-13", name: "Automated decisions or scoring (e.g. rank lists, algorithm allotment)", done: false, byWhom: "", details: "" },
    { id: "ACT-14", name: "Use of artificial intelligence tools / chatbots with personal data", done: false, byWhom: "", details: "" },
    { id: "ACT-15", name: "Transferring data outside India (cross-border cloud/vendors)", done: false, byWhom: "", details: "" },
    { id: "ACT-16", name: "Restricting, archiving or erasing / destroying data", done: false, byWhom: "", details: "" }
  ];

  const DEFAULT_QUESTIONS = [
    { id: "7.1", q: "Describe the process step by step from collection until deletion:", resp: "" },
    { id: "7.2", q: "Is data ever used for a purpose different from first collected reason?", resp: "" },
    { id: "7.3", q: "Is any data used for marketing, fundraising or promotions?", resp: "" },
    { id: "7.4", q: "Are photographs, names or achievements published without permission?", resp: "" },
    { id: "7.5", q: "Does any automated algorithm score or decide about individuals?", resp: "" },
    { id: "7.6", q: "Is data from this process combined with data from other departments?", resp: "" },
    { id: "7.7", q: "Is data used for research or statistics? Is it anonymized first?", resp: "" },
    { id: "7.8", q: "Does combining this data with other data make it identifiable?", resp: "" },
    { id: "7.9", q: "Are individuals told what the data will be used for?", resp: "" },
    { id: "7.10", q: "Is there a written SOP / procedure for this process?", resp: "" },
    { id: "7.11", q: "Is any processing required by statutory law or court order?", resp: "" },
    { id: "7.12", q: "Is processing performed by an outside party on organization's behalf?", resp: "" },
    { id: "7.13", q: "Are there any known problems, errors or complaints on this process?", resp: "" }
  ];

  const ST_PETER_ACTIVITIES = [
    { id: "ACT-01", name: "Collection and recording (entry into system, register or file)", done: true, byWhom: "School Admission Portal & Front Desk", details: "Parent fills student admission form with birth certificate & parent phone." },
    { id: "ACT-02", name: "Storage and organising (indexing, sorting, filing)", done: true, byWhom: "School MySQL DB (Mumbai)", details: "Student records indexed by Admission ID with AES-256-GCM encryption." },
    { id: "ACT-03", name: "Updating, correcting or altering data", done: true, byWhom: "Parent Portal & Class Teacher", details: "Address/phone updates handled via Section 12 correction request." },
    { id: "ACT-04", name: "Viewing / retrieving / looking up data", done: true, byWhom: "Principal, Class Teacher & Accounts", details: "Role-based access; teachers cannot view parent bank/PAN details." },
    { id: "ACT-05", name: "Using data to prepare reports, lists, certificates, ID cards, receipts", done: true, byWhom: "School ERP Exam & Fee Module", details: "Generates student ID cards, report cards, bonafide & fee receipts." },
    { id: "ACT-06", name: "Sharing with other departments (Internal cross-flows)", done: true, byWhom: "Admissions to Accounts & Transport", details: "Student route & fee status shared internally for bus & fee tracking." },
    { id: "ACT-07", name: "Sharing with outsiders (External Processors)", done: true, byWhom: "CBSE/ICSE Board & SMS Gateway", details: "Exam registration & parent OTP/absentee alerts under signed DPA." },
    { id: "ACT-08", name: "Combining or matching data from different sources or applications", done: false, byWhom: "None", details: "No cross-app profiling or external data merging." },
    { id: "ACT-09", name: "Sending messages, calls, emails, notifications, newsletters", done: true, byWhom: "Parent SMS & Circular App", details: "Attendance alerts, exam schedules, and emergency notices to parents." },
    { id: "ACT-10", name: "Printing, photocopying, scanning", done: true, byWhom: "School Admin Office", details: "Transfer certificates & medical fitness forms scanned into student file." },
    { id: "ACT-11", name: "Publishing: notice boards, website, social media, results lists", done: false, byWhom: "None", details: "Student photos/results published only with prior parent consent." },
    { id: "ACT-12", name: "Analytics, statistics, research, surveys or profiling of individuals", done: false, byWhom: "None", details: "Strict Section 9 ban on behavioral tracking/profiling of minors (<18)." },
    { id: "ACT-13", name: "Automated decisions or scoring (e.g. rank lists, algorithm allotment)", done: false, byWhom: "None", details: "All admissions and grades reviewed by faculty." },
    { id: "ACT-14", name: "Use of artificial intelligence tools / chatbots with personal data", done: false, byWhom: "None", details: "No student PII sent to external AI/LLM tools." },
    { id: "ACT-15", name: "Transferring data outside India (cross-border cloud/vendors)", done: false, byWhom: "India-Only Hosting (Mumbai)", details: "All student & parent data stored strictly within India." },
    { id: "ACT-16", name: "Restricting, archiving or erasing / destroying data", done: true, byWhom: "Annual Alumni Retention Job", details: "Medical & transport logs purged after student graduation." }
  ];

  const ST_PETER_QUESTIONS = [
    { id: "7.1", q: "Describe the process step by step from collection until deletion:", resp: "Parent submits admission -> Verified by Admin -> Stored in encrypted DB -> Used for attendance/fees -> Archived on graduation." },
    { id: "7.2", q: "Is data ever used for a purpose different from first collected reason?", resp: "NO. Strictly used for school education, safety, and parent communication." },
    { id: "7.3", q: "Is any data used for marketing, fundraising or promotions?", resp: "NO. Minor (<18) data is never used for marketing or ads (Section 9)." },
    { id: "7.4", q: "Are photographs, names or achievements published without permission?", resp: "NO. Requires explicit Verifiable Parental Consent (VPC)." },
    { id: "7.5", q: "Does any automated algorithm score or decide about individuals?", resp: "NO automated black-box scoring." },
    { id: "7.6", q: "Is data from this process combined with data from other departments?", resp: "Only between Admissions, Attendance, and Fee Accounts." },
    { id: "7.7", q: "Is data used for research or statistics? Is it anonymized first?", resp: "Only anonymized pass-percentage aggregates." },
    { id: "7.8", q: "Does combining this data with other data make it identifiable?", resp: "NO re-identification risk." },
    { id: "7.9", q: "Are individuals told what the data will be used for?", resp: "YES, parents see Section 5 notice before admission." },
    { id: "7.10", q: "Is there a written SOP / procedure for this process?", resp: "YES, St Peter School Data Privacy SOP active." },
    { id: "7.11", q: "Is any processing required by statutory law or court order?", resp: "YES: State Education Board & RTE Act records." },
    { id: "7.12", q: "Is processing performed by an outside party on organization's behalf?", resp: "YES: SMS/Fee gateway with signed DPAs." },
    { id: "7.13", q: "Are there any known problems, errors or complaints on this process?", resp: "Zero pending parent grievances." }
  ];

  const getInitialActivities = (tId) => {
    try {
      const saved = localStorage.getItem(`dpdp_form07_activities_${tId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.some(x => x.done || x.byWhom || x.details)) return parsed;
      }
    } catch (_) {}
    return tId !== "ASCII_GROUP" ? ST_PETER_ACTIVITIES : DEFAULT_ACTIVITIES;
  };

  const getInitialQuestions = (tId) => {
    try {
      const saved = localStorage.getItem(`dpdp_form07_questions_${tId}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.some(x => x.resp)) return parsed;
      }
    } catch (_) {}
    return tId !== "ASCII_GROUP" ? ST_PETER_QUESTIONS : DEFAULT_QUESTIONS;
  };

  const [activities, setActivities] = useState(() => getInitialActivities(tenantId));
  const [questions, setQuestions] = useState(() => getInitialQuestions(tenantId));

  useEffect(() => {
    setActivities(getInitialActivities(tenantId));
    setQuestions(getInitialQuestions(tenantId));
  }, [tenantId]);

  const updateActivity = (id, patch) => {
    const next = activities.map(x => x.id === id ? { ...x, ...patch } : x);
    setActivities(next);
    localStorage.setItem(`dpdp_form07_activities_${tenantId}`, JSON.stringify(next));
  };

  const updateQuestion = (id, resp) => {
    const next = questions.map(x => x.id === id ? { ...x, resp } : x);
    setQuestions(next);
    localStorage.setItem(`dpdp_form07_questions_${tenantId}`, JSON.stringify(next));
  };

  const loadPurposes = async () => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/ropa/purpose?tenant_id=${tenantId}`);
      const j = await res.json();
      if (j.success) setPurposes(j.items);
    } catch (e) {}
  };

  useEffect(() => { loadPurposes(); }, [tenantId]);

  const openCreatePurpose = () => {
    setEditingPurposeId(null);
    setNewPurpose({ code: "", desc: "", retention: 24, basis: "EXPLICIT_CONSENT", mandatory: true });
    setPurposeDrawerOpen(true);
  };

  const handleAddPurpose = async (e) => {
    e.preventDefault();
    const pid = editingPurposeId || nextId(purposes, 'purpose_id', 'PUR-');
    await fetch(`${API_BASE}/dpdp/ropa/purpose`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
          entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
          company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01",
        purpose_id: pid,
        purpose_code: newPurpose.code,
        purpose_description: newPurpose.desc,
        retention_period_months: parseInt(newPurpose.retention, 10),
        lawful_basis: newPurpose.basis,
        is_mandatory: newPurpose.mandatory
      })
    });
    addToast(`Purpose ${pid} saved`, "success");
    setPurposeDrawerOpen(false);
    setEditingPurposeId(null);
    setNewPurpose({ code: "", desc: "", retention: 24, basis: "EXPLICIT_CONSENT", mandatory: true });
    loadPurposes();
  };

  const startEditPurpose = (p) => {
    setEditingPurposeId(p.purpose_id);
    setNewPurpose({
      code: p.purpose_code || "",
      desc: p.purpose_description || "",
      retention: p.retention_period_months ?? 24,
      basis: p.lawful_basis || "EXPLICIT_CONSENT",
      mandatory: Boolean(p.is_mandatory)
    });
    setPurposeDrawerOpen(true);
  };

  const handleDeletePurpose = async (pid) => {
    if (!confirm(`Delete Purpose ${pid}?`)) return;
    await fetch(`${API_BASE}/dpdp/ropa/purpose/${pid}?tenant_id=${tenantId}`, { method: "DELETE" });
    addToast(`Purpose ${pid} deleted`, "info");
    loadPurposes();
  };

  const filteredPurposes = purposes.filter(p => (scopeEntity === "ALL" || (p.entity_id || "ENT-01") === scopeEntity) && (scopeCompany === "ALL" || (p.company_id || "CMP-01") === scopeCompany)).filter(p =>
    !purposeSearch.trim() ||
    p.purpose_code?.toLowerCase().includes(purposeSearch.toLowerCase()) ||
    p.purpose_description?.toLowerCase().includes(purposeSearch.toLowerCase()) ||
    p.purpose_id?.toLowerCase().includes(purposeSearch.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-hairline">
        <div>
          <h3 className="text-[15px] font-semibold text-ink-primary">Purposes &amp; Processing Profile</h3>
          <p className="text-[12.5px] text-ink-muted">Define lawful purposes, processing activities, and statutory compliance checks.</p>
        </div>
        <div className="inline-flex flex-wrap gap-1 bg-subtle/70 p-1 rounded-lg border border-hairline">
          {[
            { id: "partA", label: "Purposes & Legal Bases" },
            { id: "partB", label: "16 Activities" },
            { id: "partC", label: "Questions (7.1–7.13)" },
            { id: "hierarchy", label: "Guide" }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setForm7Section(t.id)}
              className={`px-3 py-1.5 rounded-md text-[12px] font-medium transition-all ${
                form7Section === t.id ? "bg-surface text-ink-primary shadow-sm border border-hairline" : "text-ink-muted hover:text-ink-primary"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: HIERARCHY DECOMPOSITION */}
      {form7Section === "hierarchy" && (
        <div className="space-y-3">
          <div className="p-3 bg-[#0b0f19] border border-sky-500/40 text-xs space-y-2">
            <strong className="text-sky-400 uppercase text-[11px] tracking-wider block">Enterprise Organizational Decomposition</strong>
            <p className="text-slate-300 leading-relaxed text-[11px]">
              Under DPDP Act 2023, personal data is managed through a strict 5-tier functional architecture:
            </p>
            <div className="grid grid-cols-5 gap-2 text-center text-[10px] mt-2 font-mono">
              <div className="p-2 bg-[#161f30] border border-[#253349]">
                <div className="text-sky-400 font-bold">1. DEPARTMENT</div>
                <div className="text-slate-200 mt-1">Who does work?</div>
                <div className="text-slate-400 text-[9px] mt-1">HR (DEP-01)</div>
              </div>
              <div className="p-2 bg-[#161f30] border border-[#253349]">
                <div className="text-sky-400 font-bold">2. FUNCTION</div>
                <div className="text-slate-200 mt-1">What responsibility?</div>
                <div className="text-slate-400 text-[9px] mt-1">Talent & Payroll</div>
              </div>
              <div className="p-2 bg-[#161f30] border border-[#253349]">
                <div className="text-sky-400 font-bold">3. PROCESS (PRO)</div>
                <div className="text-slate-200 mt-1">What procedure?</div>
                <div className="text-slate-400 text-[9px] mt-1">Recruitment (PRO-01)</div>
              </div>
              <div className="p-2 bg-[#161f30] border border-[#253349]">
                <div className="text-sky-400 font-bold">4. SUBTASK / ACTIVITY</div>
                <div className="text-slate-200 mt-1">What action to data?</div>
                <div className="text-slate-400 text-[9px] mt-1">Collection / Sharing</div>
              </div>
              <div className="p-2 bg-[#161f30] border border-[#253349]">
                <div className="text-sky-400 font-bold">5. ACCESS & ROLE</div>
                <div className="text-slate-200 mt-1">Who has access?</div>
                <div className="text-slate-400 text-[9px] mt-1">Recruiter (Masked)</div>
              </div>
            </div>
          </div>

          {/* Concrete Case Walkthrough */}
          <div className="bg-[#161f30] p-3 border border-[#253349] text-xs space-y-2">
            <strong className="text-white text-xs">Real-World Enterprise Example (Recruitment Workflow):</strong>
            <ul className="list-disc list-inside text-slate-300 space-y-1 text-[11px]">
              <li><strong>Department:</strong> Human Resources (DEP-01)</li>
              <li><strong>Function:</strong> Staffing, statutory background verification, and employee records maintenance.</li>
              <li><strong>Process (PRO-01):</strong> New Candidate Hiring & Identity Verification.</li>
              <li><strong>Data Elements (Form 02):</strong> Aadhaar (CAT-01, Critical), Mobile (CAT-03, High), Resume (CAT-05, Medium).</li>
              <li><strong>Subtasks / Activities (Form 07 Part B):</strong>
                <span className="text-sky-400"> (1) Ingest resume online (COL-01)</span> &rarr; 
                <span className="text-sky-400"> (2) Store encrypted in PostgreSQL (STR-01)</span> &rarr; 
                <span className="text-sky-400"> (3) Recruiter views masked profile (ACC-01)</span> &rarr; 
                <span className="text-sky-400"> (4) Share Aadhaar with verification vendor (PROC-01)</span> &rarr; 
                <span className="text-sky-400"> (5) Shred after 2 years retention (RET-01).</span>
              </li>
              <li><strong>Access Permissions (Form 09):</strong> Junior Recruiter gets <span className="mono-font text-amber-400">READ_MASKED</span> (sees XXXXXXXX1234), HR Head gets <span className="mono-font text-emerald-400">READ_UNMASKED</span>, DB Admin has <span className="mono-font text-rose-400">NO_PLAINTEXT_ACCESS</span>.</li>
            </ul>
          </div>
        </div>
      )}

      {/* SECTION 2: PART A (PURPOSE OF EACH DATA GROUP) */}
      {form7Section === "partA" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={purposeSearch}
                onChange={e => setPurposeSearch(e.target.value)}
                placeholder="Search purposes..."
                className="h-8 pl-8 pr-3 w-56 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
            </div>
            <Button size="sm" onClick={openCreatePurpose}>
              <Plus className="w-3.5 h-3.5" />
              Add Purpose
            </Button>
          </div>

          {filteredPurposes.length === 0 ? (
            <EmptyState icon={FolderKanban} title="No purposes registered" description="Add why personal data is collected and its lawful basis." actionLabel="+ Add Purpose" onAction={openCreatePurpose} />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                  <tr>
                    <th className="py-3 px-4 font-semibold">ID</th>
                    <th className="py-3 px-4 font-semibold">Purpose Code</th>
                    <th className="py-3 px-4 font-semibold">Description</th>
                    <th className="py-3 px-4 font-semibold">Lawful Basis</th>
                    <th className="py-3 px-4 font-semibold">Mandatory</th>
                    <th className="py-3 px-4 font-semibold">Retention</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {filteredPurposes.map(p => (
                    <tr key={p.purpose_id} className="hover:bg-hover/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{p.purpose_id}</td>
                      <td className="py-3 px-4 font-medium text-ink-primary">{p.purpose_code}</td>
                      <td className="py-3 px-4 text-ink-secondary max-w-xs">{p.purpose_description}</td>
                      <td className="py-3 px-4"><Badge variant="accent">{p.lawful_basis}</Badge></td>
                      <td className="py-3 px-4"><Badge variant={p.is_mandatory ? "neutral" : "success"}>{p.is_mandatory ? "Required" : "Optional"}</Badge></td>
                      <td className="py-3 px-4 font-mono text-[12px] text-ink-secondary tabular-nums">{p.retention_period_months} Mo</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => startEditPurpose(p)} aria-label="Edit" className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => handleDeletePurpose(p.purpose_id)} aria-label="Delete" className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Drawer open={purposeDrawerOpen} onClose={() => setPurposeDrawerOpen(false)} title={editingPurposeId ? `Edit Purpose (${editingPurposeId})` : "Add Processing Purpose"} subtitle="Form 07 • Lawful Purpose">
            <form onSubmit={handleAddPurpose} className="space-y-4">
              <Input label="Purpose Code *" required value={newPurpose.code} onChange={e => setNewPurpose({ ...newPurpose, code: e.target.value.toUpperCase() })} placeholder="e.g. STUDENT_ADMISSION" />
              <Input label="Description *" required value={newPurpose.desc} onChange={e => setNewPurpose({ ...newPurpose, desc: e.target.value })} placeholder="Why personal data is collected" />
              <Select label="Lawful Basis" value={newPurpose.basis} onChange={e => setNewPurpose({ ...newPurpose, basis: e.target.value })}>
                {getMasterOptions("lawfulBases").map((opt) => (<option key={opt.value} value={opt.value}>{opt.label}</option>))}
              </Select>
              <Select label="Consent Requirement" value={String(newPurpose.mandatory)} onChange={e => setNewPurpose({ ...newPurpose, mandatory: e.target.value === 'true' })}>
                <option value="true">Mandatory (Required for Service)</option>
                <option value="false">Optional (Unbundled Opt-In)</option>
              </Select>
              <Input label="Retention (Months) *" type="number" required value={newPurpose.retention} onChange={e => setNewPurpose({ ...newPurpose, retention: e.target.value })} />
              <div className="pt-4 border-t border-hairline flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setPurposeDrawerOpen(false)}>Cancel</Button>
                <Button type="submit">{editingPurposeId ? "Save Changes" : "Add Purpose"}</Button>
              </div>
            </form>
          </Drawer>
        </div>
      )}

      {/* SECTION 3: PART B (16 PROCESSING ACTIVITIES) */}
      {form7Section === "partB" && (
        <div className="space-y-3">
          <div className="border border-[#253349] overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#0b0f19] text-slate-400 uppercase text-[10px] font-semibold">
                <tr>
                  <th className="p-2.5 border-b border-[#253349]">Activity ID</th>
                  <th className="p-2.5 border-b border-[#253349]">Statutory Activity</th>
                  <th className="p-2.5 border-b border-[#253349]">Done?</th>
                  <th className="p-2.5 border-b border-[#253349]">By Whom / Application (APP ID)</th>
                  <th className="p-2.5 border-b border-[#253349]">Details / Operational Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#253349]/50">
                {activities.map(a => (
                  <tr key={a.id} className="hover:bg-[#161f30]">
                    <td className="p-2.5 mono-font font-bold text-sky-400">{a.id}</td>
                    <td className="p-2.5 font-semibold text-slate-200">{a.name}</td>
                    <td className="p-2.5">
                      <button 
                        type="button"
                        onClick={() => updateActivity(a.id, { done: !a.done })} 
                        className={`px-2 py-0.5 text-[9px] font-bold border ${a.done ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-rose-500/10 text-rose-400 border-rose-500/30'}`}
                      >
                        {a.done ? 'DONE' : 'NOT DONE'}
                      </button>
                    </td>
                    <td className="p-2.5">
                      <input
                        value={a.byWhom}
                        onChange={(e) => updateActivity(a.id, { byWhom: e.target.value })}
                        placeholder="e.g. App / Dept / Vendor"
                        className="w-full bg-[#0b0f19] border border-[#253349] px-2 py-1 text-slate-200 mono-font text-[11px] outline-none"
                      />
                    </td>
                    <td className="p-2.5">
                      <input
                        value={a.details}
                        onChange={(e) => updateActivity(a.id, { details: e.target.value })}
                        placeholder="Enter operational remarks..."
                        className="w-full bg-[#0b0f19] border border-[#253349] px-2 py-1 text-slate-300 text-[11px] outline-none"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 4: PART C (13 STATUTORY QUESTIONS) */}
      {form7Section === "partC" && (
        <div className="space-y-3">
          <div className="border border-[#253349] divide-y divide-[#253349]/50">
            {questions.map(q => (
              <div key={q.id} className="p-3 bg-[#111827] flex justify-between items-start space-x-4">
                <div className="space-y-1">
                  <span className="mono-font text-sky-400 font-bold text-[10px]">Statutory Ref {q.id}</span>
                  <div className="font-semibold text-slate-200">{q.q}</div>
                </div>
                <input
                  value={q.resp}
                  onChange={(e) => updateQuestion(q.id, e.target.value)}
                  placeholder="Enter response for this client/project..."
                  className="bg-[#0b0f19] border border-[#253349] p-2 text-emerald-400 mono-font text-[11px] w-full max-w-md outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

