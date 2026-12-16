import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { getMasterOptions } from "../../utils/masterStore";
import { useToast } from "../ui/Toast";
import { useConfirm } from "../ui/ConfirmDialog";
import Drawer from "../ui/Drawer";
import Button from "../ui/Button";
import Input from "../ui/Input";
import Select from "../ui/Select";
import Badge from "../ui/Badge";
import EmptyState from "../ui/EmptyState";
import { Plus, Search, Pencil, Trash2, RotateCcw, FolderKanban, ChevronDown, ChevronUp } from "lucide-react";

function parsePurposeLinks(raw = "") {
  const m = String(raw).match(/^(.*?)\s*\[Procs:\s*([^|]*)\s*\|\s*PII:\s*([^\]]*)\]\s*$/);
  if (m) {
    const split = (s) => s.split(",").map((x) => x.trim()).filter((x) => x && x !== "None");
    return { desc: m[1].trim(), procIds: split(m[2]), itemIds: split(m[3]) };
  }
  return { desc: raw, procIds: [], itemIds: [] };
}

export default function Form07Detail({ tenantId, scopeEntity = "ALL", scopeCompany = "ALL" }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [form7Section, setForm7Section] = useState("partA"); // partA, partB, partC, hierarchy
  const [purposes, setPurposes] = useState([]);
  const [processes, setProcesses] = useState([]);
  const [catalog, setCatalog] = useState([]);
  const [purposeSearch, setPurposeSearch] = useState("");
  const [expandedPurposePii, setExpandedPurposePii] = useState({});
  const [purposeDrawerOpen, setPurposeDrawerOpen] = useState(false);
  const [editingPurposeId, setEditingPurposeId] = useState(null);
  const [newPurpose, setNewPurpose] = useState({ code: "", desc: "", retention: 24, basis: "EXPLICIT_CONSENT", mandatory: true, procIds: [], itemIds: [] });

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

  const scopeKey = scopeEntity === "ALL" && scopeCompany === "ALL" ? tenantId : `${tenantId}_${scopeEntity}_${scopeCompany}`;

  const getInitialActivities = (key, tId) => {
    try {
      const saved = localStorage.getItem(`dpdp_form07_activities_${key}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return tId !== "ASCII_GROUP" ? ST_PETER_ACTIVITIES : DEFAULT_ACTIVITIES;
  };

  const getInitialQuestions = (key, tId) => {
    try {
      const saved = localStorage.getItem(`dpdp_form07_questions_${key}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return tId !== "ASCII_GROUP" ? ST_PETER_QUESTIONS : DEFAULT_QUESTIONS;
  };

  const [activities, setActivities] = useState(() => getInitialActivities(scopeKey, tenantId));
  const [questions, setQuestions] = useState(() => getInitialQuestions(scopeKey, tenantId));
  const [actSearch, setActSearch] = useState("");
  const [qSearch, setQSearch] = useState("");

  const [actDrawerOpen, setActDrawerOpen] = useState(false);
  const [editingActId, setEditingActId] = useState(null);
  const [actForm, setActForm] = useState({ id: "", name: "", done: false, byWhom: "", details: "" });

  const [qDrawerOpen, setQDrawerOpen] = useState(false);
  const [editingQId, setEditingQId] = useState(null);
  const [qForm, setQForm] = useState({ id: "", q: "", resp: "" });

  useEffect(() => {
    setActivities(getInitialActivities(scopeKey, tenantId));
    setQuestions(getInitialQuestions(scopeKey, tenantId));
  }, [scopeKey, tenantId]);

  const saveActivities = (next) => {
    setActivities(next);
    localStorage.setItem(`dpdp_form07_activities_${scopeKey}`, JSON.stringify(next));
  };

  const saveQuestions = (next) => {
    setQuestions(next);
    localStorage.setItem(`dpdp_form07_questions_${scopeKey}`, JSON.stringify(next));
  };

  const updateActivity = (id, patch) => {
    saveActivities(activities.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  };

  const updateQuestion = (id, resp) => {
    saveQuestions(questions.map((x) => (x.id === id ? { ...x, resp } : x)));
  };

  const openCreateAct = () => {
    const nextNum = activities.reduce((m, a) => {
      const n = parseInt(String(a.id).replace(/\D/g, ""), 10);
      return Number.isFinite(n) && n > m ? n : m;
    }, 0) + 1;
    setEditingActId(null);
    setActForm({ id: `ACT-${String(nextNum).padStart(2, "0")}`, name: "", done: false, byWhom: "", details: "" });
    setActDrawerOpen(true);
  };

  const startEditAct = (a) => {
    setEditingActId(a.id);
    setActForm({ id: a.id, name: a.name || "", done: Boolean(a.done), byWhom: a.byWhom || "", details: a.details || "" });
    setActDrawerOpen(true);
  };

  const handleSaveAct = (e) => {
    e.preventDefault();
    const cleanId = actForm.id.trim() || `ACT-${String(activities.length + 1).padStart(2, "0")}`;
    if (editingActId) {
      saveActivities(activities.map((x) => (x.id === editingActId ? { ...actForm, id: cleanId } : x)));
      addToast(`Activity ${cleanId} updated`, "success");
    } else {
      saveActivities([...activities, { ...actForm, id: cleanId }]);
      addToast(`Activity ${cleanId} added`, "success");
    }
    setActDrawerOpen(false);
    setEditingActId(null);
  };

  const handleDeleteAct = async (id) => {
    const ok = await confirmAction({
      title: `Delete Activity ${id}?`,
      message: "Remove this processing activity from the checklist?",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    saveActivities(activities.filter((x) => x.id !== id));
    addToast(`Activity ${id} deleted`, "info");
  };

  const handleResetActivities = async () => {
    const ok = await confirmAction({
      title: "Load Default Activities?",
      message: "Restore the default DPDP processing activities checklist?",
      confirmLabel: "Load Defaults",
      variant: "warning"
    });
    if (!ok) return;
    const defaults = tenantId !== "ASCII_GROUP" ? ST_PETER_ACTIVITIES : DEFAULT_ACTIVITIES;
    saveActivities(defaults);
    addToast("Default activities loaded", "success");
  };

  const openCreateQ = () => {
    const nextNum = questions.reduce((m, q) => {
      const parts = String(q.id).split(".");
      const n = parseInt(parts[parts.length - 1], 10);
      return Number.isFinite(n) && n > m ? n : m;
    }, 0) + 1;
    setEditingQId(null);
    setQForm({ id: `7.${nextNum}`, q: "", resp: "" });
    setQDrawerOpen(true);
  };

  const startEditQ = (item) => {
    setEditingQId(item.id);
    setQForm({ id: item.id, q: item.q || "", resp: item.resp || "" });
    setQDrawerOpen(true);
  };

  const handleSaveQ = (e) => {
    e.preventDefault();
    const cleanId = qForm.id.trim() || `7.${questions.length + 1}`;
    if (editingQId) {
      saveQuestions(questions.map((x) => (x.id === editingQId ? { ...qForm, id: cleanId } : x)));
      addToast(`Question ${cleanId} updated`, "success");
    } else {
      saveQuestions([...questions, { ...qForm, id: cleanId }]);
      addToast(`Question ${cleanId} added`, "success");
    }
    setQDrawerOpen(false);
    setEditingQId(null);
  };

  const handleDeleteQ = async (id) => {
    const ok = await confirmAction({
      title: `Delete Question ${id}?`,
      message: "Remove this compliance question?",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
    saveQuestions(questions.filter((x) => x.id !== id));
    addToast(`Question ${id} deleted`, "info");
  };

  const handleResetQuestions = async () => {
    const ok = await confirmAction({
      title: "Load Default Questions?",
      message: "Restore the default DPDP compliance questions?",
      confirmLabel: "Load Defaults",
      variant: "warning"
    });
    if (!ok) return;
    const defaults = tenantId !== "ASCII_GROUP" ? ST_PETER_QUESTIONS : DEFAULT_QUESTIONS;
    saveQuestions(defaults);
    addToast("Default questions loaded", "success");
  };

  const loadPurposes = async () => {
    try {
      const q = `tenant_id=${encodeURIComponent(tenantId)}`;
      const [resPur, resPro, resCat] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/purpose?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/process?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/catalog?${q}`).then((r) => r.json()).catch(() => ({}))
      ]);
      if (resPur.success) setPurposes(resPur.items || []);
      if (resPro.success) setProcesses(resPro.items || []);
      if (resCat.success) setCatalog(resCat.items || []);
    } catch (e) {}
  };

  useEffect(() => { loadPurposes(); }, [tenantId]);

  const openCreatePurpose = () => {
    setEditingPurposeId(null);
    setNewPurpose({ code: "", desc: "", retention: 24, basis: "EXPLICIT_CONSENT", mandatory: true, procIds: [], itemIds: [] });
    setPurposeDrawerOpen(true);
  };

  const togglePurposeArr = (key, val) => {
    setNewPurpose((prev) => {
      const cur = prev[key] || [];
      return { ...prev, [key]: cur.includes(val) ? cur.filter((x) => x !== val) : [...cur, val] };
    });
  };

  const handleAddPurpose = async (e) => {
    e.preventDefault();
    const pid = editingPurposeId || nextId(purposes, 'purpose_id', 'PUR-');
    const ok = await confirmAction({
      title: editingPurposeId ? `Update Purpose ${pid}?` : `Add Purpose ${pid}?`,
      message: `Save "${newPurpose.code}" (${newPurpose.basis})?`,
      confirmLabel: editingPurposeId ? "Save Changes" : "Add Purpose",
      variant: "primary"
    });
    if (!ok) return;
    const hasLinks = newPurpose.procIds.length || newPurpose.itemIds.length;
    const descWithLinks = hasLinks
      ? `${newPurpose.desc.trim()} [Procs: ${newPurpose.procIds.join(", ") || "None"} | PII: ${newPurpose.itemIds.join(", ") || "None"}]`
      : newPurpose.desc;

    await fetch(`${API_BASE}/dpdp/ropa/purpose`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
          entity_id: scopeEntity !== "ALL" ? scopeEntity : "ENT-01",
          company_id: scopeCompany !== "ALL" ? scopeCompany : "CMP-01",
        purpose_id: pid,
        purpose_code: newPurpose.code,
        purpose_description: descWithLinks,
        retention_period_months: parseInt(newPurpose.retention, 10),
        lawful_basis: newPurpose.basis,
        is_mandatory: newPurpose.mandatory
      })
    });
    addToast(`Purpose ${pid} saved`, "success");
    setPurposeDrawerOpen(false);
    setEditingPurposeId(null);
    setNewPurpose({ code: "", desc: "", retention: 24, basis: "EXPLICIT_CONSENT", mandatory: true, procIds: [], itemIds: [] });
    loadPurposes();
  };

  const startEditPurpose = (p) => {
    const parsed = parsePurposeLinks(p.purpose_description);
    setEditingPurposeId(p.purpose_id);
    setNewPurpose({
      code: p.purpose_code || "",
      desc: parsed.desc || "",
      retention: p.retention_period_months ?? 24,
      basis: p.lawful_basis || "EXPLICIT_CONSENT",
      mandatory: Boolean(p.is_mandatory),
      procIds: parsed.procIds,
      itemIds: parsed.itemIds
    });
    setPurposeDrawerOpen(true);
  };

  const handleDeletePurpose = async (pid) => {
    const ok = await confirmAction({
      title: `Delete Purpose ${pid}?`,
      message: "This will remove the lawful purpose from your RoPA register.",
      confirmLabel: "Delete",
      variant: "danger"
    });
    if (!ok) return;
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
            { id: "partA", label: `Purposes & Legal Bases (${filteredPurposes.length})` },
            { id: "partB", label: `Processing Activities (${activities.length})` },
            { id: "partC", label: `Compliance Questions (${questions.length})` },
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
        <div className="space-y-4">
          <div className="p-4 rounded bg-surface border border-hairline text-xs space-y-2">
            <strong className="text-brand uppercase text-[11px] tracking-wider block">Enterprise Organizational Decomposition</strong>
            <p className="text-ink-secondary leading-relaxed text-[12px]">
              Under DPDP Act 2023, personal data is managed through a strict 5-tier functional architecture:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-center text-[11px] mt-2 font-mono">
              <div className="p-2.5 rounded-sm bg-subtle/60 border border-hairline">
                <div className="text-brand font-bold">1. DEPARTMENT</div>
                <div className="text-ink-primary mt-1 font-sans">Who does work?</div>
                <div className="text-ink-muted text-[10px] mt-1">Admissions (DEP-01)</div>
              </div>
              <div className="p-2.5 rounded-sm bg-subtle/60 border border-hairline">
                <div className="text-brand font-bold">2. FUNCTION</div>
                <div className="text-ink-primary mt-1 font-sans">What responsibility?</div>
                <div className="text-ink-muted text-[10px] mt-1">Student Records</div>
              </div>
              <div className="p-2.5 rounded-sm bg-subtle/60 border border-hairline">
                <div className="text-brand font-bold">3. PROCESS (PRO)</div>
                <div className="text-ink-primary mt-1 font-sans">What procedure?</div>
                <div className="text-ink-muted text-[10px] mt-1">Admission (PRO-01)</div>
              </div>
              <div className="p-2.5 rounded-sm bg-subtle/60 border border-hairline">
                <div className="text-brand font-bold">4. ACTIVITY</div>
                <div className="text-ink-primary mt-1 font-sans">What action to data?</div>
                <div className="text-ink-muted text-[10px] mt-1">Collection / Sharing</div>
              </div>
              <div className="p-2.5 rounded-sm bg-subtle/60 border border-hairline">
                <div className="text-brand font-bold">5. ACCESS &amp; ROLE</div>
                <div className="text-ink-primary mt-1 font-sans">Who has access?</div>
                <div className="text-ink-muted text-[10px] mt-1">Staff (Masked)</div>
              </div>
            </div>
          </div>

          <div className="bg-surface p-4 rounded border border-hairline text-xs space-y-2">
            <strong className="text-ink-primary text-[13px]">Real-World Example (Admission Workflow):</strong>
            <ul className="list-disc list-inside text-ink-secondary space-y-1.5 text-[12px]">
              <li><strong>Department:</strong> Admissions &amp; Student Office (DEP-01)</li>
              <li><strong>Function:</strong> Student onboarding, verification, and record maintenance.</li>
              <li><strong>Process (PRO-01):</strong> New Student Admission Form.</li>
              <li><strong>Data Elements (Form 02):</strong> Aadhaar (CAT-05, Critical), Mobile (CAT-07, High), Birth Certificate (CAT-06, Critical).</li>
              <li><strong>Activities (Part B):</strong>
                <span className="text-brand"> (1) Collect via portal (COL-02)</span> &rarr;
                <span className="text-brand"> (2) Store encrypted in DB (STO-01)</span> &rarr;
                <span className="text-brand"> (3) Accounts views masked profile</span> &rarr;
                <span className="text-brand"> (4) Share with payment gateway under DPA (PROC-01)</span> &rarr;
                <span className="text-brand"> (5) Purge after retention period.</span>
              </li>
              <li><strong>Access Permissions:</strong> Junior staff get <span className="font-mono text-amber-700 font-medium">READ_MASKED</span>, Department Head gets <span className="font-mono text-emerald-700 font-medium">READ_UNMASKED</span>.</li>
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
                    <th className="py-3 px-4 font-semibold">Description &amp; Linked Processes / PII</th>
                    <th className="py-3 px-4 font-semibold">Lawful Basis</th>
                    <th className="py-3 px-4 font-semibold">Mandatory</th>
                    <th className="py-3 px-4 font-semibold">Retention</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {filteredPurposes.map(p => {
                    const parsed = parsePurposeLinks(p.purpose_description);
                    return (
                    <tr key={p.purpose_id} className="hover:bg-hover/70 transition-colors">
                      <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{p.purpose_id}</td>
                      <td className="py-3 px-4 font-medium text-ink-primary">{p.purpose_code}</td>
                      <td className="py-3 px-4 text-ink-secondary max-w-sm space-y-1.5">
                        <div>{parsed.desc}</div>
                        {(parsed.procIds.length > 0 || parsed.itemIds.length > 0) && (
                          <div className="flex flex-wrap items-center gap-1">
                            {parsed.procIds.map((id) => <Badge key={id} variant="accent">{id}</Badge>)}
                            {parsed.itemIds.length > 0 && (
                              <button
                                type="button"
                                onClick={() => setExpandedPurposePii((prev) => ({ ...prev, [p.purpose_id]: !prev[p.purpose_id] }))}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-sm text-[11px] font-medium bg-subtle border border-hairline text-ink-primary hover:bg-hover transition-colors"
                              >
                                {expandedPurposePii[p.purpose_id] ? "Hide" : "View"} PII ({parsed.itemIds.length})
                                {expandedPurposePii[p.purpose_id] ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                              </button>
                            )}
                          </div>
                        )}
                        {expandedPurposePii[p.purpose_id] && parsed.itemIds.length > 0 && (
                          <div className="mt-1.5 p-2 rounded-sm bg-canvas border border-hairline flex flex-wrap gap-1.5">
                            {parsed.itemIds.map((id) => {
                              const cat = catalog.find((c) => c.item_id === id);
                              const label = cat ? String(cat.data_element_name || "").replace(/\s*\[.*?\]\s*$/, "") : "";
                              return (
                                <Badge key={id} variant="neutral">
                                  <span className="font-mono text-brand mr-1">{id}</span>
                                  {label ? `• ${label}` : ""}
                                </Badge>
                              );
                            })}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4"><Badge variant="accent">{p.lawful_basis}</Badge></td>
                      <td className="py-3 px-4"><Badge variant={p.is_mandatory ? "neutral" : "success"}>{p.is_mandatory ? "Required" : "Optional"}</Badge></td>
                      <td className="py-3 px-4 font-mono text-[12px] text-ink-secondary tabular-nums">{p.retention_period_months} Mo</td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => startEditPurpose(p)} aria-label="Edit" className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => handleDeletePurpose(p.purpose_id)} aria-label="Delete" className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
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
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-secondary">Linked Processes (Form 01)</label>
                <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
                  {processes.map((pr) => (
                    <label key={pr.process_id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-hover px-1.5 py-1 rounded-sm">
                      <input type="checkbox" checked={newPurpose.procIds.includes(pr.process_id)} onChange={() => togglePurposeArr("procIds", pr.process_id)} className="accent-brand" />
                      <span className="font-mono text-brand">{pr.process_id}</span>
                      <span className="truncate">{pr.process_name}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-ink-secondary">Linked PII Fields (Form 02)</label>
                  {newPurpose.procIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const matched = catalog
                          .filter((c) => {
                            const raw = `${c.process_id || ""} ${c.data_element_name || ""}`;
                            return newPurpose.procIds.some((pid) => raw.includes(pid));
                          })
                          .map((c) => c.item_id);
                        setNewPurpose((prev) => ({
                          ...prev,
                          itemIds: Array.from(new Set([...(prev.itemIds || []), ...matched]))
                        }));
                      }}
                      className="text-[11px] font-medium text-brand hover:underline"
                    >
                      Auto-fill from Processes
                    </button>
                  )}
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1 p-2 rounded-sm bg-canvas border border-hairline">
                  {catalog.map((c) => (
                    <label key={c.item_id} className="flex items-center gap-2 text-xs cursor-pointer hover:bg-hover px-1.5 py-1 rounded-sm">
                      <input type="checkbox" checked={newPurpose.itemIds.includes(c.item_id)} onChange={() => togglePurposeArr("itemIds", c.item_id)} className="accent-brand" />
                      <span className="font-mono text-brand">{c.item_id}</span>
                      <span className="truncate">{String(c.data_element_name || "").replace(/\s*\[.*?\]\s*$/, "")}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div className="pt-4 border-t border-hairline flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setPurposeDrawerOpen(false)}>Cancel</Button>
                <Button type="submit">{editingPurposeId ? "Save Changes" : "Add Purpose"}</Button>
              </div>
            </form>
          </Drawer>
        </div>
      )}

      {/* SECTION 3: PART B (DYNAMIC PROCESSING ACTIVITIES) */}
      {form7Section === "partB" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={actSearch}
                onChange={(e) => setActSearch(e.target.value)}
                placeholder="Search activities..."
                className="h-8 pl-8 pr-3 w-56 rounded bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={handleResetActivities}>
                <RotateCcw className="w-3.5 h-3.5" />
                Load Defaults
              </Button>
              <Button size="sm" onClick={openCreateAct}>
                <Plus className="w-3.5 h-3.5" />
                Add Activity
              </Button>
            </div>
          </div>

          {activities.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No processing activities"
              description="Add custom data processing activities or load the DPDP default checklist."
              actionLabel="+ Add Activity"
              onAction={openCreateAct}
            />
          ) : (
            <div className="overflow-x-auto border border-hairline rounded bg-surface">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                  <tr>
                    <th className="py-3 px-4 font-semibold">ID</th>
                    <th className="py-3 px-4 font-semibold">Processing Activity</th>
                    <th className="py-3 px-4 font-semibold">Status</th>
                    <th className="py-3 px-4 font-semibold">By Whom / System</th>
                    <th className="py-3 px-4 font-semibold">Details / Remarks</th>
                    <th className="py-3 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {activities
                    .filter(
                      (a) =>
                        !actSearch.trim() ||
                        a.id?.toLowerCase().includes(actSearch.toLowerCase()) ||
                        a.name?.toLowerCase().includes(actSearch.toLowerCase()) ||
                        a.byWhom?.toLowerCase().includes(actSearch.toLowerCase())
                    )
                    .map((a) => (
                      <tr key={a.id} className="hover:bg-hover/70 transition-colors">
                        <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-brand whitespace-nowrap">{a.id}</td>
                        <td className="py-2.5 px-4 font-medium text-ink-primary min-w-[220px]">{a.name}</td>
                        <td className="py-2.5 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => updateActivity(a.id, { done: !a.done })}
                            title="Click to toggle status"
                          >
                            <Badge variant={a.done ? "success" : "danger"}>{a.done ? "DONE" : "NOT DONE"}</Badge>
                          </button>
                        </td>
                        <td className="py-2.5 px-4 min-w-[180px]">
                          <input
                            value={a.byWhom}
                            onChange={(e) => updateActivity(a.id, { byWhom: e.target.value })}
                            placeholder="e.g. App / Dept / Vendor"
                            className="w-full h-8 rounded bg-canvas border border-hairline px-2.5 text-[12.5px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                          />
                        </td>
                        <td className="py-2.5 px-4 min-w-[220px]">
                          <input
                            value={a.details}
                            onChange={(e) => updateActivity(a.id, { details: e.target.value })}
                            placeholder="Enter operational remarks..."
                            className="w-full h-8 rounded bg-canvas border border-hairline px-2.5 text-[12.5px] text-ink-secondary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                          />
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button type="button" onClick={() => startEditAct(a)} aria-label="Edit activity" className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                            <button type="button" onClick={() => handleDeleteAct(a.id)} aria-label="Delete activity" className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          )}

          <Drawer open={actDrawerOpen} onClose={() => setActDrawerOpen(false)} title={editingActId ? `Edit Activity (${editingActId})` : "Add Processing Activity"} subtitle="Form 07 • Processing Activity">
            <form onSubmit={handleSaveAct} className="space-y-4">
              <Input label="Activity ID" value={actForm.id} onChange={(e) => setActForm({ ...actForm, id: e.target.value })} placeholder="ACT-17" />
              <Input label="Activity Name *" required value={actForm.name} onChange={(e) => setActForm({ ...actForm, name: e.target.value })} placeholder="e.g. Sharing data with exam board" />
              <Select label="Status" value={String(actForm.done)} onChange={(e) => setActForm({ ...actForm, done: e.target.value === "true" })}>
                <option value="true">DONE (Active / Implemented)</option>
                <option value="false">NOT DONE (Not Applicable / Pending)</option>
              </Select>
              <Input label="By Whom / System" value={actForm.byWhom} onChange={(e) => setActForm({ ...actForm, byWhom: e.target.value })} placeholder="e.g. School ERP & Admissions Office" />
              <Input label="Details / Operational Remarks" value={actForm.details} onChange={(e) => setActForm({ ...actForm, details: e.target.value })} placeholder="Operational details or safeguards" />
              <div className="pt-4 border-t border-hairline flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setActDrawerOpen(false)}>Cancel</Button>
                <Button type="submit">{editingActId ? "Save Changes" : "Add Activity"}</Button>
              </div>
            </form>
          </Drawer>
        </div>
      )}

      {/* SECTION 4: PART C (DYNAMIC COMPLIANCE QUESTIONS) */}
      {form7Section === "partC" && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={qSearch}
                onChange={(e) => setQSearch(e.target.value)}
                placeholder="Search questions..."
                className="h-8 pl-8 pr-3 w-56 rounded bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
            </div>
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={handleResetQuestions}>
                <RotateCcw className="w-3.5 h-3.5" />
                Load Defaults
              </Button>
              <Button size="sm" onClick={openCreateQ}>
                <Plus className="w-3.5 h-3.5" />
                Add Question
              </Button>
            </div>
          </div>

          {questions.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No compliance questions"
              description="Add custom compliance assessment questions or load the DPDP default set."
              actionLabel="+ Add Question"
              onAction={openCreateQ}
            />
          ) : (
            <div className="border border-hairline rounded bg-surface divide-y divide-hairline">
              {questions
                .filter(
                  (q) =>
                    !qSearch.trim() ||
                    q.id?.toLowerCase().includes(qSearch.toLowerCase()) ||
                    q.q?.toLowerCase().includes(qSearch.toLowerCase()) ||
                    q.resp?.toLowerCase().includes(qSearch.toLowerCase())
                )
                .map((q) => (
                  <div key={q.id} className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-hover/50 transition-colors">
                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge variant="accent">Ref {q.id}</Badge>
                      </div>
                      <div className="font-medium text-[13.5px] text-ink-primary">{q.q}</div>
                    </div>
                    <div className="flex items-center gap-2 w-full md:w-auto md:min-w-[340px]">
                      <input
                        value={q.resp}
                        onChange={(e) => updateQuestion(q.id, e.target.value)}
                        placeholder="Enter response / evidence..."
                        className="h-9 flex-1 rounded bg-canvas border border-hairline px-3 text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                      />
                      <button type="button" onClick={() => startEditQ(q)} aria-label="Edit question" className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => handleDeleteQ(q.id)} aria-label="Delete question" className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                ))}
            </div>
          )}

          <Drawer open={qDrawerOpen} onClose={() => setQDrawerOpen(false)} title={editingQId ? `Edit Question (${editingQId})` : "Add Compliance Question"} subtitle="Form 07 • Compliance Check">
            <form onSubmit={handleSaveQ} className="space-y-4">
              <Input label="Reference ID" value={qForm.id} onChange={(e) => setQForm({ ...qForm, id: e.target.value })} placeholder="7.14" />
              <Input label="Question *" required value={qForm.q} onChange={(e) => setQForm({ ...qForm, q: e.target.value })} placeholder="Enter compliance question..." />
              <Input label="Response / Evidence" value={qForm.resp} onChange={(e) => setQForm({ ...qForm, resp: e.target.value })} placeholder="YES / NO and brief justification" />
              <div className="pt-4 border-t border-hairline flex justify-end gap-2">
                <Button variant="secondary" onClick={() => setQDrawerOpen(false)}>Cancel</Button>
                <Button type="submit">{editingQId ? "Save Changes" : "Add Question"}</Button>
              </div>
            </form>
          </Drawer>
        </div>
      )}
    </div>
  );
}

