import React from "react";

export default function LandingPage({ backendStatus, onEnterWorkspace, onOpenTab }) {
  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111827] font-['Inter',sans-serif] antialiased selection:bg-[#2563EB]/10 selection:text-[#2563EB]">
      {/* Minimalist Top Navigation */}
      <header className="sticky top-0 z-30 bg-[#FFFFFF]/90 backdrop-blur-md border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-8 h-8 rounded-lg bg-[#111827] text-white flex items-center justify-center font-bold text-sm tracking-tight">
              A
            </div>
            <span className="font-semibold text-[15px] tracking-tight text-[#111827]">
              ASCII Privacy Engine
            </span>
            <span className="hidden sm:inline-block text-[11px] font-medium text-[#6B7280] bg-[#F8F9FA] border border-[#E5E7EB] px-2 py-0.5 rounded-full">
              DPDP Act 2023
            </span>
          </div>

          <nav className="hidden md:flex items-center space-x-8 text-[13.5px] font-medium text-[#4B5563]">
            <button onClick={() => onOpenTab("gov-org")} className="hover:text-[#111827] transition-colors">
              Governance Flow
            </button>
            <button onClick={() => onOpenTab("consent")} className="hover:text-[#111827] transition-colors">
              Consent SDK
            </button>
            <button onClick={() => onOpenTab("dsr")} className="hover:text-[#111827] transition-colors">
              DSR &amp; SLA
            </button>
          </nav>

          <div className="flex items-center space-x-3">
            <span className="hidden sm:inline-flex items-center space-x-1.5 text-[12px] font-medium text-[#4B5563] bg-[#F8F9FA] border border-[#E5E7EB] px-2.5 py-1 rounded-full">
              <span className={`w-2 h-2 rounded-full ${backendStatus === "ACTIVE" ? "bg-emerald-500" : "bg-amber-500"}`} />
              <span>Engine {backendStatus === "ACTIVE" ? "Online" : "Checking"}</span>
            </span>
            <button
              onClick={onEnterWorkspace}
              className="bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[13.5px] font-medium px-4 py-2 rounded-lg shadow-sm transition-all"
            >
              Open Workspace →
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main>
        <section className="max-w-6xl mx-auto px-6 pt-20 pb-16">
          <div className="max-w-3xl mx-auto text-center">
            <div className="inline-flex items-center space-x-2 bg-[#F8F9FA] border border-[#E5E7EB] px-3 py-1 rounded-full text-[12px] font-medium text-[#4B5563] mb-6">
              <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />
              <span>Multi-Tenant DPDP Compliance &amp; Consent Infrastructure</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-[#111827] leading-[1.15] mb-5">
              Privacy compliance, simplified for every client app.
            </h1>

            <p className="text-[16px] sm:text-[17px] text-[#4B5563] leading-relaxed max-w-2xl mx-auto mb-9">
              Map all 13 statutory RoPA forms, collect unbundled Section 6 consent with SHA-256 receipts, and manage 30-day DSR requests from one clean workspace.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={onEnterWorkspace}
                className="w-full sm:w-auto bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-[14px] font-medium px-6 py-3 rounded-lg shadow-[0_4px_14px_rgba(37,99,235,0.22)] transition-all"
              >
                Open Compliance Workspace →
              </button>
              <button
                onClick={() => onOpenTab("consent")}
                className="w-full sm:w-auto bg-[#FFFFFF] hover:bg-[#F8F9FA] text-[#111827] border border-[#E5E7EB] text-[14px] font-medium px-6 py-3 rounded-lg transition-all"
              >
                Try Consent Simulator
              </button>
            </div>
          </div>

          {/* Realistic UI Product Preview */}
          <div className="mt-16 bg-[#F8F9FA] border border-[#E5E7EB] rounded-2xl p-4 sm:p-6 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.06)]">
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl overflow-hidden">
              {/* Mock Window Bar */}
              <div className="px-5 py-3.5 border-b border-[#E5E7EB] flex items-center justify-between bg-[#FFFFFF]">
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E5E7EB]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E5E7EB]" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E5E7EB]" />
                  <span className="ml-3 text-[12px] font-medium text-[#6B7280]">
                    ASCII Trail-Delegation ERP • Compliance Overview
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#2563EB] bg-[#2563EB]/10 px-2.5 py-0.5 rounded-full">
                  Readiness: 100%
                </span>
              </div>

              {/* Preview Metrics */}
              <div className="p-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                {[
                  { label: "Entities & Companies", value: "2 ENT / 3 CMP", sub: "Form 01 Hierarchy" },
                  { label: "Personal Data Fields", value: "8 PII", sub: "Form 02 Risk Rated" },
                  { label: "Active Purposes", value: "5 Purposes", sub: "Sec 6 Unbundled" },
                  { label: "DSR SLA Window", value: "30 Days", sub: "Sec 11–14 Tracking" }
                ].map((stat, i) => (
                  <div key={i} className="bg-[#F8F9FA] border border-[#E5E7EB] rounded-xl p-4">
                    <div className="text-[12px] font-medium text-[#6B7280]">{stat.label}</div>
                    <div className="text-[20px] font-semibold text-[#111827] mt-1 tracking-tight">{stat.value}</div>
                    <div className="text-[11px] text-[#6B7280] mt-1">{stat.sub}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 3-Column Feature Grid */}
        <section className="border-t border-[#E5E7EB] bg-[#F8F9FA]">
          <div className="max-w-6xl mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
              <div className="w-9 h-9 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center font-semibold text-sm mb-4">
                01
              </div>
              <h3 className="text-[16px] font-semibold text-[#111827] mb-2">13 Statutory RoPA Forms</h3>
              <p className="text-[13.5px] text-[#4B5563] leading-relaxed">
                Organize entities, companies, departments, PII catalogs, storage locations, and vendor DPAs in one structured register.
              </p>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
              <div className="w-9 h-9 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center font-semibold text-sm mb-4">
                02
              </div>
              <h3 className="text-[16px] font-semibold text-[#111827] mb-2">Section 5–6 Consent &amp; VPC</h3>
              <p className="text-[13.5px] text-[#4B5563] leading-relaxed">
                Deliver multilingual notices, unbundled opt-in checkboxes, Section 9 minor age-gating, and instant SHA-256 consent receipts.
              </p>
            </div>

            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-6 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
              <div className="w-9 h-9 rounded-lg bg-[#2563EB]/10 text-[#2563EB] flex items-center justify-center font-semibold text-sm mb-4">
                03
              </div>
              <h3 className="text-[16px] font-semibold text-[#111827] mb-2">DSR, Crypto &amp; Breach SLA</h3>
              <p className="text-[13.5px] text-[#4B5563] leading-relaxed">
                Automate 1-click consent withdrawal, 30-day access/erasure SLAs, AES-256-GCM field encryption, and 72-hour DPBI breach triage.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E5E7EB] bg-[#FFFFFF]">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between text-[12.5px] text-[#6B7280]">
          <span>ASCII Online Solutions Pvt. Ltd. • DPDP Compliance Engine</span>
          <span className="mt-2 sm:mt-0">DPO: compliance@asciionline.com</span>
        </div>
      </footer>
    </div>
  );
}
