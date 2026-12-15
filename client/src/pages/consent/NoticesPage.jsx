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

export default function NoticesPage({ tenantId, client, currentUser }) {
  const { addToast } = useToast();
  const [activeSubTab, setActiveSubTab] = useState("report");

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
      const [rEnt, rCmp, rCat, rPur, rProc, rRet, rAcc, rSaf, rPri] = await Promise.all([
        fetch(`${API_BASE}/dpdp/ropa/entity?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/company?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/catalog?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/purpose?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/processor?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/retention?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/access-matrix?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/security-safeguard?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/principal-category?${q}`).then((r) => r.json()).catch(() => ({}))
      ]);
      setRopa({
        entities: rEnt.items || [],
        companies: rCmp.items || [],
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
    const purposes = ropa.purposes.filter(match);
    const processors = ropa.processors.filter(match);
    const retentions = ropa.retentions.filter(match);
    const access = ropa.access.filter(match);
    const safeguards = ropa.safeguards.filter(match);
    const principals = ropa.principals.filter(match);

    const hasMinors =
      Boolean(selectedEntity?.handles_minors) ||
      principals.some((p) => Boolean(p.is_minor_category));

    const requiredPurposes = purposes.filter((p) => p.is_mandatory);
    const optionalPurposes = purposes.filter((p) => !p.is_mandatory);

    return {
      selectedEntity,
      selectedCompany,
      catalog,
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
  }, [ropa, allowedEntities, availableCompanies, allowedEntityIds, entityFilter, companyFilter]);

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
            body { font-family: 'Segoe UI', Arial, sans-serif; color: #1E242B; line-height: 1.55; padding: 36px; max-width: 880px; margin: 0 auto; font-size: 13px; }
            h1 { font-size: 19px; color: #0F766E; border-bottom: 2px solid #0F766E; padding-bottom: 8px; margin-bottom: 12px; }
            h2 { font-size: 15px; color: #0F766E; margin-top: 22px; margin-bottom: 8px; border-bottom: 1px solid #CCC6B8; padding-bottom: 4px; }
            h3 { font-size: 13.5px; color: #1E242B; margin-top: 14px; margin-bottom: 4px; }
            table { width: 100%; border-collapse: collapse; margin: 10px 0 16px; font-size: 12px; }
            th, td { border: 1px solid #CCC6B8; padding: 7px 9px; text-align: left; vertical-align: top; }
            th { background: #E3DFD6; font-weight: 600; }
            ul { margin: 6px 0 12px 18px; }
            li { margin-bottom: 4px; }
            .box { border: 1px solid #CCC6B8; background: #F6F4EF; padding: 12px; margin: 10px 0; }
            .badge { display: inline-block; padding: 2px 6px; border: 1px solid #CCC6B8; font-size: 11px; font-weight: 600; }
            @media print { body { padding: 16px; } }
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
      <head><meta charset="utf-8"><title>DPDP Notice & Consent</title>
      <style>
        body { font-family: Calibri, Arial, sans-serif; font-size: 11pt; color: #1E242B; }
        h1 { font-size: 15pt; color: #0F766E; }
        h2 { font-size: 13pt; color: #0F766E; border-bottom: 1px solid #CCC6B8; }
        table { width: 100%; border-collapse: collapse; margin: 8px 0; }
        th, td { border: 1px solid #999; padding: 6px; text-align: left; font-size: 10pt; }
        th { background: #E3DFD6; }
      </style></head>
      <body>${reportRef.current.innerHTML}</body></html>`;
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
            className="bg-surface border border-hairline rounded p-6 sm:p-8 space-y-6 text-sm text-ink-primary leading-relaxed"
          >
            {/* Document Header */}
            <div className="border-b-2 border-brand pb-4">
              <div className="text-xs font-mono uppercase tracking-wider text-brand">
                DPDP Act 2023 • Approval Copy • {versionTag} • Effective {effectiveDate}
              </div>
              <h1 className="text-xl sm:text-2xl font-semibold text-ink-primary mt-1">
                {fiduciaryName} — DPDP Privacy Notice & Consent
              </h1>
              <p className="text-xs text-ink-muted mt-1">
                Languages Available: English | मराठी | ગુજરાતી | हिन्दी (+ 20 Scheduled Languages) • Cycle: {serviceCycle}
              </p>
            </div>

            {/* PART A */}
            <div className="space-y-5">
              <h2 className="text-base font-semibold text-brand border-b border-hairline pb-1.5">
                Part A – Privacy Notice (Section 5, DPDP Act 2023)
              </h2>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-ink-primary">1. Who we are</h3>
                <p className="text-ink-secondary">
                  <strong>{fiduciaryName}</strong>, located at <strong>{fiduciaryAddress}</strong>, is the{" "}
                  <strong>Data Fiduciary</strong> for personal data collected on <strong>{portalUrl}</strong> for{" "}
                  <strong>{serviceCycle}</strong>.
                </p>
                <p className="text-ink-secondary">
                  For any question about this notice, contact our Grievance Officer / Data Protection Contact:{" "}
                  <strong>{dpoContact}</strong>.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-ink-primary">2. Who this notice is for</h3>
                {scoped.hasMinors ? (
                  <p className="text-ink-secondary">
                    This notice applies to the <strong>parent or lawful guardian</strong> acting on behalf of a child
                    under 18 years of age (Section 9, DPDP Act 2023). Because the Data Principal is a minor, we will
                    not process any personal data until the parent or lawful guardian (aged 18+) provides{" "}
                    <strong>Verifiable Parental Consent (VPC)</strong>.
                  </p>
                ) : (
                  <p className="text-ink-secondary">
                    This notice applies to Data Principals ({scoped.principals.map((p) => p.category_name).join(", ") || "Users / Employees / Customers"})
                    whose personal data is processed through this portal.
                  </p>
                )}
              </section>

              <section className="space-y-2">
                <h3 className="font-semibold text-ink-primary">3. The personal data we collect and why</h3>
                <div className="overflow-x-auto border border-hairline rounded-sm">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-subtle text-ink-secondary uppercase tracking-wider border-b border-hairline">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Field ID & Sensitivity</th>
                        <th className="py-2.5 px-3 font-semibold">Personal Data Collected</th>
                        <th className="py-2.5 px-3 font-semibold">Storage / Control</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {scoped.catalog.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-3 px-3 text-ink-muted italic">
                            No PII fields cataloged yet for this Entity Group in Form 02.
                          </td>
                        </tr>
                      ) : (
                        scoped.catalog.map((cat) => (
                          <tr key={cat.item_id}>
                            <td className="py-2 px-3 font-mono font-medium">
                              {cat.item_id} ({cat.classification_level || "STANDARD"})
                            </td>
                            <td className="py-2 px-3">{cat.data_element_name}</td>
                            <td className="py-2 px-3 font-mono">{cat.storage_control || "ENCRYPTED_TEXT"}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto border border-hairline rounded-sm mt-2">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-subtle text-ink-secondary uppercase tracking-wider border-b border-hairline">
                      <tr>
                        <th className="py-2.5 px-3 font-semibold">Purpose Code</th>
                        <th className="py-2.5 px-3 font-semibold">Purpose Description & Lawful Basis</th>
                        <th className="py-2.5 px-3 font-semibold">Required / Optional</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-hairline">
                      {scoped.purposes.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-3 px-3 text-ink-muted italic">
                            No purposes configured yet for this Entity Group in Form 07.
                          </td>
                        </tr>
                      ) : (
                        scoped.purposes.map((pur) => (
                          <tr key={pur.purpose_id}>
                            <td className="py-2 px-3 font-mono font-medium">{pur.purpose_code}</td>
                            <td className="py-2 px-3">
                              {pur.purpose_description} <span className="text-ink-muted">({pur.lawful_basis})</span>
                            </td>
                            <td className="py-2 px-3 font-semibold">
                              {pur.is_mandatory ? "Required" : "Optional"}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-ink-muted">
                  Items marked <strong>Required</strong> must be completed for the service/application to proceed. You
                  may leave <strong>Optional</strong> items blank without affecting consideration.
                </p>
              </section>

              <section className="space-y-1">
                <h3 className="font-semibold text-ink-primary">4. What we will not do</h3>
                <ul className="list-disc pl-5 text-ink-secondary space-y-1 text-xs sm:text-sm">
                  <li>We will not sell your or your child&apos;s personal data.</li>
                  <li>We will not use personal data for advertising, and we will not direct targeted ads at children.</li>
                  <li>We will not track, profile, or monitor behaviour through this portal.</li>
                  <li>We will not use data for any unlisted purpose without a fresh notice and your consent.</li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-ink-primary">5. Who we share it with (Data Processors & DPAs)</h3>
                <p className="text-ink-secondary text-xs sm:text-sm">
                  We share personal data only with service providers bound by written Data Processing Agreements (Form 10):
                </p>
                <ul className="list-disc pl-5 text-ink-secondary space-y-1 text-xs sm:text-sm">
                  {scoped.processors.length === 0 ? (
                    <li>No external processors configured in Form 10.</li>
                  ) : (
                    scoped.processors.map((p) => (
                      <li key={p.processor_id}>
                        <strong>{p.processor_name}</strong> — {p.service_provided} ({p.data_residency || "India"})
                      </li>
                    ))
                  )}
                  <li>Government authority, court, or regulator only where required by law.</li>
                </ul>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-ink-primary">6. How long we keep it (Retention & Erasure)</h3>
                <ul className="list-disc pl-5 text-ink-secondary space-y-1 text-xs sm:text-sm">
                  {scoped.retentions.length === 0 ? (
                    <li>Retention & disposal schedules follow Form 08 statutory retention periods.</li>
                  ) : (
                    scoped.retentions.map((r) => (
                      <li key={r.rule_id}>
                        <strong>{r.trigger_event}</strong>: retained for <strong>{r.retention_days} days</strong>, then{" "}
                        <strong>{r.disposal_action}</strong>.
                      </li>
                    ))
                  )}
                  <li>Consent records and security audit logs: kept for at least 1 year as required by DPDP Rules.</li>
                </ul>
              </section>

              <section className="space-y-1">
                <h3 className="font-semibold text-ink-primary">7. Your rights & duties (Sections 11–15)</h3>
                <ul className="list-disc pl-5 text-ink-secondary space-y-1 text-xs sm:text-sm">
                  <li>Withdraw consent at any time as easily as you gave it (processing before withdrawal remains lawful).</li>
                  <li>Request a summary of personal data held, processing activities, and processor sharing.</li>
                  <li>Correct, complete, update, or erase your personal data.</li>
                  <li>Raise a grievance with our DPO (response within 15 days, and in any case within 90 days).</li>
                  <li>Nominate another person under Section 14 to exercise these rights in case of incapacity or passing.</li>
                </ul>
              </section>

              <section className="space-y-1">
                <h3 className="font-semibold text-ink-primary">8. How to use your rights & 9. Data Protection Board</h3>
                <p className="text-ink-secondary text-xs sm:text-sm">
                  Use the <strong>User Privacy Center (My Privacy)</strong> on the portal to withdraw consent, export
                  data, or raise a DSR ticket, or contact <strong>{dpoContact}</strong>. If unsatisfied with our
                  grievance resolution, you may escalate to the <strong>Data Protection Board of India</strong>.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="font-semibold text-ink-primary">10. How we protect your data (Section 8(5))</h3>
                <ul className="list-disc pl-5 text-ink-secondary space-y-1 text-xs sm:text-sm">
                  {scoped.safeguards.length === 0 ? (
                    <li>Encryption in transit & at rest, role-based access control (RBAC), MFA, and access audit logs.</li>
                  ) : (
                    scoped.safeguards.map((s) => (
                      <li key={s.safeguard_id}>
                        <strong>{s.safeguard_title}</strong> ({s.control_type} • {s.implementation_status})
                      </li>
                    ))
                  )}
                  {scoped.access.length > 0 && (
                    <li>
                      Role-Based Access Controls: {scoped.access.map((a) => `${a.role_name} (${a.permission_level})`).join(", ")}.
                    </li>
                  )}
                </ul>
              </section>

              <section className="space-y-1">
                <h3 className="font-semibold text-ink-primary">11. Changes to this notice</h3>
                <p className="text-ink-secondary text-xs sm:text-sm">
                  Current Version: <strong>{versionTag}</strong> (effective <strong>{effectiveDate}</strong>). Any
                  material change will present an updated notice and request fresh consent where required.
                </p>
              </section>
            </div>

            {/* PART B */}
            <div className="space-y-4 pt-4 border-t-2 border-hairline">
              <h2 className="text-base font-semibold text-brand border-b border-hairline pb-1.5">
                Part B – {scoped.hasMinors ? "Parental Consent Form (Section 6 & Section 9 VPC)" : "Unbundled Consent Form (Section 6)"}
              </h2>
              <p className="text-xs text-ink-muted">
                Shown immediately after Part A, before any personal data field opens. No checkbox is pre-ticked by default.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-sm bg-canvas border border-hairline space-y-1.5 text-xs">
                  <div className="font-semibold text-ink-primary">Step 1 — About the Consenting Person</div>
                  <div className="text-ink-secondary">• Full Name & Relationship ({scoped.hasMinors ? "Mother / Father / Lawful Guardian" : "Self / Authorized Representative"})</div>
                  <div className="text-ink-secondary">• Mobile Number (OTP Verified) & Email Address</div>
                  {scoped.hasMinors && (
                    <div className="text-ink-secondary">• Child / Applicant Name & Guardianship Document (if legal guardian)</div>
                  )}
                </div>

                <div className="p-4 rounded-sm bg-canvas border border-hairline space-y-1.5 text-xs">
                  <div className="font-semibold text-ink-primary">Step 2 — Identity & Age Verification</div>
                  <div className="text-ink-secondary">
                    {scoped.hasMinors
                      ? "Verify adult status (18+) via Government Photo ID (Masked Aadhaar / PAN / Passport / DL) or DigiLocker. Verification copy deleted after check."
                      : "Verify Principal identity via OTP / SSO authentication."}
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-sm bg-canvas border border-hairline space-y-3 text-xs">
                <div className="font-semibold text-ink-primary">Step 3 — Declarations & Unbundled Consent</div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-ink-secondary uppercase tracking-wider text-[11px]">Required to Proceed</div>
                  <div className="flex items-start gap-2">
                    <span className="font-mono">[ ]</span>
                    <span>I have read and understood the Privacy Notice ({versionTag}) in the language of my choice.</span>
                  </div>
                  {scoped.hasMinors && (
                    <div className="flex items-start gap-2">
                      <span className="font-mono">[ ]</span>
                      <span>I am at least 18 years old and am the parent / lawful guardian of the minor named above.</span>
                    </div>
                  )}
                  {scoped.requiredPurposes.map((p) => (
                    <div key={p.purpose_id} className="flex items-start gap-2">
                      <span className="font-mono">[ ]</span>
                      <span>
                        <strong>{p.purpose_code}:</strong> {p.purpose_description}
                      </span>
                    </div>
                  ))}
                </div>

                {scoped.optionalPurposes.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-hairline">
                    <div className="font-semibold text-ink-secondary uppercase tracking-wider text-[11px]">
                      Optional — Tick Only If You Agree
                    </div>
                    {scoped.optionalPurposes.map((p) => (
                      <div key={p.purpose_id} className="flex items-start gap-2">
                        <span className="font-mono">[ ]</span>
                        <span>
                          <strong>{p.purpose_code}:</strong> {p.purpose_description}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-4 rounded-sm bg-subtle border border-hairline space-y-1.5 text-xs">
                <div className="font-semibold text-ink-primary">Step 4 — OTP Confirmation & Cryptographic Consent Receipt</div>
                <p className="text-ink-secondary">
                  Actions: <strong>[Give consent and continue]</strong> | <strong>[Do not consent]</strong>
                </p>
                <p className="font-mono text-[11px] text-ink-muted">
                  Receipt Format: Consent Reference ID • Given By • Timestamp • Notice Version ({versionTag}) • SHA-256 Hash • Granted Purposes
                </p>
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
