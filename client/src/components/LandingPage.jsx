import React from "react";
import {
  ArrowRight,
  Building2,
  Database,
  FileCheck2,
  Languages,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Target,
  UserCheck,
  Workflow
} from "lucide-react";
import Button from "./ui/Button";
import Badge from "./ui/Badge";

export default function LandingPage({ backendStatus, onEnterWorkspace, onOpenTab }) {
  const quickModules = [
    { id: "gov-org", title: "1. Organization", sub: "Entity, Company, Dept, Function & Process", icon: Building2 },
    { id: "gov-data", title: "2. Data & Storage", sub: "PII Fields, Apps, Vendors, Storage & Lineage", icon: Database },
    { id: "gov-collection", title: "3. Collection & Purpose", sub: "Intake Channels, Minors & Purposes", icon: Target },
    { id: "gov-rules", title: "4. Rules & Safeguards", sub: "Retention, RBAC & Security Controls", icon: ShieldCheck },
    { id: "data-flow", title: "Visual Data Flow", sub: "Interactive Graph & User Data Lifecycle", icon: Workflow }
  ];

  const consentShortcuts = [
    { id: "notices", title: "Notices & Approval Copy", icon: Languages },
    { id: "consent", title: "Consent Simulator", icon: FileCheck2 },
    { id: "privacy", title: "User Privacy Center", icon: UserCheck },
    { id: "dsr", title: "DSR & Grievances", icon: Scale },
    { id: "breach", title: "72-Hr Breach Triage", icon: ShieldAlert }
  ];

  return (
    <div className="min-h-screen bg-canvas text-ink-primary bg-ledger-texture flex flex-col">
      {/* Minimal Institutional Top Bar */}
      <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-sm border-b border-hairline">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-sm bg-brand text-white flex items-center justify-center font-semibold text-sm">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="font-semibold text-[14.5px] tracking-tight text-ink-primary">
              DPDP Compliance Portal
            </span>
            <Badge variant="accent">Act 2023</Badge>
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary bg-canvas border border-hairline px-2.5 py-1 rounded-sm">
              <span className={`w-2 h-2 rounded-full ${backendStatus === "ACTIVE" ? "bg-emerald-600" : "bg-amber-500"}`} />
              <span>Engine {backendStatus === "ACTIVE" ? "Online" : "Checking"}</span>
            </span>
            <Button size="sm" onClick={onEnterWorkspace}>
              <span>Open Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-12 space-y-10">
        {/* Split Institutional Hero */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-5 pt-2">
            <Badge variant="accent">India DPDP Act 2023 • Multi-Entity Governance</Badge>
            <h1 className="text-3xl sm:text-4xl font-semibold text-ink-primary tracking-[-0.02em] leading-tight">
              Structured data governance and verifiable consent in one portal.
            </h1>
            <p className="text-[15px] text-ink-secondary leading-relaxed">
              Map your organization hierarchy, trace every personal data field from creation to erasure, generate printable Section 5 notices, and manage Section 6–14 consent receipts and DSR tickets.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Button onClick={onEnterWorkspace}>
                <span>Open Governance Portal</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button variant="secondary" onClick={() => onOpenTab("consent")}>
                <FileCheck2 className="w-4 h-4 text-brand" />
                <span>Open Consent Simulator</span>
              </Button>
            </div>

            <div className="pt-4 border-t border-hairline grid grid-cols-3 gap-4 text-xs">
              <div>
                <div className="font-semibold text-ink-primary text-base">Sec 5 &amp; 6</div>
                <div className="text-ink-muted">24-Language Notices &amp; SHA-256 Receipts</div>
              </div>
              <div>
                <div className="font-semibold text-ink-primary text-base">Sec 8 &amp; 9</div>
                <div className="text-ink-muted">Minor VPC, RBAC &amp; Retention Rules</div>
              </div>
              <div>
                <div className="font-semibold text-ink-primary text-base">Sec 11–14</div>
                <div className="text-ink-muted">DSR SLAs, Grievances &amp; Nominees</div>
              </div>
            </div>
          </div>

          {/* Right: Direct Module Launcher */}
          <div className="lg:col-span-6 bg-surface border border-hairline border-l-4 border-l-brand rounded p-5 space-y-4">
            <div className="flex items-center justify-between pb-2.5 border-b border-hairline">
              <span className="text-xs font-semibold uppercase tracking-wider text-ink-muted">
                Direct Workspace Modules
              </span>
              <Badge variant="neutral">4-Step RoPA</Badge>
            </div>

            <div className="space-y-1.5">
              {quickModules.map((m) => {
                const Icon = m.icon;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onOpenTab(m.id)}
                    className="w-full text-left p-2.5 rounded-sm bg-canvas border border-hairline hover:border-brand flex items-center justify-between gap-3 transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-sm bg-subtle border border-hairline text-brand flex items-center justify-center flex-shrink-0">
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-semibold text-ink-primary truncate">{m.title}</div>
                        <div className="text-[11px] text-ink-muted truncate">{m.sub}</div>
                      </div>
                    </div>
                    <ArrowRight className="w-3.5 h-3.5 text-ink-muted group-hover:text-brand flex-shrink-0" />
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-hairline">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-2">
                Consent, Rights &amp; Security
              </div>
              <div className="flex flex-wrap gap-1.5">
                {consentShortcuts.map((s) => {
                  const Icon = s.icon;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onOpenTab(s.id)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-sm bg-canvas border border-hairline hover:border-brand text-xs font-medium text-ink-primary transition-colors"
                    >
                      <Icon className="w-3.5 h-3.5 text-brand" />
                      <span>{s.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 3 Statutory Pillars */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-surface border border-hairline rounded p-5 space-y-1.5">
            <div className="text-xs font-mono font-semibold text-brand">01 • DATA DISCOVERY &amp; LINEAGE</div>
            <h3 className="text-[15px] font-semibold text-ink-primary">End-to-End RoPA Mapping</h3>
            <p className="text-[13px] text-ink-secondary leading-relaxed">
              Define PII fields once, map cross-department CRUD permissions, and link applications, vendors, DPAs, and storage locations.
            </p>
          </div>
          <div className="bg-surface border border-hairline rounded p-5 space-y-1.5">
            <div className="text-xs font-mono font-semibold text-brand">02 • CONSENT &amp; MINOR VPC</div>
            <h3 className="text-[15px] font-semibold text-ink-primary">Immutable Consent Receipts</h3>
            <p className="text-[13px] text-ink-secondary leading-relaxed">
              Generate printable Word/PDF Approval Copies and record versioned consent snapshots with IP, timestamp, and SHA-256 verification.
            </p>
          </div>
          <div className="bg-surface border border-hairline rounded p-5 space-y-1.5">
            <div className="text-xs font-mono font-semibold text-brand">03 • RIGHTS, AUDIT &amp; BREACH</div>
            <h3 className="text-[15px] font-semibold text-ink-primary">DPO Queue &amp; Audit Trail</h3>
            <p className="text-[13px] text-ink-secondary leading-relaxed">
              Track 30-day DSR requests, Section 13 grievances, Section 14 nominees, session audit logs, and 72-hour breach triage.
            </p>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-hairline bg-surface">
        <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between text-xs text-ink-muted">
          <span>DPDP Compliance &amp; Consent Management Portal</span>
          <span className="mt-1 sm:mt-0">India Digital Personal Data Protection Act, 2023</span>
        </div>
      </footer>
    </div>
  );
}
