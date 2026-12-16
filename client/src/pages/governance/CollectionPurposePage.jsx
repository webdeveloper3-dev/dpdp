import React, { useEffect } from "react";
import { Target, ArrowRight } from "lucide-react";
import { hasSectionPermission } from "../../utils/auth";
import PageHeader from "../../components/ui/PageHeader";
import Button from "../../components/ui/Button";
import Form05Collection from "../../components/governance/Form05Collection";
import Form06Principals from "../../components/governance/Form06Principals";
import Form07Purposes from "../../components/governance/Form07Purposes";
import ScopeSelector from "../../components/governance/ScopeSelector";

export default function CollectionPurposePage({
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
    { id: "05", label: `Collection Points (${counts.form05_collectionPoints ?? 0})` },
    { id: "06", label: `User Groups & Minors (${counts.form06_principalCategories ?? 0})` },
    { id: "07", label: `Purposes & Activities (${counts.form07_purposes ?? 0})` }
  ].filter((t) => hasSectionPermission(currentUser, "gov-collection", t.id, "view"));

  useEffect(() => {
    if (visibleTabs.length > 0 && !visibleTabs.some((t) => t.id === subTab)) {
      setSubTab(visibleTabs[0].id);
    }
  }, [subTab, visibleTabs.length]);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Target}
        badge="Step 3 of 4"
        title="Collection & Purpose"
        description="Define collection points, user categories (including minors), and lawful purposes."
        step={3}
        onSelectStep={onSelectStep}
        action={
          <Button size="sm" onClick={onNext}>
            <span>Next: Rules &amp; Safeguards</span>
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
        {subTab === "05" && <Form05Collection tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
        {subTab === "06" && <Form06Principals tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
        {subTab === "07" && <Form07Purposes tenantId={tenantId} scopeEntity={scopeEntity} scopeCompany={scopeCompany} />}
      </div>
    </div>
  );
}
