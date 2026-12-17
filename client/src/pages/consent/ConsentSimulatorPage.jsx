import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { useToast } from "../../components/ui/Toast";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Badge from "../../components/ui/Badge";
import PageHeader from "../../components/ui/PageHeader";
import { FileCheck2, ShieldCheck, Languages, AlertTriangle, CheckCircle2 } from "lucide-react";

const cleanPurposeDesc = (raw = "") => String(raw).replace(/\s*\[.*?\]\s*/g, "").trim();

export default function ConsentSimulatorTab({ tenantId, client }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [lang, setLang] = useState("en");
  const [principalId, setPrincipalId] = useState("");
  const [isMinor, setIsMinor] = useState(tenantId === "ST_PETER_SCHOOL");
  const [guardianName, setGuardianName] = useState("");
  const [notice, setNotice] = useState(null);
  const [choices, setChoices] = useState({});
  const [receipt, setReceipt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [nominees, setNominees] = useState([]);
  const [knownStudents, setKnownStudents] = useState([]);

  useEffect(() => {
    const q = `tenant_id=${encodeURIComponent(tenantId)}`;
    Promise.all([
      fetch(`${API_BASE}/dpdp/ropa/third-party?${q}`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/dpdp/consent/list?${q}`).then((r) => r.json()).catch(() => ({}))
    ]).then(([rNom, rList]) => {
      if (rNom.success) setNominees(rNom.items || []);
      if (rList.success) {
        const seen = new Map();
        (rList.records || []).forEach((rec) => {
          if (rec.principalId && !seen.has(rec.principalId)) {
            seen.set(rec.principalId, {
              id: rec.principalId,
              isMinor: Boolean(rec.isMinor),
              guardian: rec.guardianPrincipalId || ""
            });
          }
        });
        setKnownStudents(Array.from(seen.values()));
      }
    });
  }, [tenantId]);

  const handleSelectPrincipal = (val) => {
    setPrincipalId(val);
    const clean = val.trim();
    if (!clean) return;
    const matchedNom = nominees.find((n) => String(n.supplied_by_principal || "").toLowerCase() === clean.toLowerCase());
    const matchedConsent = knownStudents.find((s) => s.id.toLowerCase() === clean.toLowerCase());
    if (matchedConsent?.isMinor) setIsMinor(true);
    if (matchedNom?.nominee_name) {
      setGuardianName(matchedNom.nominee_name);
    } else if (matchedConsent?.guardian) {
      setGuardianName(matchedConsent.guardian);
    }
  };

  useEffect(() => {
    setReceipt(null);
    fetch(`${API_BASE}/dpdp/notice/active?tenant_id=${tenantId}&lang=${lang}`)
      .then((r) => r.json())
      .then((res) => {
        if (res.success && res.data) {
          setNotice(res.data);
          const init = {};
          (res.data.purposes || []).forEach((p) => {
            init[p.purposeId] = Boolean(p.isMandatory);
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
    const ok = await confirmAction({
      title: rejectOptional ? "Reject Optional Consents?" : "Record Consent & Generate Receipt?",
      message: rejectOptional
        ? "Only mandatory purposes will be granted; optional purposes will be marked as not granted."
        : "This will record your consent decisions and generate a tamper-proof SHA-256 receipt.",
      confirmLabel: rejectOptional ? "Reject Optional" : "Confirm & Record",
      variant: rejectOptional ? "warning" : "primary"
    });
    if (!ok) return;
    setSubmitting(true);
    try {
      const resolvedId =
        principalId.trim() ||
        (isMinor ? "STU_" + Date.now().toString().slice(-4) : "USER_" + Date.now().toString().slice(-4));
      const items = (notice.purposes || []).map((p) => ({
        purposeId: p.purposeId,
        isGranted: p.isMandatory ? true : rejectOptional ? false : Boolean(choices[p.purposeId])
      }));

      const payload = {
        tenantId,
        principalId: resolvedId,
        noticeId: notice.noticeId,
        noticeVersion: notice.version,
        isMinor,
        guardianPrincipalId: isMinor ? "GUARDIAN_" + (guardianName.trim() || "PARENT") : null,
        items
      };

      const res = await fetch(`${API_BASE}/dpdp/consent/record`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const j = await res.json();
      if (j.success) {
        setReceipt(j.receipt);
        addToast(`Consent recorded for ${resolvedId}`, "success");
      } else {
        addToast(j.message || "Failed to record consent", "error");
      }
    } catch (_) {
      addToast("Error recording consent", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto">
      <div className="bg-surface border border-hairline border-t-4 border-t-brand rounded shadow-soft overflow-hidden">
        {/* Compact Header */}
        <div className="px-4 py-3 border-b border-hairline flex items-center justify-between gap-3 bg-subtle/40">
          <div className="flex items-center gap-2 min-w-0">
            <FileCheck2 className="w-4 h-4 text-brand flex-shrink-0" />
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-ink-primary truncate">
                {notice?.title || `${client?.client_name || tenantId} Privacy Consent`}
              </div>
              <div className="text-[11px] text-ink-muted truncate">
                {notice ? `Notice ${notice.noticeId} (${notice.version}) • DPO: ${notice.dpoContact?.name}` : `Live Consent Simulator (${tenantId})`}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <Languages className="w-3.5 h-3.5 text-brand" />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              className="h-7 px-2 rounded-sm bg-canvas border border-hairline text-xs font-medium text-ink-primary outline-none focus:border-brand"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="mr">मराठी</option>
            </select>
          </div>
        </div>

        {/* Single-Column Compact Form Body */}
        <div className="p-4 space-y-2.5">
          {notice?.bodyMarkdown && (
            <div className="p-2.5 rounded-sm bg-canvas border border-hairline text-[11.5px] text-ink-secondary leading-snug">
              {notice.bodyMarkdown}
            </div>
          )}

          {/* User ID + Minor Toggle */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <label className="text-[12px] font-medium text-ink-secondary">User / Student ID (Optional)</label>
                {knownStudents.length > 0 && (
                  <select
                    value={knownStudents.some((s) => s.id === principalId) ? principalId : ""}
                    onChange={(e) => { if (e.target.value) handleSelectPrincipal(e.target.value); }}
                    className="h-5 text-[11px] rounded bg-subtle border border-hairline px-1.5 text-ink-secondary focus:outline-none"
                  >
                    <option value="">Existing users...</option>
                    {knownStudents.map((s) => (
                      <option key={s.id} value={s.id}>{s.id}</option>
                    ))}
                  </select>
                )}
              </div>
              <input
                value={principalId}
                onChange={(e) => handleSelectPrincipal(e.target.value)}
                placeholder="e.g. STU_102"
                className="w-full h-9 rounded-sm bg-canvas border border-hairline px-3 text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
              />
            </div>
            <label className="h-9 px-2.5 rounded-sm bg-canvas border border-hairline flex items-center justify-between gap-2 cursor-pointer hover:border-brand/50 transition-colors">
              <span className="text-[12px] font-medium text-ink-primary">Under 18? (Sec 9 VPC)</span>
              <input
                type="checkbox"
                checked={isMinor}
                onChange={(e) => setIsMinor(e.target.checked)}
                className="w-4 h-4 accent-brand"
              />
            </label>
          </div>

          {isMinor && (
            <div className="p-2.5 rounded-sm bg-amber-500/5 border border-amber-500/30 space-y-1.5">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <span className="text-[11px] font-semibold text-amber-800 whitespace-nowrap flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5" /> Guardian (18+):
                </span>
                {nominees.length > 0 && (
                  <select
                    value={nominees.some((n) => n.nominee_name === guardianName) ? guardianName : ""}
                    onChange={(e) => { if (e.target.value) setGuardianName(e.target.value); }}
                    className="h-7 rounded-sm bg-canvas border border-hairline px-2 text-xs text-ink-primary focus:outline-none focus:border-brand"
                  >
                    <option value="">Pick registered Nominee / Guardian...</option>
                    {nominees
                      .filter((n) => !principalId.trim() || String(n.supplied_by_principal || "").toLowerCase() === principalId.trim().toLowerCase())
                      .concat(nominees.filter((n) => principalId.trim() && String(n.supplied_by_principal || "").toLowerCase() !== principalId.trim().toLowerCase()))
                      .map((n) => (
                        <option key={n.third_party_id} value={n.nominee_name}>
                          {n.nominee_name} ({n.relationship}) — {n.supplied_by_principal}
                        </option>
                      ))}
                  </select>
                )}
                <input
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  placeholder="Parent / Lawful Guardian Name or ID"
                  className="h-7 flex-1 rounded-sm bg-canvas border border-hairline px-2.5 text-xs text-ink-primary placeholder:text-ink-muted focus:outline-none focus:border-brand"
                />
              </div>
            </div>
          )}

          {/* Unbundled Consent Purposes */}
          <div className="space-y-1.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Consent Purposes (Section 6)
            </div>
            {!notice ? (
              <div className="p-2.5 rounded-sm bg-canvas border border-hairline text-xs text-amber-700">
                No active notice found for {tenantId}.
              </div>
            ) : (
              (notice.purposes || []).map((p) => (
                <label
                  key={p.purposeId}
                  className={`flex items-start gap-2.5 p-2 rounded-sm bg-canvas border border-hairline transition-colors ${
                    p.isMandatory ? "" : "cursor-pointer hover:border-brand/50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={p.isMandatory ? true : Boolean(choices[p.purposeId])}
                    disabled={p.isMandatory}
                    onChange={(e) => setChoices({ ...choices, [p.purposeId]: e.target.checked })}
                    className="mt-0.5 w-3.5 h-3.5 accent-brand"
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12px] font-semibold text-ink-primary">{p.code}</span>
                      <Badge variant={p.isMandatory ? "neutral" : "success"}>
                        {p.isMandatory ? "Required" : "Optional"}
                      </Badge>
                      <span className="text-[10.5px] font-mono text-ink-muted">{p.retentionMonths} mo</span>
                    </div>
                    <p className="text-[11px] text-ink-secondary leading-snug">{cleanPurposeDesc(p.description)}</p>
                  </div>
                </label>
              ))
            )}
          </div>

          {/* Action Buttons */}
          <div className="pt-2 border-t border-hairline flex items-center gap-2">
            <Button size="sm" variant="secondary" onClick={() => handleGrant(true)} disabled={!notice || submitting}>
              Reject Optional
            </Button>
            <Button size="sm" className="flex-1" onClick={() => handleGrant(false)} disabled={!notice} loading={submitting}>
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Record Consent &amp; Generate SHA-256 Receipt</span>
            </Button>
          </div>

          {receipt && (
            <div className="p-2.5 rounded-sm bg-emerald-500/5 border border-emerald-500/40 border-l-4 border-l-emerald-600">
              <div className="flex items-center gap-1.5 text-emerald-700 font-semibold text-[11px]">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Consent Receipt Generated ({receipt.consentId})
              </div>
              <div className="font-mono text-[10.5px] text-ink-primary break-all mt-0.5">
                <strong>User:</strong> {receipt.principalId} | <strong>SHA-256:</strong>{" "}
                <span className="text-brand">{receipt.signatureHash}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

