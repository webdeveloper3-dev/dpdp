import React, { useEffect } from "react";
import { Database, ArrowRight } from "lucide-react";
import { hasSectionPermission } from "../../utils/auth";
import PageHeader from "../../components/ui/PageHeader";
import Button from "../../components/ui/Button";
import Form02Catalog from "../../components/governance/Form02Catalog";
import Form03Apps from "../../components/governance/Form03Apps";
import Form04Storage from "../../components/governance/Form04Storage";
import Form10Processors from "../../components/governance/Form10Processors";
import FormLineage from "../../components/governance/FormLineage";
import ScopeSelector from "../../components/governance/ScopeSelector";

export default function DataStoragePage({
  tenantId,
  currentUser,
  counts,
  subTab,
  setSubTab,
  scopeEntity,
  setScopeEntity,
  scopeCompany,
  setScopeCompany,
  onNext,
  onSelectStep
}) {
  const visibleTabs = [
    { id: "02", label: `1. PII Fields (${counts.form02_catalog ?? 0})` },
    { id: "03", label: `2. Applications (${counts.form03_applications ?? 0})` },
    { id: "10", label: `3. Vendors & DPAs (${counts.form10_processors ?? 0})` },
    { id: "04", label: `4. Databases & Storage (${counts.form04_storageLocations ?? 0})` },
    { id: "lineage", label: "5. Cross-Dept Lineage" }
  ].filter((t) => hasSectionPermission(currentUser, "gov-data", t.id, "view"));

  useEffect(() => {
    if (visibleTabs.length > 0 && !visibleTabs.some((t) => t.id === subTab)) {
      setSubTab(visibleTabs[0].id);
    }
  }, [subTab, visibleTabs.length]);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Database}
        badge="Step 2 of 4"
        title="Data & Storage"
        description="Catalog personal data fields, applications, and storage locations."
        step={2}
        onSelectStep={onSelectStep}
        action={
          <Button size="sm" onClick={onNext}>
            <span>Next: Collection &amp; Purpose</span>
            <ArrowRight className="w-3.5 h-3.5" />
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
        {visibleTabs.map((t) => (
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
        {subTab === "02" && <Form02Catalog tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
        {subTab === "03" && <Form03Apps tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
        {subTab === "10" && <Form10Processors tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
        {subTab === "04" && <Form04Storage tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
        {subTab === "lineage" && <FormLineage tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
      </div>
    </div>
  );
}
