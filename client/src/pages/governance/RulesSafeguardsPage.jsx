import React from "react";
import { Shield, Download } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import Button from "../../components/ui/Button";
import Form08Retention from "../../components/governance/Form08Retention";
import Form09Access from "../../components/governance/Form09Access";
import Form10Processors from "../../components/governance/Form10Processors";
import Form11ThirdParty from "../../components/governance/Form11ThirdParty";
import Form12Security from "../../components/governance/Form12Security";
import ScopeSelector from "../../components/governance/ScopeSelector";

export default function RulesSafeguardsPage({
  tenantId,
  currentUser,
  counts,
  subTab,
  setSubTab,
  scopeEntity,
  setScopeEntity,
  scopeCompany,
  setScopeCompany,
  onExportDossier,
  onSelectStep
}) {
  return (
    <div className="space-y-5">
      <PageHeader
        icon={Shield}
        badge="Step 4 of 4"
        title="Rules & Safeguards"
        description="Configure retention schedules, role access, external vendors, and security controls."
        step={4}
        onSelectStep={onSelectStep}
        action={
          <Button variant="secondary" size="sm" onClick={onExportDossier}>
            <Download className="w-3.5 h-3.5 text-brand" />
            <span>Export RoPA Dossier</span>
          </Button>
        }
      />

      <ScopeSelector
        tenantId={tenantId}
        currentUser={currentUser}
        scopeEntity={scopeEntity}
        setScopeEntity={setScopeEntity}
        scopeCompany={scopeCompany}
        setScopeCompany={setScopeCompany}
      />

      <div className="inline-flex flex-wrap gap-1.5 bg-subtle/70 p-1 rounded-lg border border-hairline">
        {[
          { id: "08", label: `Retention (${counts.form08_retentionRules ?? 0})` },
          { id: "09", label: `Access Roles (${counts.form09_accessMatrix ?? 0})` },
          { id: "10", label: `Vendors & DPAs (${counts.form10_processors ?? 0})` },
          { id: "11", label: `3rd-Party Data (${counts.form11_thirdParty ?? 0})` },
          { id: "12", label: `Security Safeguards (${counts.form12_security ?? 0})` }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-1.5 rounded-md text-[13px] font-medium transition-all ${
              subTab === t.id ? "bg-surface text-ink-primary shadow-sm border border-hairline" : "text-ink-muted hover:text-ink-primary"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-surface border border-hairline rounded-xl p-5 shadow-soft">
        {subTab === "08" && <Form08Retention tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
        {subTab === "09" && <Form09Access tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
        {subTab === "10" && <Form10Processors tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
        {subTab === "11" && <Form11ThirdParty tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
        {subTab === "12" && <Form12Security tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
      </div>
    </div>
  );
}
