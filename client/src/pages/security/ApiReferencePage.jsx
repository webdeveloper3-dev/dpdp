import React, { useState } from "react";
import { Server, Search, Copy, Check, Play, Globe, ChevronDown, ChevronRight, Code2 } from "lucide-react";
import { API_BASE } from "../../config";
import PageHeader from "../../components/ui/PageHeader";
import Badge from "../../components/ui/Badge";
import Button from "../../components/ui/Button";
import { useToast } from "../../components/ui/Toast";

const METHOD_STYLE = {
  GET: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-300",
  POST: "bg-blue-500/10 text-blue-700 border-blue-500/30 dark:text-blue-300"
};

const API_GROUPS = [
  {
    group: "1. Privacy Notice & 24 Languages (Section 5)",
    endpoints: [
      {
        method: "GET",
        path: "/api/dpdp/notice/full",
        auth: "Public / App SDK",
        desc: "Get COMPLETE Part A (Sections 1–11, data table, processors, retention, rights, safeguards) + Part B (Consent Form Steps 1–4) as dynamic JSON.",
        query: "?tenant_id=ST_PETER_SCHOOL&lang=en",
        testable: true,
        responseExample: {
          success: true,
          data: {
            title: "St. Peter Educational Trust – DPDP Notice and Consent",
            version: "v1.0",
            hasMinors: true,
            partA: { sec1WhoWeAre: "...", sec3DataCollected: ["..."], sec5SharedWith: ["..."], sec6Retention: ["..."], sec10Safeguards: "..." },
            partB: { step1AboutUser: ["..."], step3Declarations: { required: ["..."], optional: ["..."] } }
          }
        }
      },
      {
        method: "GET",
        path: "/api/dpdp/notice/active",
        auth: "Public / App SDK",
        desc: "Fetch active Section 5 Privacy Notice & unbundled purposes before showing login, admission, or checkout.",
        query: "?tenant_id=ST_PETER_SCHOOL&lang=en",
        testable: true,
        responseExample: {
          success: true,
          notice: {
            notice_id: "NOT-01",
            version: "v1.0",
            title: "St. Peter School Parent & Student Privacy Notice",
            language: "en",
            purposes: ["SCHOOL_ADMISSION_EDUCATION", "FEE_BILLING_ACCOUNTS", "BUS_GPS_AND_EVENT_PHOTOS"]
          }
        }
      },
      {
        method: "GET",
        path: "/api/dpdp/notice/languages",
        auth: "Public / App SDK",
        desc: "List all 24 supported Indian Scheduled Languages for notice translation switcher.",
        testable: true,
        responseExample: {
          success: true,
          languages: [{ code: "en", name: "English" }, { code: "hi", name: "हिन्दी" }, { code: "mr", name: "मराठी" }]
        }
      }
    ]
  },
  {
    group: "2. Consent Accept, Withdraw, Status & Verify (Sections 6 & 9)",
    endpoints: [
      {
        method: "POST",
        path: "/api/dpdp/consent/record",
        auth: "Public / App SDK",
        desc: "Accept / Give user or parent (Sec 9 VPC) consent. Creates a new immutable consent copy + SHA-256 receipt with IP & timestamp.",
        requestExample: {
          tenantId: "ST_PETER_SCHOOL",
          principalId: "STU_102",
          noticeId: "NOT-01",
          isMinor: true,
          parentGuardianId: "PARENT_102",
          purposes: [
            { purposeId: "PUR-01", purposeCode: "SCHOOL_ADMISSION_EDUCATION", granted: true },
            { purposeId: "PUR-03", purposeCode: "BUS_GPS_AND_EVENT_PHOTOS", granted: false }
          ]
        },
        responseExample: {
          success: true,
          consentId: 8,
          status: "GIVEN",
          receiptHash: "7e745dc04fade1b9a5f77edc5880b01fd4dcbe26cb58667c93d32679fba2ac41"
        }
      },
      {
        method: "POST",
        path: "/api/dpdp/consent/withdraw",
        auth: "Public / App SDK",
        desc: "Withdraw one specific purpose (pass purposeId: null to withdraw ALL). Appends a new immutable WITHDRAWN copy.",
        requestExample: {
          tenantId: "ST_PETER_SCHOOL",
          principalId: "STU_102",
          purposeId: "PUR-03"
        },
        responseExample: {
          success: true,
          consentId: 9,
          status: "PARTIAL_WITHDRAWAL",
          receiptHash: "9a12b4c8..."
        }
      },
      {
        method: "GET",
        path: "/api/dpdp/consent/status/:principalId",
        auth: "Public / App SDK",
        desc: "Check latest active consent & granted purposes for a student/user before processing personal data.",
        query: "?tenant_id=ST_PETER_SCHOOL",
        sampleUrl: "/api/dpdp/consent/status/STU_101?tenant_id=ST_PETER_SCHOOL",
        testable: true,
        responseExample: {
          success: true,
          principalId: "STU_101",
          status: "GIVEN",
          grantedPurposes: ["SCHOOL_ADMISSION_EDUCATION", "FEE_BILLING_ACCOUNTS"]
        }
      },
      {
        method: "GET",
        path: "/api/dpdp/consent/history/:principalId",
        auth: "Public / App SDK",
        desc: "Fetch full immutable consent history (Given, Updated, Withdrawn copies) for a user.",
        query: "?tenant_id=ST_PETER_SCHOOL",
        sampleUrl: "/api/dpdp/consent/history/STU_3?tenant_id=ST_PETER_SCHOOL",
        testable: true
      },
      {
        method: "GET",
        path: "/api/dpdp/consent/verify/:hash",
        auth: "Public / App SDK",
        desc: "Verify authenticity of a SHA-256 consent receipt hash."
      }
    ]
  },
  {
    group: "3. Data Principal Rights, Grievances & Consent Guard (Sections 11–13)",
    endpoints: [
      {
        method: "POST",
        path: "/api/dpdp/dsr/request",
        auth: "Public / App SDK",
        desc: "Submit a user Data Principal Right request (ACCESS, CORRECTION, or ERASURE) from your external portal.",
        requestExample: {
          tenantId: "ST_PETER_SCHOOL",
          principalId: "STU_101",
          requestType: "ACCESS",
          details: "Request summary of stored student admission records"
        }
      },
      {
        method: "POST",
        path: "/api/dpdp/grievance/submit",
        auth: "Public / App SDK",
        desc: "Submit a Section 13 grievance ticket from your external app/portal.",
        requestExample: {
          tenantId: "ST_PETER_SCHOOL",
          principalId: "STU_101",
          complaintSummary: "Incorrect parent mobile number in bus alert SMS"
        }
      },
      {
        method: "GET",
        path: "/api/dpdp/crypto/protected-data/:principalId",
        auth: "Consent Guard",
        desc: "Consent-gated endpoint protected by dpdpConsentGuard (automatically blocks with 403 if consent is withdrawn)."
      }
    ]
  }
];

export default function ApiReferencePage({ tenantId }) {
  const { addToast } = useToast();
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("ALL");
  const [copiedKey, setCopiedKey] = useState("");
  const [expandedKey, setExpandedKey] = useState("POST/api/dpdp/consent/record");
  const [testResult, setTestResult] = useState(null);
  const [testingPath, setTestingPath] = useState("");

  const activeTenant = tenantId || "ST_PETER_SCHOOL";
  const totalApis = API_GROUPS.reduce((s, g) => s + g.endpoints.length, 0);

  const buildFullUrl = (ep) => {
    const raw = ep.sampleUrl || `${ep.path}${ep.query || ""}`;
    const cleanPath = raw.replace(/^\/api/, "").replace("ST_PETER_SCHOOL", activeTenant);
    return `${API_BASE}${cleanPath}`;
  };

  const buildCurl = (ep) => {
    const fullUrl = buildFullUrl(ep);
    const originUrl = fullUrl.startsWith("http") ? fullUrl : `${window.location.origin}${fullUrl}`;
    if (ep.method === "GET") return `curl -X GET "${originUrl}"`;
    const bodyStr = ep.requestExample ? JSON.stringify(ep.requestExample, null, 2).replace("ST_PETER_SCHOOL", activeTenant) : "{}";
    return `curl -X ${ep.method} "${originUrl}" \\\n  -H "Content-Type: application/json" \\\n  -d '${bodyStr}'`;
  };

  const handleCopy = (key, text, label = "URL") => {
    navigator.clipboard?.writeText(text);
    setCopiedKey(key);
    addToast(`Copied ${label}`, "success");
    setTimeout(() => setCopiedKey(""), 1800);
  };

  const handleTestGet = async (ep) => {
    const url = buildFullUrl(ep);
    setTestingPath(ep.path);
    try {
      const res = await fetch(url);
      const data = await res.json().catch(() => ({}));
      setTestResult({ url, status: res.status, ok: res.ok, data });
    } catch (err) {
      setTestResult({ url, status: 0, ok: false, data: { error: err.message } });
    } finally {
      setTestingPath("");
    }
  };

  const filteredGroups = API_GROUPS.map((g) => ({
    ...g,
    endpoints: g.endpoints.filter((ep) => {
      if (methodFilter !== "ALL" && ep.method !== methodFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        ep.path.toLowerCase().includes(q) ||
        ep.desc.toLowerCase().includes(q) ||
        ep.method.toLowerCase().includes(q)
      );
    })
  })).filter((g) => g.endpoints.length > 0);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Server}
        badge={`${totalApis} Integration APIs`}
        title="Consent & App Integration APIs"
        description="REST APIs & Embeddable Consent Page for third-party apps (like SchoolAid) to show Part A + Part B UI with zero UI code, or fetch JSON."
        action={
          <Badge variant="neutral" className="font-mono">
            Base: {API_BASE}
          </Badge>
        }
      />

      {/* Zero-UI-Code Embeddable Widget Card */}
      {(() => {
        const origin = typeof window !== "undefined" ? window.location.origin : "";
        const embedUrl = `${origin}/embed/consent?tenant_id=${activeTenant}&lang=en`;
        const iframeSnippet = `<iframe\n  src="${embedUrl}&principal_id=STU_102"\n  style="width:100%; height:780px; border:0; border-radius:12px;"\n></iframe>`;
        return (
          <div className="bg-surface border border-brand/35 rounded-xl p-4 shadow-soft space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-[13.5px] font-semibold text-ink-primary">Hosted Consent Form (Zero UI Code — iframe / WebView)</span>
                  <Badge variant="success">Ready to Embed</Badge>
                </div>
                <p className="text-[12px] text-ink-muted">
                  Embed or open this URL directly in SchoolAid web/mobile app to render the exact Part A Notice + Part B Consent Form without writing UI code.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <a
                  href={embedUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-canvas hover:bg-hover text-[11.5px] font-medium text-ink-primary"
                >
                  Open Preview ↗
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy("embed-iframe", iframeSnippet, "iframe embed code")}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand hover:bg-brand-hover text-white text-[11.5px] font-medium"
                >
                  {copiedKey === "embed-iframe" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedKey === "embed-iframe" ? "Copied" : "Copy iframe"}</span>
                </button>
              </div>
            </div>
            <pre className="p-2.5 rounded bg-canvas border border-hairline text-[11.5px] font-mono text-ink-secondary overflow-x-auto">
              {iframeSnippet}
            </pre>
          </div>
        );
      })()}

      {/* Filter Bar */}
      <div className="bg-surface border border-hairline rounded-xl p-4 shadow-soft flex flex-wrap items-center justify-between gap-3">
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search notice, consent, withdraw, verify, dsr..."
            className="h-8 pl-8 pr-3 w-72 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {["ALL", "GET", "POST"].map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMethodFilter(m)}
              className={`px-2.5 py-1 rounded text-[11.5px] font-mono font-semibold transition-colors ${
                methodFilter === m ? "bg-brand text-white" : "bg-subtle text-ink-secondary hover:bg-hover"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Live GET Test Result */}
      {testResult && (
        <div className="bg-surface border border-brand/40 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[12.5px] font-mono">
              <Badge variant={testResult.ok ? "success" : "danger"}>HTTP {testResult.status}</Badge>
              <span className="text-ink-primary truncate">{testResult.url}</span>
            </div>
            <Button variant="ghost" size="xs" onClick={() => setTestResult(null)}>
              Close
            </Button>
          </div>
          <pre className="p-3 rounded bg-canvas border border-hairline text-[11.5px] font-mono text-ink-secondary overflow-x-auto max-h-56">
            {JSON.stringify(testResult.data, null, 2)}
          </pre>
        </div>
      )}

      {/* Endpoint Groups */}
      <div className="space-y-4">
        {filteredGroups.map((g) => (
          <div key={g.group} className="bg-surface border border-hairline rounded-xl shadow-soft overflow-hidden">
            <div className="px-5 py-3 bg-subtle/60 border-b border-hairline flex items-center justify-between">
              <h3 className="text-[13.5px] font-semibold text-ink-primary">{g.group}</h3>
              <Badge variant="neutral">{g.endpoints.length} APIs</Badge>
            </div>
            <div className="divide-y divide-hairline">
              {g.endpoints.map((ep) => {
                const key = ep.method + ep.path;
                const hasPayloads = Boolean(ep.requestExample || ep.responseExample);
                const isExpanded = expandedKey === key;
                return (
                  <div key={key} className="px-5 py-3.5 hover:bg-hover/30 transition-colors space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-0.5 rounded border text-[11px] font-mono font-semibold ${METHOD_STYLE[ep.method] || ""}`}>
                            {ep.method}
                          </span>
                          <code className="text-[13px] font-mono font-semibold text-ink-primary break-all">
                            {ep.path}
                          </code>
                          {ep.query && (
                            <code className="text-[11.5px] font-mono text-brand bg-brand/10 px-1.5 py-0.5 rounded">
                              {ep.query.replace("ST_PETER_SCHOOL", activeTenant)}
                            </code>
                          )}
                        </div>
                        <p className="text-[12.5px] text-ink-muted">{ep.desc}</p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-subtle text-[11px] font-medium text-ink-secondary">
                          <Globe className="w-3 h-3 text-emerald-600" />
                          {ep.auth}
                        </span>
                        {hasPayloads && (
                          <button
                            type="button"
                            onClick={() => setExpandedKey(isExpanded ? "" : key)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded border border-hairline bg-canvas hover:bg-hover text-[11.5px] text-ink-secondary transition-colors"
                          >
                            {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                            <span>Payload</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleCopy(`url-${key}`, buildFullUrl(ep), "URL")}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-hairline bg-canvas hover:bg-hover text-[11.5px] text-ink-secondary transition-colors"
                        >
                          {copiedKey === `url-${key}` ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          <span>Copy</span>
                        </button>
                        {ep.testable && (
                          <button
                            type="button"
                            disabled={testingPath === ep.path}
                            onClick={() => handleTestGet(ep)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-brand hover:bg-brand-hover text-white text-[11.5px] font-medium transition-colors disabled:opacity-50"
                          >
                            <Play className="w-3 h-3" />
                            <span>{testingPath === ep.path ? "..." : "Test"}</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {isExpanded && hasPayloads && (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-2">
                        {ep.requestExample && (
                          <div className="bg-canvas border border-hairline rounded-lg p-3 space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Request Body (JSON)</span>
                              <button
                                type="button"
                                onClick={() => handleCopy(`curl-${key}`, buildCurl(ep), "cURL")}
                                className="inline-flex items-center gap-1 text-[11px] text-brand hover:underline"
                              >
                                <Code2 className="w-3 h-3" />
                                <span>Copy cURL</span>
                              </button>
                            </div>
                            <pre className="text-[11.5px] font-mono text-ink-primary overflow-x-auto">
                              {JSON.stringify(ep.requestExample, null, 2).replace("ST_PETER_SCHOOL", activeTenant)}
                            </pre>
                          </div>
                        )}
                        {ep.responseExample && (
                          <div className="bg-canvas border border-hairline rounded-lg p-3 space-y-1.5">
                            <span className="block text-[11px] font-semibold uppercase tracking-wider text-ink-muted">Sample Response</span>
                            <pre className="text-[11.5px] font-mono text-emerald-700 dark:text-emerald-300 overflow-x-auto">
                              {JSON.stringify(ep.responseExample, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
