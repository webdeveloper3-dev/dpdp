import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CheckSquare,
  Download,
  FileCheck2,
  FileText,
  Languages,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  ShieldCheck
} from "lucide-react";
import { API_BASE } from "../../config";
import { useToast } from "../../components/ui/Toast";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Badge from "../../components/ui/Badge";
import PageHeader from "../../components/ui/PageHeader";

const LANGUAGES = [
  { code: "en", name: "English (Official)" },
  { code: "hi", name: "हिन्दी (Hindi)" },
  { code: "mr", name: "मराठी (Marathi)" },
  { code: "gu", name: "ગુજરાતી (Gujarati)" },
  { code: "bn", name: "বাংলা (Bengali)" },
  { code: "ta", name: "தமிழ் (Tamil)" },
  { code: "te", name: "తెలుగు (Telugu)" },
  { code: "kn", name: "ಕನ್ನಡ (Kannada)" },
  { code: "ml", name: "മലയാളം (Malayalam)" },
  { code: "pa", name: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "or", name: "ଓଡ଼ିଆ (Odia)" },
  { code: "ur", name: "اردو (Urdu)" }
];

export default function NoticesPage({ tenantId, client, currentUser, subTab: controlledSubTab, setSubTab: onSubTabChange }) {
  const { addToast } = useToast();
  const [internalSubTab, setInternalSubTab] = useState("report");
  const activeSubTab = controlledSubTab || internalSubTab;
  const setActiveSubTab = (next) => {
    setInternalSubTab(next);
    onSubTabChange?.(next);
  };

  // Multilingual Editor State
  const [lang, setLang] = useState("en");
  const [notice, setNotice] = useState(null);
  const [showAuthorForm, setShowAuthorForm] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newBody, setNewBody] = useState("");
  const [savingNotice, setSavingNotice] = useState(false);

  // Full Part A + Part B Report Generator State
  const [loadingReport, setLoadingReport] = useState(false);
  const [ropa, setRopa] = useState({
    entities: [],
    companies: [],
    processes: [],
    catalog: [],
    purposes: [],
    processors: [],
    retentions: [],
    access: [],
    safeguards: [],
    principals: []
  });
  const [entityFilter, setEntityFilter] = useState("ALL");
  const [companyFilter, setCompanyFilter] = useState("ALL");
  const [versionTag, setVersionTag] = useState("v1.0");
  const [effectiveDate, setEffectiveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [portalUrl, setPortalUrl] = useState("https://portal.organization.in");
  const [serviceCycle, setServiceCycle] = useState("Academic / Service Cycle 2027-28");
  const reportRef = useRef(null);

  const isSuper =
    !currentUser ||
    currentUser.role === "SUPER_ADMIN" ||
    (currentUser.assigned_entities || []).includes("*");

  const allowedEntityIds = useMemo(() => {
    if (isSuper) return null;
    return new Set(currentUser?.assigned_entities || []);
  }, [isSuper, currentUser]);

  const loadNotice = async (l) => {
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
    } catch (_) {
      setNotice(null);
    }
  };

  const loadRopaForReport = async () => {
    setLoadingReport(true);
    try {
      const q = `tenant_id=${encodeURIComponent(tenantId || "ST_PETER_SCHOOL")}`;
      const [rEnt, rCmp, rPro, rCat, rPur, rProc, rRet, rAcc, rSaf, rPri] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/entity?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/company?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/process?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/catalog?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/purpose?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/processor?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/retention-rule?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/access-matrix?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/security-safeguard?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/principal-category?${q}`).then((r) => r.json()).catch(() => ({}))
      ]);
      setRopa({
        entities: rEnt.items || [],
        companies: rCmp.items || [],
        processes: rPro.items || [],
        catalog: rCat.items || [],
        purposes: rPur.items || [],
        processors: rProc.items || [],
        retentions: rRet.items || [],
        access: rAcc.items || [],
        safeguards: rSaf.items || [],
        principals: rPri.items || []
      });
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    loadNotice(lang);
  }, [tenantId, lang]);

  useEffect(() => {
    loadRopaForReport();
  }, [tenantId]);

  const allowedEntities = useMemo(() => {
    if (!allowedEntityIds) return ropa.entities;
    return ropa.entities.filter((e) => allowedEntityIds.has(e.entity_id));
  }, [ropa.entities, allowedEntityIds]);

  useEffect(() => {
    if (allowedEntities.length > 0 && entityFilter === "ALL") {
      setEntityFilter(allowedEntities[0].entity_id);
    }
  }, [allowedEntities, entityFilter]);

  const availableCompanies = useMemo(() => {
    return ropa.companies.filter((c) => {
      if (allowedEntityIds && !allowedEntityIds.has(c.entity_id)) return false;
      if (entityFilter !== "ALL" && c.entity_id !== entityFilter) return false;
      return true;
    });
  }, [ropa.companies, allowedEntityIds, entityFilter]);

  const scoped = useMemo(() => {
    const match = (item) => {
      if (allowedEntityIds && item.entity_id && !allowedEntityIds.has(item.entity_id)) return false;
      if (entityFilter !== "ALL" && item.entity_id && item.entity_id !== entityFilter) return false;
      if (companyFilter !== "ALL" && item.company_id && item.company_id !== companyFilter) return false;
      return true;
    };
    const selectedEntity =
      allowedEntities.find((e) => e.entity_id === entityFilter) || allowedEntities[0] || null;
    const selectedCompany =
      availableCompanies.find((c) => c.company_id === companyFilter) || null;
    const catalog = ropa.catalog.filter(match);
    const processes = ropa.processes.filter(match);
    const purposes = ropa.purposes.filter(match);
    const processors = ropa.processors.filter(match);
    const retentions = ropa.retentions.filter(match);
    const access = ropa.access.filter(match);
    const safeguards = ropa.safeguards.filter(match);
    const principals = ropa.principals.filter(match);

    // Group catalog fields dynamically by their Origin Process (like the .docx Category table)
    const catGroupMap = new Map();
    catalog.forEach((cat) => {
      const raw = String(cat.data_element_name || "");
      const cleanName = raw.replace(/\s*\[.*?\]\s*/g, "").trim();
      const isOptional = /Optional/i.test(raw);
      const procIds = String(cat.process_id || "")
        .split(",")
        .map((s) => s.trim())
        .filter((s) => s && s !== "UNASSIGNED");
      const originPid = procIds[0] || "GENERAL";
      const procObj = processes.find((p) => p.process_id === originPid);
      const catTitle = procObj?.process_name || "General Information";
      if (!catGroupMap.has(originPid)) {
        const matchedPur = purposes.find((p) => String(p.purpose_description || "").includes(originPid) || String(p.purpose_description || "").includes(cat.item_id));
        const purDesc = matchedPur
          ? String(matchedPur.purpose_description || "").replace(/\s*\[.*?\]\s*/g, "").trim()
          : `To process and manage ${catTitle.toLowerCase()} for ${serviceCycle}.`;
        catGroupMap.set(originPid, {
          id: originPid,
          category: catTitle,
          purpose: purDesc,
          reqFields: [],
          optFields: []
        });
      }
      const grp = catGroupMap.get(originPid);
      if (isOptional) grp.optFields.push(cleanName);
      else grp.reqFields.push(cleanName);
    });

    const categoryRows = Array.from(catGroupMap.values()).map((g) => {
      const allFields = [...g.reqFields, ...g.optFields];
      let reqLabel = "Required";
      if (g.reqFields.length === 0) reqLabel = "Optional";
      else if (g.optFields.length > 0) reqLabel = `${g.reqFields.join(", ")} required; others optional`;
      return {
        id: g.id,
        category: g.category,
        fieldsText: allFields.join(", "),
        purpose: g.purpose,
        reqLabel
      };
    });

    const hasMinors =
      Boolean(selectedEntity?.handles_minors) ||
      principals.some((p) => Boolean(p.is_minor_category));

    const requiredPurposes = purposes.filter((p) => p.is_mandatory);
    const optionalPurposes = purposes.filter((p) => !p.is_mandatory);

    return {
      selectedEntity,
      selectedCompany,
      catalog,
      categoryRows,
      purposes,
      requiredPurposes,
      optionalPurposes,
      processors,
      retentions,
      access,
      safeguards,
      principals,
      hasMinors
    };
  }, [ropa, allowedEntities, availableCompanies, allowedEntityIds, entityFilter, companyFilter, serviceCycle]);

  const handleSaveNotice = async (e) => {
    e.preventDefault();
    setSavingNotice(true);
    try {
      const res = await fetch(`${API_BASE}/dpdp/notice`, {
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
      const j = await res.json();
      if (res.ok && j.success !== false) {
        addToast(`Saved Section 5 Notice (${lang.toUpperCase()})`, "success");
        loadNotice(lang);
        setShowAuthorForm(false);
      } else {
        addToast(j.message || "Failed to save notice", "error");
      }
    } catch (_) {
      addToast("Error saving notice", "error");
    } finally {
      setSavingNotice(false);
    }
  };

  const handlePrintReport = () => {
    if (!reportRef.current) return;
    const win = window.open("", "_blank", "width=960,height=800");
    if (!win) {
      addToast("Please allow pop-ups to print/save PDF", "warning");
      return;
    }
    const orgTitle =
      scoped.selectedCompany?.company_name ||
      scoped.selectedEntity?.entity_name ||
      client?.client_name ||
      "Organization";
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${orgTitle} - DPDP Notice and Consent (${versionTag})</title>
          <style>
            @page { size: A4; margin: 18mm 18mm 20mm 18mm; }
            * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }
            body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; color: #1E293B; line-height: 1.5; max-width: 740px; margin: 0 auto; padding: 24px 16px; font-size: 10.5pt; background: #FFFFFF; }
            h1 { font-size: 14pt; font-weight: 700; color: #1B365D; margin: 0 0 6px; padding-bottom: 6px; border-bottom: 1.5px solid #1B365D; }
            h2 { font-size: 12.5pt; font-weight: 700; color: #1B365D; margin: 18px 0 8px; padding-bottom: 4px; border-bottom: 1px solid #CBD5E1; }
            h3 { font-size: 11pt; font-weight: 700; color: #1B365D; margin: 14px 0 5px; }
            p { margin: 4px 0 8px; }
            table { width: 100%; border-collapse: collapse; margin: 8px 0 14px; font-size: 9.5pt; }
            th, td { border: 1px solid #94A3B8; padding: 6px 8px; text-align: left; vertical-align: top; }
            th { background-color: #1B365D !important; color: #FFFFFF !important; font-weight: 700; }
            tbody tr:nth-child(even) td { background-color: #F8FAFC; }
            tr { page-break-inside: avoid; break-inside: avoid; }
            ul { margin: 4px 0 10px 20px; padding: 0; list-style-type: disc; }
            li { margin-bottom: 4px; }
            .part-b-section { padding-top: 14px; margin-top: 16px; border-top: 1.5px solid #1B365D; }
            .confirm-box { border: 1px solid #CBD5E1; background-color: #F1F5F9 !important; padding: 10px 14px; margin: 12px 0; page-break-inside: avoid; break-inside: avoid; }
            @media print { body { padding: 0; max-width: 100%; } }
          </style>
        </head>
        <body>${reportRef.current.innerHTML}</body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const handleDownloadWord = () => {
    if (!reportRef.current) return;
    const orgSlug = (
      scoped.selectedCompany?.company_name ||
      scoped.selectedEntity?.entity_name ||
      "DPDP_Entity"
    )
      .replace(/[^a-zA-Z0-9]+/g, "_")
      .replace(/^_|_$/g, "");
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <title>DPDP Notice &amp; Consent</title>
        <!--[if gte mso 9]>
        <xml>
          <w:WordDocument>
            <w:View>Print</w:View>
            <w:Zoom>100</w:Zoom>
            <w:DoNotOptimizeForBrowser/>
          </w:WordDocument>
        </xml>
        <![endif]-->
        <style>
          @page WordSection1 { size: 595.3pt 841.9pt; margin: 54pt 54pt 54pt 54pt; mso-header-margin: 35.4pt; mso-footer-margin: 35.4pt; }
          div.WordSection1 { page: WordSection1; }
          body { font-family: Calibri, Arial, sans-serif; font-size: 10.5pt; line-height: 1.45; color: #1E293B; }
          h1 { font-size: 14pt; font-weight: bold; color: #1B365D; border-bottom: 1.5pt solid #1B365D; padding-bottom: 4pt; margin: 0 0 6pt 0; }
          h2 { font-size: 12.5pt; font-weight: bold; color: #1B365D; border-bottom: 1pt solid #CBD5E1; margin: 14pt 0 6pt 0; padding-bottom: 3pt; }
          h3 { font-size: 11pt; font-weight: bold; color: #1B365D; margin: 10pt 0 4pt 0; }
          p { margin: 3pt 0 6pt 0; }
          table { width: 100%; border-collapse: collapse; margin: 8pt 0 12pt 0; mso-table-lspace: 0pt; mso-table-rspace: 0pt; }
          th, td { border: 1pt solid #94A3B8; padding: 5pt 7pt; text-align: left; font-size: 9.5pt; vertical-align: top; }
          th { background-color: #1B365D; color: #FFFFFF; font-weight: bold; }
          ul { margin: 4pt 0 8pt 18pt; padding: 0; }
          li { margin-bottom: 3pt; }
          .confirm-box { border: 1pt solid #CBD5E1; background-color: #F1F5F9; padding: 8pt 10pt; margin-top: 10pt; }
          .part-b-section { margin-top: 14pt; padding-top: 10pt; border-top: 1.5pt solid #1B365D; }
        </style>
      </head>
      <body><div class="WordSection1">${reportRef.current.innerHTML}</div></body></html>`;
    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${orgSlug}_DPDP_Notice_and_Consent_${versionTag}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    addToast("Downloaded Word Approval Copy (.doc)", "success");
  };

  const fiduciaryName = scoped.selectedCompany
    ? `${scoped.selectedEntity?.entity_name || ""} — ${scoped.selectedCompany.company_name}`.replace(/^ — /, "")
    : scoped.selectedEntity?.entity_name || client?.entity_name || client?.client_name || "Data Fiduciary";

  const fiduciaryAddress =
    scoped.selectedCompany?.branch_locations ||
    scoped.selectedEntity?.registered_address ||
    "Registered Office Address";

  const dpoContact =
    scoped.selectedEntity?.privacy_contact ||
    `${client?.dpo_name || "Data Protection Officer"} (${client?.dpo_email || "dpo@organization.in"})`;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Languages}
        badge="Section 5 & 6 • Separate Consent Portal"
        title="Notices, 24 Languages & Approval Copy"
        description="Auto-generate full Part A (Privacy Notice) + Part B (Consent / VPC Form) reports for any Entity Group or edit multilingual Section 5 notices."
      />

      {/* Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-hairline pb-3">
        <button
          type="button"
          onClick={() => setActiveSubTab("report")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-sm text-xs font-medium transition-colors ${
            activeSubTab === "report"
              ? "bg-brand text-white"
              : "bg-surface border border-hairline text-ink-secondary hover:bg-hover"
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Notice & Consent Approval Report (Part A + Part B)</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab("multilingual")}
          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-sm text-xs font-medium transition-colors ${
            activeSubTab === "multilingual"
              ? "bg-brand text-white"
              : "bg-surface border border-hairline text-ink-secondary hover:bg-hover"
          }`}
        >
          <Languages className="w-4 h-4" />
          <span>Multilingual Notice Editor (24 Languages)</span>
        </button>
      </div>

      {/* TAB 1: AUTO-GENERATED PART A + PART B APPROVAL REPORT */}
      {activeSubTab === "report" && (
        <div className="space-y-4">
          {/* Controls & Export Bar */}
          <div className="bg-surface border border-hairline rounded p-4 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">Entity Group</label>
                <select
                  value={entityFilter}
                  onChange={(e) => {
                    setEntityFilter(e.target.value);
                    setCompanyFilter("ALL");
                  }}
                  className="w-full h-9 px-2.5 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary outline-none focus:border-brand"
                >
                  {(isSuper || allowedEntities.length > 1) && (
                    <option value="ALL">All Entity Groups ({allowedEntities.length})</option>
                  )}
                  {allowedEntities.map((ent) => (
                    <option key={ent.entity_id} value={ent.entity_id}>
                      {ent.entity_id} — {ent.entity_name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-ink-secondary mb-1">Company / Branch</label>
                <select
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary outline-none focus:border-brand"
                >
                  <option value="ALL">All Companies ({availableCompanies.length})</option>
                  {availableCompanies.map((cmp) => (
                    <option key={cmp.company_id} value={cmp.company_id}>
                      {cmp.company_id} — {cmp.company_name}
                    </option>
                  ))}
                </select>
              </div>

              <Input
                label="Notice Version"
                value={versionTag}
                onChange={(e) => setVersionTag(e.target.value)}
                placeholder="v1.0"
              />
              <Input
                label="Effective Date"
                type="date"
                value={effectiveDate}
                onChange={(e) => setEffectiveDate(e.target.value)}
              />
              <Input
                label="Portal URL / Service Cycle"
                value={serviceCycle}
                onChange={(e) => setServiceCycle(e.target.value)}
                placeholder="2027-28 Admission / Service"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-hairline">
              <div className="flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <Badge variant={scoped.hasMinors ? "warning" : "accent"}>
                  {scoped.hasMinors ? "Section 9 Minor & Parental VPC Active" : "Standard Adult Consent"}
                </Badge>
                <span>
                  {scoped.catalog.length} PII Fields • {scoped.purposes.length} Purposes •{" "}
                  {scoped.processors.length} Vendors • {scoped.safeguards.length} Safeguards
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button variant="secondary" size="sm" onClick={loadRopaForReport} loading={loadingReport}>
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Live Data</span>
                </Button>
                <Button variant="secondary" size="sm" onClick={handleDownloadWord}>
                  <Download className="w-3.5 h-3.5" />
                  <span>Download Word (.doc)</span>
                </Button>
                <Button size="sm" onClick={handlePrintReport}>
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print / Save PDF</span>
                </Button>
              </div>
            </div>
          </div>

          {/* Printable Statutory Document */}
          <div
            ref={reportRef}
            className="bg-white text-slate-900 border border-slate-300 rounded-sm p-8 sm:p-12 shadow-soft max-w-[820px] mx-auto space-y-5 text-[13.5px] leading-relaxed"
            style={{ fontFamily: "Calibri, 'Segoe UI', Arial, sans-serif" }}
          >
            {/* Document Header (Matches Official Approval Copy .docx Template) */}
            <div className="border-b-2 border-[#1B365D] pb-4 space-y-1.5">
              <h1 className="text-lg sm:text-xl font-bold uppercase tracking-tight text-[#0F2942]">
                {fiduciaryName} – DPDP Notice and Consent
              </h1>
              <div className="text-xs text-slate-600">
                Draft prepared {effectiveDate} • Version <strong>{versionTag}</strong>, effective <strong>{effectiveDate}</strong> • {serviceCycle}
              </div>
              <div className="text-xs font-medium text-[#1B365D] pt-0.5">
                Language: English | मराठी | ગુજરાતી | हिन्दी (+ 20 Scheduled Languages)
              </div>
            </div>

            {/* PART A */}
            <div className="space-y-5">
              <h2 className="text-base font-bold text-[#1B365D] border-b border-slate-300 pb-1.5">
                Part A – Privacy notice {scoped.hasMinors ? "for admission / minor applicants" : "(Section 5, DPDP Act 2023)"}
              </h2>

              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-900">1. Who we are</h3>
                <p className="text-slate-700">
                  <strong>{fiduciaryName}</strong>, located at <strong>{fiduciaryAddress}</strong>, is the{" "}
                  <strong>Data Fiduciary</strong> for the personal data collected on <strong>{portalUrl}</strong> for{" "}
                  <strong>{serviceCycle}</strong>.
                </p>
                <p className="text-slate-700">
                  For any question about this notice, contact our Grievance Officer / Data Protection Contact:{" "}
                  <strong>{dpoContact}</strong>.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-900">2. Who this notice is for</h3>
                {scoped.hasMinors ? (
                  <p className="text-slate-700">
                    This notice is for the <strong>parent or lawful guardian</strong> applying on behalf of a child
                    under 18 (Section 9, DPDP Act 2023). Because the applicant is under 18, we will not process any
                    personal data until you, as parent or lawful guardian (at least 18 years old), have given{" "}
                    <strong>Verifiable Parental Consent (VPC)</strong>.
                  </p>
                ) : (
                  <p className="text-slate-700">
                    This notice applies to Data Principals ({scoped.principals.map((p) => String(p.category_name || "").replace(/\s*\[.*?\]\s*$/g, "")).join(", ") || "Users / Employees / Customers"})
                    whose personal data is processed through this portal.
                  </p>
                )}
              </section>

              <section className="space-y-2.5">
                <h3 className="font-bold text-slate-900">3. The personal data we collect and why</h3>
                <div className="overflow-x-auto border border-slate-300">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr bgcolor="#1B365D" style={{ backgroundColor: "#1B365D", color: "#FFFFFF" }}>
                        <th bgcolor="#1B365D" className="py-2.5 px-3 font-semibold border border-[#1B365D] w-[20%]" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Category</th>
                        <th bgcolor="#1B365D" className="py-2.5 px-3 font-semibold border border-[#1B365D] w-[30%]" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Personal data collected</th>
                        <th bgcolor="#1B365D" className="py-2.5 px-3 font-semibold border border-[#1B365D] w-[30%]" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Purpose</th>
                        <th bgcolor="#1B365D" className="py-2.5 px-3 font-semibold border border-[#1B365D] w-[20%]" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Required or optional</th>
                      </tr>
                    </thead>
                    <tbody>
                      {scoped.categoryRows.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="py-3 px-3 text-slate-500 italic border border-slate-200">
                            No PII fields cataloged yet for this Entity Group in Form 02.
                          </td>
                        </tr>
                      ) : (
                        <>
                          {scoped.categoryRows.map((row) => (
                            <tr key={row.id} className="even:bg-slate-50">
                              <td className="py-2 px-3 font-semibold text-slate-900 border border-slate-200">{row.category}</td>
                              <td className="py-2 px-3 text-slate-800 border border-slate-200">{row.fieldsText}</td>
                              <td className="py-2 px-3 text-slate-700 border border-slate-200">{row.purpose}</td>
                              <td className="py-2 px-3 text-slate-800 border border-slate-200">{row.reqLabel}</td>
                            </tr>
                          ))}
                          <tr className="even:bg-slate-50">
                            <td className="py-2 px-3 font-semibold text-slate-900 border border-slate-200">Declarations and consent records</td>
                            <td className="py-2 px-3 text-slate-800 border border-slate-200">Your answers to each declaration and consent, with the date, time and IP address at which you gave them</td>
                            <td className="py-2 px-3 text-slate-700 border border-slate-200">To prove that you received this notice and gave consent, as the law requires</td>
                            <td className="py-2 px-3 text-slate-800 border border-slate-200">Required</td>
                          </tr>
                        </>
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-slate-600">
                  Items marked <strong>Required</strong> must be completed for the application/service to proceed. You
                  may leave <strong>Optional</strong> items blank; this will not affect consideration.
                </p>
              </section>

              <section className="space-y-1">
                <h3 className="font-bold text-slate-900">4. What we will not do</h3>
                <ul className="list-disc pl-5 text-slate-700 space-y-1 text-xs sm:text-sm">
                  <li>We will not sell your or your child&apos;s personal data.</li>
                  <li>We will not use personal data for advertising, and we will not direct any advertising at children.</li>
                  <li>We will not track, profile, or monitor behaviour through this portal.</li>
                  <li>We will not use the data for any purpose other than those listed above without a fresh notice and your consent.</li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-900">5. Who we share it with</h3>
                <p className="text-slate-700 text-xs sm:text-sm">
                  We share personal data only with service providers who process it on our behalf, under written contracts (DPAs) that require them to protect it and use it only on our instructions:
                </p>
                <ul className="list-disc pl-5 text-slate-700 space-y-1 text-xs sm:text-sm">
                  {scoped.processors.length === 0 ? (
                    <li>No external processors configured in Form 10.</li>
                  ) : (
                    scoped.processors.map((p) => {
                      const cleanSvc = String(p.service_provided || "").replace(/\s*\[.*?\]\s*/g, "").trim();
                      return (
                        <li key={p.processor_id}>
                          <strong>{p.processor_name}</strong> — {cleanSvc} ({p.country_hosted || p.data_residency || "India"})
                        </li>
                      );
                    })
                  )}
                  <li>We will disclose data to a government authority, court, or regulator only where the law requires it.</li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-900">6. How long we keep it</h3>
                <ul className="list-disc pl-5 text-slate-700 space-y-1 text-xs sm:text-sm">
                  {scoped.retentions.length === 0 ? (
                    <li>Retention &amp; disposal schedules follow Form 08 statutory retention periods.</li>
                  ) : (
                    scoped.retentions.map((r) => (
                      <li key={r.rule_id}>
                        <strong>{r.data_category}</strong> ({r.trigger_event || "Purpose Completed"}): kept for{" "}
                        <strong>{r.retention_months} months</strong>, then erased via <strong>{r.disposal_method}</strong>.
                      </li>
                    ))
                  )}
                  <li>Consent records and security logs: kept for at least 1 year, as the DPDP Rules require, and then deleted.</li>
                </ul>
              </section>

              <section className="space-y-1">
                <h3 className="font-bold text-slate-900">7. Your rights</h3>
                <ul className="list-disc pl-5 text-slate-700 space-y-1 text-xs sm:text-sm">
                  <li>Withdraw consent at any time, as easily as you gave it. Processing done before withdrawal remains lawful.</li>
                  <li>Get a summary of the personal data we hold, how we have processed it, and with whom we have shared it.</li>
                  <li>Correct, complete, update, or erase your or your child&apos;s personal data.</li>
                  <li>Raise a grievance with us. We will respond within 15 days, and in any case within 90 days.</li>
                  <li>Nominate another person under Section 14 to exercise these rights on your passing away or becoming incapacitated.</li>
                </ul>
              </section>

              <section className="space-y-1">
                <h3 className="font-bold text-slate-900">8. How to use your rights &amp; 9. Complaints to the Data Protection Board</h3>
                <p className="text-slate-700 text-xs sm:text-sm">
                  Use the <strong>User Privacy Center (My Privacy)</strong> page on the portal to withdraw consent, download
                  data, correct details, or raise a request, or contact <strong>{dpoContact}</strong>. If you are not satisfied
                  with our response, you may complain to the <strong>Data Protection Board of India</strong>.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-bold text-slate-900">10. How we protect your data</h3>
                <ul className="list-disc pl-5 text-slate-700 space-y-1 text-xs sm:text-sm">
                  {scoped.safeguards.length === 0 ? (
                    <li>Encryption in transit &amp; at rest, role-based access control (RBAC), MFA, and access logs.</li>
                  ) : (
                    scoped.safeguards.map((s) => (
                      <li key={s.safeguard_id}>
                        <strong>{s.safeguard_title}</strong> ({s.control_type} • {s.implementation_status})
                      </li>
                    ))
                  )}
                  {scoped.access.length > 0 && (
                    <li>
                      Role-Based Access Controls: {scoped.access.map((a) => `${a.role_name} (${a.access_permission || a.permission_level || "RBAC"})`).join(", ")}.
                    </li>
                  )}
                </ul>
              </section>

              <section className="space-y-1">
                <h3 className="font-bold text-slate-900">11. Changes to this notice</h3>
                <p className="text-slate-700 text-xs sm:text-sm">
                  Current Version: <strong>{versionTag}</strong> (effective <strong>{effectiveDate}</strong>). If we change
                  this notice in a way that affects how your data is used, we will show the new version and ask for fresh consent where needed.
                </p>
              </section>
            </div>

            {/* PART B */}
            <div className="part-b-section space-y-4 pt-5 border-t-2 border-[#1B365D]">
              <h2 className="text-base font-bold text-[#1B365D] border-b border-slate-300 pb-1.5">
                Part B – {scoped.hasMinors ? "Parental consent form (Section 6 & Section 9 VPC)" : "Unbundled consent form (Section 6)"}
              </h2>
              <p className="text-xs text-slate-600">
                Shown immediately after the notice, before any application field opens. No box is ticked by default. Each optional consent is separate and can be left unticked without affecting the application.
              </p>

              <div className="space-y-2">
                <div className="font-bold text-xs text-slate-900">Step 1 – About you, the person giving consent</div>
                <table className="w-full text-left text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr bgcolor="#1B365D" style={{ backgroundColor: "#1B365D", color: "#FFFFFF" }}>
                      <th bgcolor="#1B365D" className="py-2 px-3 font-semibold border border-[#1B365D] w-1/2" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Field</th>
                      <th bgcolor="#1B365D" className="py-2 px-3 font-semibold border border-[#1B365D] w-1/2" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Entry</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="even:bg-slate-50"><td className="py-1.5 px-3 border border-slate-200">Your full name</td><td className="py-1.5 px-3 border border-slate-200 text-slate-500">[text]</td></tr>
                    <tr className="even:bg-slate-50"><td className="py-1.5 px-3 border border-slate-200">Your relationship to the applicant</td><td className="py-1.5 px-3 border border-slate-200 text-slate-600">{scoped.hasMinors ? "Mother / Father / Lawful guardian" : "Self / Authorized Representative"}</td></tr>
                    <tr className="even:bg-slate-50"><td className="py-1.5 px-3 border border-slate-200">Mobile number</td><td className="py-1.5 px-3 border border-slate-200 text-slate-500">[verified by OTP]</td></tr>
                    <tr className="even:bg-slate-50"><td className="py-1.5 px-3 border border-slate-200">Email address</td><td className="py-1.5 px-3 border border-slate-200 text-slate-500">[verified by link or OTP]</td></tr>
                    {scoped.hasMinors && (
                      <>
                        <tr className="even:bg-slate-50"><td className="py-1.5 px-3 border border-slate-200">Applicant&apos;s full name</td><td className="py-1.5 px-3 border border-slate-200 text-slate-500">[text]</td></tr>
                        <tr className="even:bg-slate-50"><td className="py-1.5 px-3 border border-slate-200">Guardianship document (lawful guardians only)</td><td className="py-1.5 px-3 border border-slate-200 text-slate-500">[upload: court order or other legal document]</td></tr>
                      </>
                    )}
                  </tbody>
                </table>
              </div>

              <div className="space-y-1 text-xs">
                <div className="font-bold text-slate-900">Step 2 – Verify that you are an adult{scoped.hasMinors ? " and the child's parent or guardian" : ""}</div>
                <p className="text-slate-700">
                  {scoped.hasMinors
                    ? "1. Upload a government photo ID (masked Aadhaar, PAN card, passport, driving licence or voter ID) or verify via DigiLocker. Staff check it and delete the verification copy as per retention schedule."
                    : "Verify Principal identity via OTP / Government Photo ID."}
                </p>
              </div>

              <div className="space-y-3 text-xs">
                <div className="font-bold text-slate-900">Step 3 – Declarations and consent</div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-700">Required to proceed</div>
                  <div className="flex items-start gap-2">
                    <span className="font-mono">☐</span>
                    <span>I have read and understood the Privacy Notice (version {versionTag}) in the language of my choice.</span>
                  </div>
                  {scoped.hasMinors && (
                    <div className="flex items-start gap-2">
                      <span className="font-mono">☐</span>
                      <span>I am at least 18 years old, and I am the parent / lawful guardian of the applicant named above. The information I give will be true and complete.</span>
                    </div>
                  )}
                  {scoped.requiredPurposes.map((p) => {
                    const cleanDesc = String(p.purpose_description || "").replace(/\s*\[.*?\]\s*/g, "").trim();
                    return (
                      <div key={p.purpose_id} className="flex items-start gap-2">
                        <span className="font-mono">☐</span>
                        <span>
                          <strong>Consent to process ({p.purpose_code}):</strong> I consent to <strong>{fiduciaryName}</strong> processing personal data for {cleanDesc}.
                        </span>
                      </div>
                    );
                  })}
                </div>

                {scoped.optionalPurposes.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-200">
                    <div className="font-semibold text-slate-700">
                      Optional – tick only if you agree
                    </div>
                    {scoped.optionalPurposes.map((p) => {
                      const cleanDesc = String(p.purpose_description || "").replace(/\s*\[.*?\]\s*/g, "").trim();
                      return (
                        <div key={p.purpose_id} className="flex items-start gap-2">
                          <span className="font-mono">☐</span>
                          <span>
                            <strong>{p.purpose_code}:</strong> {cleanDesc}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="space-y-2 text-xs">
                <div className="font-bold text-slate-900">Step 4 – Confirm</div>
                <div className="flex flex-wrap gap-3 py-1">
                  <span className="px-3 py-1.5 font-semibold rounded-sm" style={{ backgroundColor: "#1B365D", color: "#FFFFFF" }}>[Give consent and continue]</span>
                  <span className="px-3 py-1.5 border border-slate-300 font-semibold rounded-sm" style={{ backgroundColor: "#F1F5F9", color: "#1E293B" }}>[Do not consent]</span>
                </div>
                <p className="text-slate-600">
                  To give your consent, enter the one-time password sent to your mobile number. If you choose &ldquo;Do not consent&rdquo;, no data will be saved and the application will not proceed.
                </p>

                <div className="confirm-box p-3.5 bg-slate-100 border border-slate-300 rounded-sm space-y-1">
                  <div className="font-bold text-slate-900">Confirmation shown and emailed after consent</div>
                  <div className="text-slate-700">Thank you. Your consent has been recorded.</div>
                  <div className="font-mono text-[11px] text-slate-700">
                    Consent reference: [auto-generated ID] · Given by: [name], [relationship] · Date and time: [timestamp] · Notice version: {versionTag} · Verification: [DigiLocker / ID upload] · Consents given: [list of ticked items]
                  </div>
                  <div className="text-slate-600 text-[11px]">
                    You can withdraw any of these consents at any time from User Privacy Center or by emailing {dpoContact}.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MULTILINGUAL NOTICE EDITOR (24 LANGUAGES) */}
      {activeSubTab === "multilingual" && (
        <div className="space-y-4">
          <div className="bg-surface border border-hairline rounded p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink-primary">
                Section 5 Multilingual Notice Editor
              </h2>
              <p className="text-xs text-ink-muted">
                Author and publish itemized Section 5 notices in English and Scheduled Indian Languages.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={lang}
                onChange={(e) => setLang(e.target.value)}
                className="h-8 px-2.5 rounded-sm bg-canvas border border-hairline text-xs text-ink-primary outline-none focus:border-brand"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.name}
                  </option>
                ))}
              </select>
              <Button
                variant={showAuthorForm ? "secondary" : "primary"}
                size="sm"
                onClick={() => setShowAuthorForm((s) => !s)}
              >
                {showAuthorForm ? (
                  <span>Cancel Authoring</span>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Author / Edit Notice</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {showAuthorForm && (
            <form
              onSubmit={handleSaveNotice}
              className="bg-surface border border-hairline border-l-4 border-l-brand rounded p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink-primary">
                  Authoring Notice for: {LANGUAGES.find((l) => l.code === lang)?.name}
                </h3>
                <Badge variant="accent">NOT-{lang.toUpperCase()}</Badge>
              </div>
              <Input
                label={`Notice Title (${lang.toUpperCase()})`}
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. गोपनीयता सूचना (Privacy Notice)"
              />
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-ink-secondary">
                  Notice Body (Plain Language / Markdown)
                </label>
                <textarea
                  rows={5}
                  required
                  value={newBody}
                  onChange={(e) => setNewBody(e.target.value)}
                  placeholder="State clearly what personal data is collected, for what purpose, and how consent can be withdrawn..."
                  className="w-full p-3 rounded-sm bg-canvas border border-hairline text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setShowAuthorForm(false)}>
                  Cancel
                </Button>
                <Button type="submit" size="sm" loading={savingNotice}>
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Save & Publish Notice</span>
                </Button>
              </div>
            </form>
          )}

          {notice ? (
            <div className="bg-surface border border-hairline rounded p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-hairline">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-brand" />
                  <h3 className="text-base font-semibold text-ink-primary">{notice.title}</h3>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="accent">{notice.noticeId}</Badge>
                  <Badge variant="neutral">{notice.versionTag}</Badge>
                  <Badge variant="success">{notice.languageCode?.toUpperCase()}</Badge>
                </div>
              </div>
              <p className="text-sm text-ink-secondary whitespace-pre-wrap leading-relaxed">
                {notice.bodyMarkdown}
              </p>
              <div className="pt-3 border-t border-hairline text-xs text-ink-muted flex flex-wrap gap-4">
                <span>DPO: {notice.dpoName || client?.dpo_name || "—"}</span>
                <span>Email: {notice.dpoEmail || client?.dpo_email || "—"}</span>
              </div>
            </div>
          ) : (
            <div className="bg-surface border border-dashed border-hairline rounded p-8 text-center space-y-2">
              <p className="text-sm font-medium text-ink-primary">
                No notice published yet for {LANGUAGES.find((l) => l.code === lang)?.name}.
              </p>
              <p className="text-xs text-ink-muted">
                Click &ldquo;Author / Edit Notice&rdquo; above to create and publish one.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
