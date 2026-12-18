import React, { useEffect, useRef, useState } from "react";
import { API_BASE } from "../../config";
import { nextId } from "../../utils/id";
import { getMasterOptions, addMasterOption } from "../../utils/masterStore";
import { useToast } from "../../components/ui/Toast";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import Drawer from "../../components/ui/Drawer";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import PageHeader from "../../components/ui/PageHeader";
import { Plus, Search, Pencil, Trash2, UserCheck, Users, Eye, FileCheck2, Download, Printer, ShieldCheck, CheckCircle2, XCircle, ChevronDown } from "lucide-react";

const cleanDesc = (raw = "") => String(raw).replace(/\s*\[.*?\]\s*/g, "").trim();

const statusBadgeVariant = (st) => {
  if (st === "WITHDRAWN") return "danger";
  if (st === "PARTIAL_WITHDRAWAL") return "warning";
  return "success";
};

export default function PrivacyCenterTab({ tenantId, client, subTab: controlledSubTab, setSubTab: onSubTabChange }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const defaultUser = tenantId === "ST_PETER_SCHOOL" ? "STU_101" : "EMP_1001";
  const [internalSubTab, setInternalSubTab] = useState("all"); // all | lookup | nominees | verify
  const subTab = controlledSubTab || internalSubTab;
  const setSubTab = (next) => {
    setInternalSubTab(next);
    onSubTabChange?.(next);
  };
  const [allConsents, setAllConsents] = useState([]);
  const [consentSearch, setConsentSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [showAllVersions, setShowAllVersions] = useState(false);
  const [viewRecord, setViewRecord] = useState(null);
  const [verifyHashInput, setVerifyHashInput] = useState("");
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifying, setVerifying] = useState(false);
  const consentDocRef = useRef(null);

  const [user, setUser] = useState(defaultUser);
  const [status, setStatus] = useState(null);
  const [nominees, setNominees] = useState([]);
  const [nomDrawerOpen, setNomDrawerOpen] = useState(false);
  const [editingNomId, setEditingNomId] = useState(null);
  const [nomForm, setNomForm] = useState({ principal: defaultUser, name: "", relation: "Parent / Guardian", phone: "" });
  const [nomUserOpen, setNomUserOpen] = useState(false);
  const [nomUserSearch, setNomUserSearch] = useState("");
  const [addingRel, setAddingRel] = useState(false);
  const [newRelText, setNewRelText] = useState("");
  const [relVersion, setRelVersion] = useState(0);
  const nomUserDropRef = useRef(null);

  useEffect(() => {
    if (!nomUserOpen) return;
    const handleClickOutside = (e) => {
      if (nomUserDropRef.current && !nomUserDropRef.current.contains(e.target)) {
        setNomUserOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [nomUserOpen]);

  const loadAll = async (targetUser = user, selectNewId = null) => {
    try {
      const q = `tenant_id=${encodeURIComponent(tenantId)}`;
      const [resList, resConsent, resNom] = await Promise.all([
        fetch(`${API_BASE}/dpdp/consent/list?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/consent/status/${encodeURIComponent(targetUser)}?${q}`).then((r) => r.json()).catch(() => ({})),
        fetch(`${API_BASE}/dpdp/ropa/third-party?${q}`).then((r) => r.json()).catch(() => ({}))
      ]);
      if (resList.success) {
        const list = resList.records || [];
        setAllConsents(list);
        if (selectNewId) {
          const created = list.find((r) => r.consentId === selectNewId);
          if (created) setViewRecord(created);
        }
      }
      if (resConsent.success) setStatus(resConsent);
      if (resNom.success) setNominees(resNom.items || []);
    } catch (_) { }
  };

  useEffect(() => {
    const u = tenantId === "ST_PETER_SCHOOL" ? "STU_101" : "EMP_1001";
    setUser(u);
    setViewRecord(null);
    loadAll(u);
  }, [tenantId]);

  const handleRevoke = async (principalId, pid = null) => {
    const ok = await confirmAction({
      title: pid ? "Withdraw Consent Purpose?" : "Withdraw All Consents?",
      message: pid
        ? `This will create a new consent snapshot for ${principalId} with ${pid} withdrawn.`
        : `This will withdraw ALL consents for ${principalId} and create a new WITHDRAWN snapshot.`,
      confirmLabel: "Yes, Withdraw",
      variant: "warning"
    });
    if (!ok) return;
    const res = await fetch(`${API_BASE}/dpdp/consent/withdraw`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tenantId, principalId, purposeId: pid })
    });
    const j = await res.json();
    addToast(
      j.success
        ? `New consent snapshot #${j.withdrawal?.consentId} created (${j.withdrawal?.status})`
        : j.message || "Consent update failed",
      j.success ? "success" : "info"
    );
    loadAll(principalId, j.withdrawal?.consentId || null);
  };

  const handleVerifyHash = async (hashToVerify = verifyHashInput) => {
    const clean = String(hashToVerify || "").trim();
    if (!clean) return;
    setVerifyHashInput(clean);
    setVerifying(true);
    setVerifyResult(null);
    try {
      const res = await fetch(`${API_BASE}/dpdp/consent/verify/${encodeURIComponent(clean)}`);
      const j = await res.json();
      setVerifyResult(j);
      if (j.success && j.valid) {
        addToast("Receipt verified: Authentic & Untampered", "success");
      } else {
        addToast(j.message || "Receipt hash not found or tampered", "error");
      }
    } catch (_) {
      setVerifyResult({ success: false, valid: false, message: "Verification request failed" });
    } finally {
      setVerifying(false);
    }
  };

  const buildConsentDocHtml = (rec) => {
    const orgName = client?.entity_name || client?.client_name || tenantId;
    const givenList = (rec.items || []).filter((i) => i.isGranted).map((i) => i.purposeCode).join(", ") || "None (All Withdrawn)";
    const ts = rec.givenAt ? new Date(rec.givenAt).toLocaleString() : "—";
    const rowsHtml = (rec.items || [])
      .map(
        (item, idx) => `
      <tr style="background:${idx % 2 === 1 ? "#F8FAFC" : "#FFFFFF"};">
        <td style="border:1px solid #CBD5E1;padding:6pt 8pt;font-weight:bold;">${item.isGranted ? "&#9745;" : "&#9744;"} ${item.purposeCode}</td>
        <td style="border:1px solid #CBD5E1;padding:6pt 8pt;">${cleanDesc(item.description)}</td>
        <td style="border:1px solid #CBD5E1;padding:6pt 8pt;font-weight:bold;color:${item.isGranted ? "#065F46" : "#991B1B"};">${item.isGranted ? "Granted" : "Withdrawn / Not Granted"}</td>
      </tr>`
      )
      .join("");

    return `
      <h1 style="font-size:14pt;color:#1B365D;border-bottom:1.5pt solid #1B365D;padding-bottom:4pt;margin:0 0 8pt 0;">
        ${orgName} – Signed Consent Form &amp; Receipt
      </h1>
      <p style="font-size:10pt;color:#475569;margin:0 0 10pt 0;">
        DPDP Act 2023 (Sections 5, 6 &amp; 9) • Immutable Consent Snapshot #${rec.consentId} • Notice ${rec.noticeId} (${rec.noticeVersion})
      </p>
      <h3 style="font-size:11pt;color:#1B365D;margin:10pt 0 4pt 0;">Step 1 – About the Consenting Person &amp; Audit Metadata</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:12pt;">
        <thead>
          <tr bgcolor="#1B365D" style="background-color:#1B365D;color:#FFFFFF;">
            <th bgcolor="#1B365D" style="border:1px solid #1B365D;padding:6pt 8pt;text-align:left;color:#FFFFFF;width:38%;">Field</th>
            <th bgcolor="#1B365D" style="border:1px solid #1B365D;padding:6pt 8pt;text-align:left;color:#FFFFFF;width:62%;">Recorded Value</th>
          </tr>
        </thead>
        <tbody>
          <tr><td style="border:1px solid #CBD5E1;padding:5pt 8pt;">Consent Reference ID</td><td style="border:1px solid #CBD5E1;padding:5pt 8pt;font-family:Consolas,monospace;">#${rec.consentId}</td></tr>
          <tr style="background:#F8FAFC;"><td style="border:1px solid #CBD5E1;padding:5pt 8pt;">User / Data Principal ID</td><td style="border:1px solid #CBD5E1;padding:5pt 8pt;font-weight:bold;">${rec.principalId}</td></tr>
          <tr><td style="border:1px solid #CBD5E1;padding:5pt 8pt;">Minor / Guardian (Sec 9 VPC)</td><td style="border:1px solid #CBD5E1;padding:5pt 8pt;">${rec.isMinor ? `Minor (&lt;18) • Guardian: ${rec.guardianPrincipalId || "Parent / Guardian"}` : "Adult Data Principal"}</td></tr>
          <tr style="background:#F8FAFC;"><td style="border:1px solid #CBD5E1;padding:5pt 8pt;">Date &amp; Time</td><td style="border:1px solid #CBD5E1;padding:5pt 8pt;">${ts}</td></tr>
          <tr><td style="border:1px solid #CBD5E1;padding:5pt 8pt;">IP Address</td><td style="border:1px solid #CBD5E1;padding:5pt 8pt;font-family:Consolas,monospace;">${rec.ipAddress || "127.0.0.1"}</td></tr>
          <tr style="background:#F8FAFC;"><td style="border:1px solid #CBD5E1;padding:5pt 8pt;">Notice Version</td><td style="border:1px solid #CBD5E1;padding:5pt 8pt;">${rec.noticeId} (${rec.noticeVersion})</td></tr>
          <tr><td style="border:1px solid #CBD5E1;padding:5pt 8pt;">Consent Status</td><td style="border:1px solid #CBD5E1;padding:5pt 8pt;font-weight:bold;">${rec.status}</td></tr>
        </tbody>
      </table>

      <h3 style="font-size:11pt;color:#1B365D;margin:10pt 0 4pt 0;">Step 2 – Declarations &amp; Itemized Purposes</h3>
      <table style="width:100%;border-collapse:collapse;margin-bottom:12pt;">
        <thead>
          <tr bgcolor="#1B365D" style="background-color:#1B365D;color:#FFFFFF;">
            <th bgcolor="#1B365D" style="border:1px solid #1B365D;padding:6pt 8pt;text-align:left;color:#FFFFFF;width:30%;">Purpose</th>
            <th bgcolor="#1B365D" style="border:1px solid #1B365D;padding:6pt 8pt;text-align:left;color:#FFFFFF;width:48%;">Description</th>
            <th bgcolor="#1B365D" style="border:1px solid #1B365D;padding:6pt 8pt;text-align:left;color:#FFFFFF;width:22%;">Decision</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>

      <div style="border:1px solid #CBD5E1;background-color:#F1F5F9;padding:10pt 12pt;margin-top:10pt;">
        <div style="font-weight:bold;color:#0F172A;margin-bottom:4pt;">Confirmation &amp; Cryptographic Receipt</div>
        <div style="font-size:9.5pt;color:#334155;">
          Consent reference: <strong>#${rec.consentId}</strong> &middot; Principal: <strong>${rec.principalId}</strong> &middot;
          Date &amp; time: <strong>${ts}</strong> &middot; IP: <strong>${rec.ipAddress || "127.0.0.1"}</strong> &middot;
          Notice version: <strong>${rec.noticeVersion}</strong> &middot; Consents granted: <strong>${givenList}</strong>
        </div>
        <div style="font-family:Consolas,monospace;font-size:8.5pt;color:#1B365D;margin-top:6pt;word-break:break-all;">
          SHA-256 Signature: ${rec.signature}
        </div>
      </div>`;
  };

  const handleDownloadConsentWord = (rec) => {
    const html = `
      <html xmlns:o="urn:schemas-microsoft-com:office:office"
            xmlns:w="urn:schemas-microsoft-com:office:word"
            xmlns="http://www.w3.org/TR/REC-html40">
      <head>
        <meta charset="utf-8">
        <title>Consent Receipt #${rec.consentId}</title>
        <!--[if gte mso 9]><xml><w:WordDocument><w:View>Print</w:View><w:Zoom>100</w:Zoom><w:DoNotOptimizeForBrowser/></w:WordDocument></xml><![endif]-->
        <style>
          @page WordSection1 { size: 595.3pt 841.9pt; margin: 54pt 54pt 54pt 54pt; }
          div.WordSection1 { page: WordSection1; }
          body { font-family: Calibri, Arial, sans-serif; font-size: 10.5pt; color: #1E293B; line-height: 1.45; }
        </style>
      </head>
      <body><div class="WordSection1">${buildConsentDocHtml(rec)}</div></body></html>`;
    const blob = new Blob(["\ufeff", html], { type: "application/msword" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `Consent_Receipt_${rec.principalId}_v${rec.consentId}.doc`;
    a.click();
    URL.revokeObjectURL(url);
    addToast(`Downloaded Word Receipt for ${rec.principalId} (#${rec.consentId})`, "success");
  };

  const handlePrintConsentPdf = (rec) => {
    const win = window.open("", "_blank", "width=900,height=780");
    if (!win) {
      addToast("Please allow pop-ups to print/save PDF", "warning");
      return;
    }
    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Consent Receipt #${rec.consentId} - ${rec.principalId}</title>
          <style>
            @page { size: A4; margin: 18mm; }
            * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
            body { font-family: Calibri, 'Segoe UI', Arial, sans-serif; max-width: 740px; margin: 0 auto; padding: 20px; color: #1E293B; }
            @media print { body { padding: 0; max-width: 100%; } }
          </style>
        </head>
        <body>${buildConsentDocHtml(rec)}</body>
      </html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const openCreateNom = () => {
    setEditingNomId(null);
    setNomForm({
      principal: user || defaultUser,
      name: "",
      relation: getMasterOptions("nomineeRelationships")[0]?.value || "Spouse",
      phone: ""
    });
    setNomDrawerOpen(true);
  };

  const startEditNom = (n) => {
    setEditingNomId(n.third_party_id);
    setNomForm({
      principal: n.principal_id || user,
      name: n.nominee_name || "",
      relation: n.relationship || "Spouse",
      phone: n.contact_phone || ""
    });
    setNomDrawerOpen(true);
  };

  const handleSaveNom = async (e) => {
    e.preventDefault();
    const tid = editingNomId || nextId(nominees, "third_party_id", "TPD-");
    const ok = await confirmAction({
      title: editingNomId ? `Update Nominee ${tid}?` : `Register Nominee ${tid}?`,
      message: `Save Section 14 nominee "${nomForm.name.trim()}" (${nomForm.relation}) for ${nomForm.principal.trim() || user}?`,
      confirmLabel: editingNomId ? "Save Changes" : "Register Nominee",
      variant: "primary"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/third-party`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenant_id: tenantId,
        entity_id: "ENT-01",
        company_id: "CMP-01",
        third_party_id: tid,
        principal_id: nomForm.principal.trim() || user,
        nominee_name: nomForm.name.trim(),
        relationship: nomForm.relation,
        contact_phone: nomForm.phone.trim()
      })
    });
    addToast(`Section 14 Nominee ${tid} saved`, "success");
    setNomDrawerOpen(false);
    setEditingNomId(null);
    loadAll(user);
  };

  const handleDeleteNom = async (tid) => {
    const ok = await confirmAction({
      title: `Remove Nominee ${tid}?`,
      message: "This will delete the Section 14 nominee record.",
      confirmLabel: "Remove",
      variant: "danger"
    });
    if (!ok) return;
    await fetch(`${API_BASE}/dpdp/ropa/third-party/${tid}?tenant_id=${encodeURIComponent(tenantId)}`, { method: "DELETE" });
    addToast(`Nominee ${tid} removed`, "info");
    loadAll(user);
  };

  // Group by principalId to find latest copy + version history per unique user
  const latestByPrincipal = new Map();
  const versionsByPrincipal = new Map();
  allConsents.forEach((c) => {
    if (!latestByPrincipal.has(c.principalId)) {
      latestByPrincipal.set(c.principalId, c.consentId);
    }
    if (!versionsByPrincipal.has(c.principalId)) {
      versionsByPrincipal.set(c.principalId, []);
    }
    versionsByPrincipal.get(c.principalId).push(c);
  });

  const baseConsents = showAllVersions
    ? allConsents
    : Array.from(versionsByPrincipal.values()).map((arr) => arr[0]);

  const filteredConsents = baseConsents.filter((c) => {
    if (statusFilter !== "ALL" && c.status !== statusFilter) return false;
    if (!consentSearch.trim()) return true;
    const q = consentSearch.toLowerCase();
    return (
      String(c.principalId || "").toLowerCase().includes(q) ||
      String(c.consentId || "").toLowerCase().includes(q) ||
      String(c.guardianPrincipalId || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-5 max-w-6xl mx-auto">
      <PageHeader
        icon={UserCheck}
        badge="Sections 6(4) & 14"
        title="User Privacy Center"
        description="Immutable audit history of every user's consent copies (never overwritten), downloadable Word/PDF receipts, and Section 14 nominees."
      />

      {/* Simplified 3-Tab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex bg-subtle/70 p-1 rounded border border-hairline text-xs">
          <button
            type="button"
            onClick={() => setSubTab("all")}
            className={`px-3 py-1.5 rounded-sm font-medium transition-colors ${subTab === "all" ? "bg-surface text-ink-primary shadow-sm" : "text-ink-muted hover:text-ink-primary"
              }`}
          >
            Unique Users ({versionsByPrincipal.size})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("lookup")}
            className={`px-3 py-1.5 rounded-sm font-medium transition-colors ${subTab === "lookup" ? "bg-surface text-ink-primary shadow-sm" : "text-ink-muted hover:text-ink-primary"
              }`}
          >
            Lookup Single User
          </button>
          <button
            type="button"
            onClick={() => setSubTab("nominees")}
            className={`px-3 py-1.5 rounded-sm font-medium transition-colors ${subTab === "nominees" ? "bg-surface text-ink-primary shadow-sm" : "text-ink-muted hover:text-ink-primary"
              }`}
          >
            Nominees &amp; Guardians ({nominees.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab("verify")}
            className={`px-3 py-1.5 rounded-sm font-medium transition-colors ${subTab === "verify" ? "bg-surface text-ink-primary shadow-sm" : "text-ink-muted hover:text-ink-primary"
              }`}
          >
            Verify Receipt (SHA-256)
          </button>
        </div>

        {subTab === "all" && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={consentSearch}
                onChange={(e) => setConsentSearch(e.target.value)}
                placeholder="Search User ID (e.g. STU_3)..."
                className="h-8 pl-8 pr-3 w-52 rounded bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 px-2.5 rounded bg-canvas border border-hairline text-xs text-ink-primary outline-none focus:border-brand"
            >
              <option value="ALL">All Status</option>
              <option value="GIVEN">GIVEN</option>
              <option value="PARTIAL_WITHDRAWAL">PARTIAL_WITHDRAWAL</option>
              <option value="WITHDRAWN">WITHDRAWN</option>
            </select>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setShowAllVersions((v) => !v)}
            >
              {showAllVersions ? "Unique Users Only" : `All Versions (${allConsents.length})`}
            </Button>
          </div>
        )}
      </div>

      {/* TAB 1: ALL USER CONSENTS & FORMS */}
      {subTab === "all" && (
        filteredConsents.length === 0 ? (
          <EmptyState
            icon={FileCheck2}
            title="No user consents recorded yet"
            description="Submit a consent in Consent Simulator to see every user's signed consent form and SHA-256 receipt here."
          />
        ) : (
          <div className="overflow-x-auto bg-surface border border-hairline rounded">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-subtle/70 text-[11px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-3 px-4 font-semibold">Receipt #</th>
                  <th className="py-3 px-4 font-semibold">User / Student ID</th>
                  <th className="py-3 px-4 font-semibold">Minor / Guardian</th>
                  <th className="py-3 px-4 font-semibold">Granted</th>
                  <th className="py-3 px-4 font-semibold">IP &amp; Date / Time</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Consent Form</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filteredConsents.map((c) => {
                  const grantedCount = (c.items || []).filter((i) => i.isGranted).length;
                  const totalCount = (c.items || []).length;
                  const isLatest = latestByPrincipal.get(c.principalId) === c.consentId;
                  const userVersions = versionsByPrincipal.get(c.principalId) || [c];
                  return (
                    <tr key={c.consentId} className="hover:bg-hover/60 transition-colors">
                      <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">
                        #{c.consentId}{" "}
                        {isLatest && <Badge variant="accent">Latest</Badge>}
                        {userVersions.length > 1 && !showAllVersions && (
                          <span className="ml-1 text-[11px] text-ink-muted">({userVersions.length} copies)</span>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-[12.5px] font-semibold text-ink-primary">{c.principalId}</td>
                      <td className="py-3 px-4 text-ink-secondary">
                        {c.isMinor ? (
                          <span className="text-xs">
                            <Badge variant="warning">Minor &lt;18</Badge>{" "}
                            <span className="text-[11.5px] text-ink-muted">{c.guardianPrincipalId || "Parent"}</span>
                          </span>
                        ) : (
                          <span className="text-xs text-ink-muted">Adult</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant="accent">{grantedCount} / {totalCount}</Badge>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11.5px] text-ink-muted">
                        <div>{c.givenAt ? new Date(c.givenAt).toLocaleString() : "—"}</div>
                        <div className="text-[10.5px]">IP: {c.ipAddress || "127.0.0.1"}</div>
                      </td>
                      <td className="py-3 px-4">
                        <Badge variant={statusBadgeVariant(c.status)}>{c.status}</Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <Button size="xs" variant="secondary" onClick={() => setViewRecord(c)}>
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Form</span>
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )
      )}

      {/* TAB 2: SINGLE USER LOOKUP */}
      {subTab === "lookup" && (
        <div className="bg-surface border border-hairline rounded p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-hairline">
            <form onSubmit={(e) => { e.preventDefault(); loadAll(user); }} className="flex items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  placeholder="e.g. STU_3 or STU_101"
                  className="h-9 pl-8 pr-3 w-52 rounded bg-canvas border border-hairline text-[13px] font-mono text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                />
              </div>
              <Button type="submit" size="sm">Lookup</Button>
            </form>
            {status?.record && (
              <div className="flex items-center gap-2">
                <Badge variant="accent">Version {status.record.noticeVersion}</Badge>
                <Badge variant={statusBadgeVariant(status.record.status)}>{status.record.status}</Badge>
                {status.record.status !== "WITHDRAWN" && (
                  <Button size="sm" variant="secondary" onClick={() => handleRevoke(user, null)}>Withdraw All</Button>
                )}
              </div>
            )}
          </div>

          {!status?.record ? (
            <div className="p-4 rounded bg-canvas border border-hairline text-[13px] text-ink-secondary">
              No consent record found for <span className="font-mono text-brand">{user}</span>.
            </div>
          ) : (
            <div className="divide-y divide-hairline border border-hairline rounded">
              {status.record.items.map((item) => (
                <div key={item.purposeId} className="p-3.5 flex items-center justify-between gap-4">
                  <div className="space-y-0.5">
                    <div className="text-[13px] font-semibold text-ink-primary">{item.purposeCode}</div>
                    <div className="text-[12px] text-ink-muted">{cleanDesc(item.description)}</div>
                  </div>
                  <Button
                    size="sm"
                    variant={item.isGranted ? "secondary" : "ghost"}
                    onClick={() => handleRevoke(user, item.purposeId)}
                    disabled={!item.isGranted}
                  >
                    {item.isGranted ? "Withdraw" : "Withdrawn"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: NOMINEES & GUARDIANS (SEC 14) */}
      {subTab === "nominees" && (
        <div className="bg-surface border border-hairline rounded p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-hairline">
            <div>
              <h3 className="text-[14.5px] font-semibold text-ink-primary">Nominee &amp; Guardian Register (Section 14)</h3>
              <p className="text-[12px] text-ink-muted">Authorized parents, guardians, and nominees registered by Data Principals.</p>
            </div>
            <Button size="sm" onClick={openCreateNom}>
              <Plus className="w-3.5 h-3.5" />
              Register Nominee
            </Button>
          </div>

          {nominees.length === 0 ? (
            <EmptyState icon={Users} title="No nominees registered" description="Register a Section 14 nominee or emergency contact." actionLabel="+ Register Nominee" onAction={openCreateNom} />
          ) : (
            <div className="overflow-x-auto border border-hairline rounded">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">ID</th>
                    <th className="py-2.5 px-4 font-semibold">User ID</th>
                    <th className="py-2.5 px-4 font-semibold">Nominee Name</th>
                    <th className="py-2.5 px-4 font-semibold">Relationship</th>
                    <th className="py-2.5 px-4 font-semibold">Phone</th>
                    <th className="py-2.5 px-4 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {nominees.map((n) => (
                    <tr key={n.third_party_id} className="hover:bg-hover/60 transition-colors">
                      <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-brand">{n.third_party_id}</td>
                      <td className="py-2.5 px-4 font-mono text-[12px] text-ink-secondary">{n.principal_id}</td>
                      <td className="py-2.5 px-4 font-medium text-ink-primary">{n.nominee_name}</td>
                      <td className="py-2.5 px-4"><Badge variant="neutral">{n.relationship}</Badge></td>
                      <td className="py-2.5 px-4 font-mono text-[12px] text-ink-secondary">{n.contact_phone}</td>
                      <td className="py-2.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => startEditNom(n)} aria-label="Edit nominee" className="p-1.5 rounded-sm text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"><Pencil className="w-3.5 h-3.5" /></button>
                          <button type="button" onClick={() => handleDeleteNom(n.third_party_id)} aria-label="Delete nominee" className="p-1.5 rounded-sm text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: VERIFY RECEIPT (SHA-256) */}
      {subTab === "verify" && (
        <div className="bg-surface border border-hairline rounded p-5 space-y-4 max-w-3xl">
          <div className="space-y-1 pb-3 border-b border-hairline">
            <h3 className="text-[15px] font-semibold text-ink-primary flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-brand" />
              Verify Tamper-Proof Consent Receipt (Digital Seal Check)
            </h3>
            <p className="text-[12.5px] text-ink-muted">
              Think of a SHA-256 hash like a <strong>digital wax seal</strong> on a signed paper form. Paste any receipt code below to prove the record is real and nobody changed it later.
            </p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleVerifyHash(verifyHashInput);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <input
              value={verifyHashInput}
              onChange={(e) => setVerifyHashInput(e.target.value)}
              placeholder="Paste 64-character SHA-256 receipt hash..."
              className="h-9 flex-1 rounded bg-canvas border border-hairline px-3 font-mono text-xs text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
            <Button type="submit" size="sm" loading={verifying}>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Verify Receipt</span>
            </Button>
          </form>

          {allConsents.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
              <span className="text-ink-muted">Quick test from saved receipts:</span>
              {allConsents.slice(0, 3).map((c) => (
                <button
                  key={c.consentId}
                  type="button"
                  onClick={() => handleVerifyHash(c.signature)}
                  className="px-2 py-0.5 rounded-sm bg-canvas border border-hairline hover:border-brand font-mono text-brand"
                >
                  #{c.consentId} ({c.principalId})
                </button>
              ))}
            </div>
          )}

          {verifyResult && (
            verifyResult.valid && verifyResult.record ? (
              <div className="p-4 rounded bg-emerald-500/5 border border-emerald-500/40 border-l-4 border-l-emerald-600 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-emerald-700 font-semibold text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  Verified Authentic &amp; Untampered
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-ink-secondary pt-1">
                  <div><strong>Receipt #:</strong> #{verifyResult.record.consent_id}</div>
                  <div><strong>User ID:</strong> <span className="font-mono">{verifyResult.record.principal_id}</span></div>
                  <div><strong>Notice:</strong> {verifyResult.record.notice_id} ({verifyResult.record.notice_version})</div>
                  <div><strong>Status:</strong> <Badge variant={statusBadgeVariant(verifyResult.record.consent_status)}>{verifyResult.record.consent_status}</Badge></div>
                  <div><strong>Timestamp:</strong> {verifyResult.record.given_at ? new Date(verifyResult.record.given_at).toLocaleString() : "—"}</div>
                  <div><strong>IP Address:</strong> <span className="font-mono">{verifyResult.record.ip_address || "127.0.0.1"}</span></div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded bg-rose-500/5 border border-rose-500/40 border-l-4 border-l-rose-600 flex items-center gap-2 text-xs text-rose-700 font-medium">
                <XCircle className="w-4 h-4 flex-shrink-0" />
                <span>Invalid or Tampered Receipt: No matching consent snapshot found for this SHA-256 fingerprint.</span>
              </div>
            )
          )}
        </div>
      )}

      {/* Drawer: View Signed Consent Form & Receipt (.docx template + Download) */}
      <Drawer
        open={Boolean(viewRecord)}
        onClose={() => setViewRecord(null)}
        title={viewRecord ? `Signed Consent Form (#${viewRecord.consentId})` : "Consent Form"}
        subtitle={viewRecord ? `User: ${viewRecord.principalId} • ${latestByPrincipal.get(viewRecord.principalId) === viewRecord.consentId ? "Latest Copy" : "Historical Snapshot"}` : ""}
      >
        {viewRecord && (
          <div className="space-y-4 text-xs">
            {/* Version History Switcher for this User */}
            {(versionsByPrincipal.get(viewRecord.principalId) || []).length > 1 && (
              <div className="p-2.5 rounded-sm bg-canvas border border-hairline space-y-1.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                  All Consent Copies for {viewRecord.principalId} ({versionsByPrincipal.get(viewRecord.principalId).length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {versionsByPrincipal.get(viewRecord.principalId).map((ver, idx) => {
                    const active = ver.consentId === viewRecord.consentId;
                    return (
                      <button
                        key={ver.consentId}
                        type="button"
                        onClick={() => setViewRecord(ver)}
                        className={`px-2.5 py-1 rounded-sm text-[11px] font-medium border transition-colors ${active
                          ? "bg-brand text-white border-brand"
                          : "bg-surface text-ink-primary border-hairline hover:border-brand/60"
                          }`}
                      >
                        #{ver.consentId} {idx === 0 ? "(Latest)" : ""} • {ver.status}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Download / Print Bar */}
            <div className="flex flex-wrap items-center gap-2 pb-3 border-b border-hairline">
              <Button size="sm" variant="secondary" onClick={() => handleDownloadConsentWord(viewRecord)}>
                <Download className="w-3.5 h-3.5" />
                <span>Download Word (.doc)</span>
              </Button>
              <Button size="sm" onClick={() => handlePrintConsentPdf(viewRecord)}>
                <Printer className="w-3.5 h-3.5" />
                <span>Print / Save PDF</span>
              </Button>
            </div>

            {/* Official .docx-Style Sheet Preview */}
            <div ref={consentDocRef} className="bg-white text-slate-900 border border-slate-300 rounded-sm p-4 space-y-3" style={{ fontFamily: "Calibri, 'Segoe UI', Arial, sans-serif" }}>
              <div className="border-b-2 border-[#1B365D] pb-2">
                <div className="font-bold text-sm text-[#1B365D]">
                  {client?.entity_name || client?.client_name || tenantId} – Signed Consent Form
                </div>
                <div className="text-[11px] text-slate-600">
                  Receipt #{viewRecord.consentId} • Notice {viewRecord.noticeId} ({viewRecord.noticeVersion})
                </div>
              </div>

              <table className="w-full text-left text-[11.5px] border-collapse border border-slate-300">
                <thead>
                  <tr bgcolor="#1B365D" style={{ backgroundColor: "#1B365D", color: "#FFFFFF" }}>
                    <th bgcolor="#1B365D" className="py-1.5 px-2.5 border border-[#1B365D]" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Field</th>
                    <th bgcolor="#1B365D" className="py-1.5 px-2.5 border border-[#1B365D]" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Recorded Value</th>
                  </tr>
                </thead>
                <tbody>
                  <tr><td className="py-1.5 px-2.5 border border-slate-200">User / Principal ID</td><td className="py-1.5 px-2.5 border border-slate-200 font-semibold">{viewRecord.principalId}</td></tr>
                  <tr className="bg-slate-50"><td className="py-1.5 px-2.5 border border-slate-200">Date &amp; Time</td><td className="py-1.5 px-2.5 border border-slate-200">{viewRecord.givenAt ? new Date(viewRecord.givenAt).toLocaleString() : "—"}</td></tr>
                  <tr><td className="py-1.5 px-2.5 border border-slate-200">IP Address</td><td className="py-1.5 px-2.5 border border-slate-200 font-mono">{viewRecord.ipAddress || "127.0.0.1"}</td></tr>
                  <tr className="bg-slate-50"><td className="py-1.5 px-2.5 border border-slate-200">Minor / Guardian</td><td className="py-1.5 px-2.5 border border-slate-200">{viewRecord.isMinor ? `Minor (<18) • ${viewRecord.guardianPrincipalId || "Parent"}` : "Adult"}</td></tr>
                  <tr><td className="py-1.5 px-2.5 border border-slate-200">Status</td><td className="py-1.5 px-2.5 border border-slate-200 font-semibold">{viewRecord.status}</td></tr>
                </tbody>
              </table>

              <div className="space-y-1.5">
                <div className="font-bold text-[11.5px] text-[#1B365D]">Itemized Purposes &amp; Decisions</div>
                {(viewRecord.items || []).map((item) => (
                  <div key={item.purposeId} className="p-2 rounded-sm bg-slate-50 border border-slate-200 flex items-start justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="font-semibold text-slate-900">
                        {item.isGranted ? "☑" : "☐"} {item.purposeCode}
                      </div>
                      <div className="text-[11px] text-slate-600">{cleanDesc(item.description)}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1 flex-shrink-0">
                      <Badge variant={item.isGranted ? "success" : "neutral"}>
                        {item.isGranted ? "Granted" : "Withdrawn"}
                      </Badge>
                      {item.isGranted &&
                        viewRecord.status !== "WITHDRAWN" &&
                        latestByPrincipal.get(viewRecord.principalId) === viewRecord.consentId && (
                          <button
                            type="button"
                            onClick={() => handleRevoke(viewRecord.principalId, item.purposeId)}
                            className="text-[11px] text-rose-600 hover:underline font-medium"
                          >
                            Withdraw (Creates New Copy)
                          </button>
                        )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-2.5 bg-slate-100 border border-slate-300 rounded-sm space-y-1.5 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900">Confirmation &amp; SHA-256 Receipt</span>
                  <button
                    type="button"
                    onClick={() => {
                      setViewRecord(null);
                      setSubTab("verify");
                      handleVerifyHash(viewRecord.signature);
                    }}
                    className="text-[11px] font-semibold text-[#1B365D] hover:underline"
                  >
                    Verify Seal →
                  </button>
                </div>
                <div className="font-mono text-[10.5px] text-[#1B365D] break-all">{viewRecord.signature}</div>
              </div>
            </div>

            {viewRecord.status !== "WITHDRAWN" &&
              latestByPrincipal.get(viewRecord.principalId) === viewRecord.consentId && (
                <div className="pt-2 border-t border-hairline flex justify-end">
                  <Button size="sm" variant="secondary" onClick={() => handleRevoke(viewRecord.principalId, null)}>
                    Withdraw All (Creates New Copy)
                  </Button>
                </div>
              )}
          </div>
        )}
      </Drawer>

      {/* Drawer: Register / Edit Nominee */}
      <Drawer
        open={nomDrawerOpen}
        onClose={() => {
          setNomDrawerOpen(false);
          setNomUserOpen(false);
          setNomUserSearch("");
        }}
        title={editingNomId ? `Edit Nominee (${editingNomId})` : "Register Section 14 Nominee"}
        subtitle="DPDP Act Section 14 • Right to Nominate"
      >
        <form onSubmit={handleSaveNom} className="space-y-4">
          {(() => {
            const seen = new Map();
            allConsents.forEach((c) => {
              if (c.principalId && !seen.has(c.principalId)) {
                seen.set(
                  c.principalId,
                  c.isMinor
                    ? `${c.principalId} (Minor <18${c.parentGuardianId ? ` • Guardian: ${c.parentGuardianId}` : ""})`
                    : `${c.principalId} (Adult)`
                );
              }
            });
            nominees.forEach((n) => {
              if (n.supplied_by_principal_id && !seen.has(n.supplied_by_principal_id)) {
                seen.set(n.supplied_by_principal_id, n.supplied_by_principal_id);
              }
            });
            const userOptions = Array.from(seen.entries());
            const q = nomUserSearch.trim().toLowerCase();
            const filteredUsers = userOptions.filter(
              ([id, lbl]) => !q || id.toLowerCase().includes(q) || lbl.toLowerCase().includes(q)
            );
            const selectedLabel = seen.get(nomForm.principal) || nomForm.principal || "Select student / user...";
            return (
              <div ref={nomUserDropRef} className="space-y-1.5 relative">
                <label className="block text-[12px] font-medium text-ink-secondary">
                  User / Data Principal ID *
                </label>
                <button
                  type="button"
                  onClick={() => setNomUserOpen((v) => !v)}
                  className="w-full h-9 px-3 rounded bg-canvas border border-hairline text-left text-[13px] text-ink-primary flex items-center justify-between gap-2 hover:border-brand/60 focus:outline-none focus:ring-2 focus:ring-brand/25"
                >
                  <span className="truncate">{selectedLabel}</span>
                  <ChevronDown className="w-4 h-4 text-ink-muted flex-shrink-0" />
                </button>

                {nomUserOpen && (
                  <div className="absolute left-0 right-0 top-[62px] z-30 bg-surface border border-hairline rounded-lg shadow-elevated overflow-hidden">
                    <div className="p-2 border-b border-hairline bg-canvas/60">
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-ink-muted absolute left-2.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          autoFocus
                          value={nomUserSearch}
                          onChange={(e) => setNomUserSearch(e.target.value)}
                          placeholder="Search student ID or guardian..."
                          className="w-full h-8 pl-8 pr-2.5 rounded bg-surface border border-hairline text-[12.5px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25"
                        />
                      </div>
                    </div>
                    <div className="max-h-48 overflow-y-auto divide-y divide-hairline/50">
                      {filteredUsers.map(([id, lbl]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => {
                            setNomForm({ ...nomForm, principal: id });
                            setNomUserOpen(false);
                            setNomUserSearch("");
                          }}
                          className={`w-full px-3 py-2 text-left text-[12.5px] hover:bg-hover transition-colors flex items-center justify-between ${
                            nomForm.principal === id ? "bg-brand/10 text-brand font-medium" : "text-ink-primary"
                          }`}
                        >
                          <span className="truncate">{lbl}</span>
                        </button>
                      ))}
                      {filteredUsers.length === 0 && !q && (
                        <div className="px-3 py-2.5 text-[12px] text-ink-muted">No users found in Consent records.</div>
                      )}
                      {q && !userOptions.some(([id]) => id.toLowerCase() === q) && (
                        <button
                          type="button"
                          onClick={() => {
                            setNomForm({ ...nomForm, principal: nomUserSearch.trim() });
                            setNomUserOpen(false);
                            setNomUserSearch("");
                          }}
                          className="w-full px-3 py-2 text-left text-[12.5px] text-brand font-medium hover:bg-brand/10 transition-colors"
                        >
                          + Use &ldquo;{nomUserSearch.trim()}&rdquo; as User ID
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
          <Input label="Nominee / Guardian Full Name *" required value={nomForm.name} onChange={(e) => setNomForm({ ...nomForm, name: e.target.value })} placeholder="e.g. Mrs. Meera Fernandes" />
          <div className="space-y-2">
            <Select
              label="Relationship"
              value={addingRel ? "__ADD_NEW__" : nomForm.relation}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "__ADD_NEW__") {
                  setAddingRel(true);
                  setNewRelText("");
                } else {
                  setAddingRel(false);
                  setNomForm({ ...nomForm, relation: v });
                }
              }}
            >
              {nomForm.relation && !getMasterOptions("relationships").some((o) => o.value === nomForm.relation) && (
                <option value={nomForm.relation}>{nomForm.relation}</option>
              )}
              {getMasterOptions("relationships").map((opt) => (
                <option key={`${opt.value}-${relVersion}`} value={opt.value}>{opt.label}</option>
              ))}
              <option value="__ADD_NEW__">+ Add New Relationship...</option>
            </Select>
            {addingRel && (
              <div className="flex items-center gap-2">
                <Input
                  autoFocus
                  value={newRelText}
                  onChange={(e) => setNewRelText(e.target.value)}
                  placeholder="Enter new relationship (e.g. Uncle, Aunt)"
                  className="flex-1"
                />
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    const clean = newRelText.trim();
                    if (!clean) return;
                    addMasterOption("relationships", clean, clean);
                    setNomForm({ ...nomForm, relation: clean });
                    setRelVersion((v) => v + 1);
                    setNewRelText("");
                    setAddingRel(false);
                    addToast(`Added "${clean}" to Relationship master`, "success");
                  }}
                >
                  Add
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setAddingRel(false);
                    setNewRelText("");
                  }}
                >
                  Cancel
                </Button>
              </div>
            )}
          </div>
          <Input label="Contact Phone *" required value={nomForm.phone} onChange={(e) => setNomForm({ ...nomForm, phone: e.target.value })} placeholder="+91 98211 33221" />
          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setNomDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingNomId ? "Save Changes" : "Register Nominee"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
