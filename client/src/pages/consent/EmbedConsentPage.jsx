import React, { useEffect, useState } from "react";
import { API_BASE } from "../../config";
import { ShieldCheck, CheckCircle2, XCircle, ChevronDown, ChevronUp, Languages, ExternalLink } from "lucide-react";

export default function EmbedConsentPage() {
  const params = new URLSearchParams(window.location.search || "");
  const tenantId = params.get("tenant_id") || "ST_PETER_SCHOOL";
  const entityId = params.get("entity_id") || "ALL";
  const companyId = params.get("company_id") || "ALL";
  const initialLang = params.get("lang") || "en";
  const initialPrincipal = params.get("principal_id") || "";
  const redirectUrl = params.get("redirect_url") || "";

  const [lang, setLang] = useState(initialLang);
  const [notice, setNotice] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showFullPartA, setShowFullPartA] = useState(true);

  // Part B Form State (nothing pre-ticked per DPDP Section 6)
  const [parentName, setParentName] = useState("");
  const [relationship, setRelationship] = useState("Mother");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [applicantName, setApplicantName] = useState("");
  const [principalId, setPrincipalId] = useState(initialPrincipal);
  const [verifyMethod, setVerifyMethod] = useState("DigiLocker");

  const [declRead, setDeclRead] = useState(false);
  const [declAdult, setDeclAdult] = useState(false);
  const [reqChecks, setReqChecks] = useState({});
  const [optChecks, setOptChecks] = useState({});

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState(null);
  const [declined, setDeclined] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(
      `${API_BASE}/dpdp/notice/full?tenant_id=${encodeURIComponent(tenantId)}&entity_id=${encodeURIComponent(entityId)}&company_id=${encodeURIComponent(companyId)}&lang=${encodeURIComponent(lang)}`
    )
      .then((r) => r.json())
      .then((j) => {
        if (j.success && j.data) setNotice(j.data);
        else setError(j.message || "Unable to load privacy notice.");
      })
      .catch(() => setError("Cannot reach DPDP Compliance server."))
      .finally(() => setLoading(false));
  }, [tenantId, entityId, companyId, lang]);

  const notifyHostApp = (payload) => {
    try {
      if (window.parent && window.parent !== window) {
        window.parent.postMessage({ type: "DPDP_CONSENT_RESULT", ...payload }, "*");
      }
      if (window.opener) {
        window.opener.postMessage({ type: "DPDP_CONSENT_RESULT", ...payload }, "*");
      }
    } catch (_) {}
  };

  const handleDecline = () => {
    setDeclined(true);
    notifyHostApp({ status: "DECLINED", tenantId, principalId: principalId || applicantName });
    if (redirectUrl) {
      const sep = redirectUrl.includes("?") ? "&" : "?";
      setTimeout(() => {
        window.location.href = `${redirectUrl}${sep}consent_status=DECLINED`;
      }, 1200);
    }
  };

  const handleGiveConsent = async (e) => {
    e.preventDefault();
    setError("");
    if (!notice) return;

    const reqPurposes = (notice.partB?.step3Declarations?.required || []).filter((x) => typeof x === "object");
    const optPurposes = notice.partB?.step3Declarations?.optional || [];

    if (!declRead || (notice.hasMinors && !declAdult)) {
      setError("Please tick all required declarations to proceed.");
      return;
    }
    if (reqPurposes.some((p) => !reqChecks[p.purposeId])) {
      setError("Please tick all required consent items to proceed.");
      return;
    }

    setSubmitting(true);
    try {
      const resolvedPrincipal =
        principalId.trim() ||
        (notice.hasMinors ? `STU_${Date.now().toString().slice(-4)}` : `USER_${Date.now().toString().slice(-4)}`);

      const items = [
        ...reqPurposes.map((p) => ({ purposeId: p.purposeId, isGranted: true })),
        ...optPurposes.map((p) => ({ purposeId: p.purposeId, isGranted: Boolean(optChecks[p.purposeId]) }))
      ];

      const res = await fetch(`${API_BASE}/dpdp/consent/record`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          principalId: resolvedPrincipal,
          noticeId: notice.noticeId || "NOT-01",
          noticeVersion: notice.version || "v1.0",
          isMinor: Boolean(notice.hasMinors),
          guardianPrincipalId: notice.hasMinors ? `${relationship.toUpperCase()}_${parentName.trim() || "PARENT"}` : null,
          items
        })
      });
      const j = await res.json();
      if (!res.ok || !j.success) {
        setError(j.message || "Failed to record consent.");
        return;
      }

      setReceipt({
        ...j.receipt,
        principalId: resolvedPrincipal,
        givenBy: parentName.trim() || resolvedPrincipal,
        relationship: notice.hasMinors ? relationship : "Self",
        verifyMethod
      });

      notifyHostApp({
        status: "GIVEN",
        tenantId,
        principalId: resolvedPrincipal,
        receipt: j.receipt
      });

      if (redirectUrl) {
        const sep = redirectUrl.includes("?") ? "&" : "?";
        setTimeout(() => {
          window.location.href = `${redirectUrl}${sep}consent_status=GIVEN&principal_id=${encodeURIComponent(resolvedPrincipal)}&receipt_hash=${encodeURIComponent(j.receipt?.receiptHash || "")}`;
        }, 1600);
      }
    } catch (_) {
      setError("Network error while recording consent.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-sm text-slate-600">
        Loading DPDP Privacy Notice &amp; Consent Form...
      </div>
    );
  }

  if (declined) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-center space-y-3 shadow-sm">
          <XCircle className="w-10 h-10 text-rose-600 mx-auto" />
          <h2 className="text-base font-bold text-slate-900">Consent Not Given</h2>
          <p className="text-xs text-slate-600">
            No personal data was saved and the application will not proceed. You may close this window or return to the portal.
          </p>
        </div>
      </div>
    );
  }

  if (receipt) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="max-w-xl w-full bg-white border border-emerald-200 rounded-xl p-6 space-y-4 shadow-sm">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-600 flex-shrink-0" />
            <div>
              <h2 className="text-base font-bold text-slate-900">Thank you. Your consent has been recorded.</h2>
              <p className="text-xs text-slate-600">Immutable DPDP Section 6 / Section 9 Consent Receipt generated.</p>
            </div>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs space-y-1.5 text-slate-700">
            <div><strong>Consent Reference:</strong> #{receipt.consentId} • <strong>User / Student ID:</strong> {receipt.principalId}</div>
            <div><strong>Given By:</strong> {receipt.givenBy} ({receipt.relationship}) • <strong>Verification:</strong> {receipt.verifyMethod}</div>
            <div><strong>Notice Version:</strong> {notice?.version || "v1.0"} • <strong>Timestamp:</strong> {new Date(receipt.consentTimestamp || Date.now()).toLocaleString()}</div>
            <div className="pt-1">
              <strong>SHA-256 Receipt Hash:</strong>
              <div className="font-mono text-[11px] text-emerald-700 break-all mt-0.5">{receipt.receiptHash}</div>
            </div>
          </div>
          <p className="text-[11.5px] text-slate-500">
            You can withdraw any of these consents at any time from the User Privacy Center or by contacting {notice?.partA?.sec1WhoWeAre?.dpoContact}.
          </p>
          {redirectUrl && (
            <a
              href={`${redirectUrl}${redirectUrl.includes("?") ? "&" : "?"}consent_status=GIVEN&principal_id=${encodeURIComponent(receipt.principalId)}&receipt_hash=${encodeURIComponent(receipt.receiptHash || "")}`}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1B365D] text-white text-xs font-semibold"
            >
              <span>Continue to Portal</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>
    );
  }

  const partA = notice?.partA || {};
  const partB = notice?.partB || {};
  const reqItems = (partB.step3Declarations?.required || []).filter((x) => typeof x === "object");
  const optItems = partB.step3Declarations?.optional || [];

  return (
    <div className="min-h-screen w-full bg-slate-100 py-6 px-3 sm:px-6 text-slate-900">
      <div className="max-w-[794px] mx-auto bg-white border border-slate-300 shadow-sm overflow-hidden">
        {/* Top Bar */}
        <div className="bg-[#1B365D] px-6 py-4 flex flex-wrap items-center justify-between gap-3" style={{ backgroundColor: "#1B365D", color: "#FFFFFF" }}>
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-teal-300" />
            <div>
              <h1 className="text-sm sm:text-base font-bold !text-white" style={{ color: "#FFFFFF" }}>{notice?.title || "DPDP Notice and Consent"}</h1>
              <p className="text-[11px] !text-slate-200" style={{ color: "#E2E8F0" }}>
                Version {notice?.version} • Effective {notice?.effectiveDate} • {notice?.serviceCycle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Languages className="w-3.5 h-3.5 text-teal-300" />
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              style={{ color: "#FFFFFF", backgroundColor: "rgba(255,255,255,0.12)" }}
              className="h-7 px-2 rounded border border-white/30 text-xs !text-white focus:outline-none"
            >
              <option value="en" style={{ color: "#0F172A", backgroundColor: "#FFFFFF" }}>English</option>
              <option value="hi" style={{ color: "#0F172A", backgroundColor: "#FFFFFF" }}>हिन्दी (Hindi)</option>
              <option value="mr" style={{ color: "#0F172A", backgroundColor: "#FFFFFF" }}>मराठी (Marathi)</option>
              <option value="gu" style={{ color: "#0F172A", backgroundColor: "#FFFFFF" }}>ગુજરાતી (Gujarati)</option>
            </select>
          </div>
        </div>

        <div className="p-6 sm:p-10 space-y-6">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-medium text-rose-700">
              {error}
            </div>
          )}

          {/* PART A */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowFullPartA((v) => !v)}
              className="w-full px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-left"
            >
              <span className="text-sm font-bold text-[#1B365D]">{partA.title || "Part A – Privacy Notice"}</span>
              {showFullPartA ? <ChevronUp className="w-4 h-4 text-slate-500" /> : <ChevronDown className="w-4 h-4 text-slate-500" />}
            </button>

            {showFullPartA && (
              <div className="p-4 space-y-4 text-xs text-slate-700 leading-relaxed">
                <div>
                  <h3 className="font-bold text-slate-900 mb-1">1. Who we are</h3>
                  <p>
                    <strong>{partA.sec1WhoWeAre?.fiduciaryName}</strong>, located at <strong>{partA.sec1WhoWeAre?.fiduciaryAddress}</strong>, is the Data Fiduciary for personal data collected on <strong>{partA.sec1WhoWeAre?.portalUrl}</strong> for <strong>{partA.sec1WhoWeAre?.serviceCycle}</strong>. Contact DPO: <strong>{partA.sec1WhoWeAre?.dpoContact}</strong>.
                  </p>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 mb-1">2. Who this notice is for</h3>
                  <p>{partA.sec2WhoThisIsFor}</p>
                </div>

                <div>
                  <h3 className="font-bold text-slate-900 mb-1.5">3. The personal data we collect and why</h3>
                  <div className="overflow-x-auto border border-slate-200 rounded">
                    <table className="w-full text-left border-collapse text-[11.5px]">
                      <thead>
                        <tr style={{ backgroundColor: "#1B365D", color: "#FFFFFF" }}>
                          <th className="py-2 px-2.5 font-semibold !text-white" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Category</th>
                          <th className="py-2 px-2.5 font-semibold !text-white" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Personal data collected</th>
                          <th className="py-2 px-2.5 font-semibold !text-white" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Purpose</th>
                          <th className="py-2 px-2.5 font-semibold !text-white" style={{ color: "#FFFFFF", backgroundColor: "#1B365D" }}>Required / Optional</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {(partA.sec3DataCollected || []).map((row, i) => (
                          <tr key={i} className="even:bg-slate-50">
                            <td className="py-1.5 px-2.5 font-semibold text-slate-900">{row.category}</td>
                            <td className="py-1.5 px-2.5">{(row.personalDataCollected || []).join(", ")}</td>
                            <td className="py-1.5 px-2.5">{row.purpose}</td>
                            <td className="py-1.5 px-2.5">{row.requiredOrOptional}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-bold text-slate-900 mb-1">4. What we will not do</h3>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {(partA.sec4WhatWeWillNotDo || []).map((t, i) => <li key={i}>{t}</li>)}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 mb-1">5. Who we share it with</h3>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {(partA.sec5SharedWith || []).map((p) => (
                        <li key={p.processorId}><strong>{p.name}</strong> — {p.service} ({p.country})</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <h3 className="font-bold text-slate-900 mb-1">6. How long we keep it</h3>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {(partA.sec6Retention || []).map((r) => (
                        <li key={r.ruleId}><strong>{r.category}</strong> ({r.triggerEvent}): {r.retentionMonths} months ({r.disposalMethod})</li>
                      ))}
                      <li>Consent records &amp; security logs: kept at least 1 year as required by DPDP Rules.</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 mb-1">7–10. Your Rights &amp; Safeguards</h3>
                    <ul className="list-disc pl-4 space-y-0.5">
                      {(partA.sec7Rights || []).slice(0, 3).map((r, i) => <li key={i}>{r}</li>)}
                      {(partA.sec10Safeguards?.controls || []).map((s) => (
                        <li key={s.safeguardId}><strong>{s.title}</strong> ({s.status})</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* PART B */}
          <form onSubmit={handleGiveConsent} className="space-y-5 border-t-2 border-[#1B365D] pt-5">
            <div>
              <h2 className="text-sm font-bold text-[#1B365D]">{partB.title || "Part B – Consent Form"}</h2>
              <p className="text-xs text-slate-500 mt-0.5">No checkbox is pre-ticked. Optional items can be left unticked without affecting your application.</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Your Full Name *</label>
                <input required value={parentName} onChange={(e) => setParentName(e.target.value)} placeholder="Parent / Guardian / User Name" className="w-full h-9 px-3 rounded border border-slate-300 bg-white focus:outline-none focus:border-[#1B365D]" />
              </div>
              {notice?.hasMinors && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Relationship to Applicant</label>
                  <select value={relationship} onChange={(e) => setRelationship(e.target.value)} className="w-full h-9 px-3 rounded border border-slate-300 bg-white focus:outline-none focus:border-[#1B365D]">
                    <option value="Mother">Mother</option>
                    <option value="Father">Father</option>
                    <option value="Lawful guardian">Lawful guardian</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block font-medium text-slate-700 mb-1">Mobile Number (OTP) *</label>
                <input required value={mobile} onChange={(e) => setMobile(e.target.value)} placeholder="+91 98XXXXXXXX" className="w-full h-9 px-3 rounded border border-slate-300 bg-white focus:outline-none focus:border-[#1B365D]" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Email Address</label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="name@example.com" className="w-full h-9 px-3 rounded border border-slate-300 bg-white focus:outline-none focus:border-[#1B365D]" />
              </div>
              {notice?.hasMinors && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Child / Applicant Full Name *</label>
                  <input required value={applicantName} onChange={(e) => setApplicantName(e.target.value)} placeholder="Student Full Name" className="w-full h-9 px-3 rounded border border-slate-300 bg-white focus:outline-none focus:border-[#1B365D]" />
                </div>
              )}
              <div>
                <label className="block font-medium text-slate-700 mb-1">Student / User ID (if assigned)</label>
                <input value={principalId} onChange={(e) => setPrincipalId(e.target.value)} placeholder="e.g. STU_102 (auto-generated if blank)" className="w-full h-9 px-3 rounded border border-slate-300 bg-white focus:outline-none focus:border-[#1B365D]" />
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs space-y-2">
              <div className="font-semibold text-slate-800">Step 2 – Identity &amp; Adult Verification</div>
              <div className="flex flex-wrap gap-4">
                {["DigiLocker", "Government Photo ID (Masked Aadhaar / PAN / Passport)"].map((m) => (
                  <label key={m} className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input type="radio" name="verifyMethod" checked={verifyMethod === m} onChange={() => setVerifyMethod(m)} />
                    <span>{m}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="font-bold text-slate-900">Step 3 – Declarations &amp; Unbundled Consent</div>

              <div className="space-y-2 bg-slate-50 border border-slate-200 rounded-lg p-3.5">
                <div className="font-semibold text-slate-700">Required to proceed</div>
                <label className="flex items-start gap-2 cursor-pointer">
                  <input type="checkbox" checked={declRead} onChange={(e) => setDeclRead(e.target.checked)} className="mt-0.5" />
                  <span>I have read and understood the Privacy Notice (version {notice?.version}) in the language of my choice.</span>
                </label>
                {notice?.hasMinors && (
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input type="checkbox" checked={declAdult} onChange={(e) => setDeclAdult(e.target.checked)} className="mt-0.5" />
                    <span>I am at least 18 years old, and I am the parent / lawful guardian of the applicant named above.</span>
                  </label>
                )}
                {reqItems.map((p) => (
                  <label key={p.purposeId} className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(reqChecks[p.purposeId])}
                      onChange={(e) => setReqChecks((prev) => ({ ...prev, [p.purposeId]: e.target.checked }))}
                      className="mt-0.5"
                    />
                    <span>{p.label}</span>
                  </label>
                ))}
              </div>

              {optItems.length > 0 && (
                <div className="space-y-2 bg-white border border-slate-200 rounded-lg p-3.5">
                  <div className="font-semibold text-slate-700">Optional – tick only if you agree</div>
                  {optItems.map((p) => (
                    <label key={p.purposeId} className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(optChecks[p.purposeId])}
                        onChange={(e) => setOptChecks((prev) => ({ ...prev, [p.purposeId]: e.target.checked }))}
                        className="mt-0.5"
                      />
                      <span>{p.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                disabled={submitting}
                style={{ backgroundColor: "#1B365D", color: "#FFFFFF" }}
                className="px-5 py-2.5 rounded-lg bg-[#1B365D] hover:bg-[#142947] !text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {submitting ? "Recording Consent..." : "Give consent and continue"}
              </button>
              <button
                type="button"
                onClick={handleDecline}
                className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors"
              >
                Do not consent
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
