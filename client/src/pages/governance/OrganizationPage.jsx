import React, { useEffect, useState } from "react";
import { Network, ArrowRight } from "lucide-react";
import PageHeader from "../../components/ui/PageHeader";
import Button from "../../components/ui/Button";
import Form01Hierarchy from "../../components/Form01Hierarchy";
import { hasSectionPermission, hasPagePermission } from "../../utils/auth";

const ORG_STEPS = [
  { id: "entity", section: "entities", num: 1, label: "Entity Group" },
  { id: "company", section: "companies", num: 2, label: "Company" },
  { id: "department", section: "departments", num: 3, label: "Department" },
  { id: "function", section: "functions", num: 4, label: "Function" },
  { id: "process", section: "processes", num: 5, label: "Process" }
];

export default function OrganizationPage({ tenantId, currentUser, orgRouteState, onOrgRouteChange, onChanged, onNext }) {
  const visibleSteps = ORG_STEPS.filter((s) => hasSectionPermission(currentUser, "gov-org", s.section, "view"));
  const rawLevel = orgRouteState?.orgLevel || "entity";
  const orgLevel = visibleSteps.some((s) => s.id === rawLevel)
    ? rawLevel
    : (visibleSteps[0]?.id || "entity");
  const [orgContext, setOrgContext] = useState({ ent: null, cmp: null, dep: null, fn: null });

  const setOrgLevel = (nextLevel) => {
    onOrgRouteChange?.((prev) => ({ ...prev, orgLevel: nextLevel }));
  };

  useEffect(() => {
    if (visibleSteps.length > 0 && !visibleSteps.some((s) => s.id === rawLevel)) {
      setOrgLevel(visibleSteps[0].id);
    }
  }, [rawLevel, visibleSteps.length]);

  const handleContextChange = (ctx) => {
    setOrgContext(ctx);
    const nextEnt = ctx.ent?.entity_id || null;
    const nextCmp = ctx.cmp?.company_id || null;
    const nextDep = ctx.dep?.department_id || null;
    const nextFn = ctx.fn?.function_id || null;
    onOrgRouteChange?.((prev) => {
      if (
        prev.orgEnt === nextEnt &&
        prev.orgCmp === nextCmp &&
        prev.orgDep === nextDep &&
        prev.orgFn === nextFn
      ) {
        return prev;
      }
      return {
        ...prev,
        orgEnt: nextEnt,
        orgCmp: nextCmp,
        orgDep: nextDep,
        orgFn: nextFn
      };
    });
  };

  const headerInfo = (() => {
    if (orgLevel === "company") {
      return {
        title: orgContext.ent ? `Companies — ${orgContext.ent.entity_name}` : "All Companies / Branches",
        badge: orgContext.ent ? orgContext.ent.entity_id : "Level 2 of 5",
        desc: orgContext.ent
          ? `Managing companies and branches inside ${orgContext.ent.entity_name}.`
          : "Select a company to view its departments."
      };
    }
    if (orgLevel === "department") {
      return {
        title: orgContext.cmp ? `Departments — ${orgContext.cmp.company_name}` : "All Departments",
        badge: orgContext.cmp ? orgContext.cmp.company_id : "Level 3 of 5",
        desc: orgContext.cmp
          ? `Managing departments inside ${orgContext.cmp.company_name}.`
          : "Select a department to view its functions."
      };
    }
    if (orgLevel === "function") {
      return {
        title: orgContext.dep ? `Functions — ${orgContext.dep.department_name}` : "All Functions",
        badge: orgContext.dep ? orgContext.dep.department_id : "Level 4 of 5",
        desc: orgContext.dep
          ? `Managing business functions under ${orgContext.dep.department_name}.`
          : "Select a function to view its processes."
      };
    }
    if (orgLevel === "process") {
      return {
        title: orgContext.fn ? `Processes — ${orgContext.fn.function_name}` : "All Processes",
        badge: orgContext.fn ? orgContext.fn.function_id : "Level 5 of 5",
        desc: orgContext.fn
          ? `Data-processing activities under ${orgContext.fn.function_name}.`
          : "All registered business processes."
      };
    }
    return {
      title: "Organization Structure — Entity Group",
      badge: "Level 1 of 5",
      desc: "Select an Entity Group to drill down into Companies → Departments → Functions → Processes."
    };
  })();

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Network}
        badge={headerInfo.badge}
        title={headerInfo.title}
        description={headerInfo.desc}
        customSteps={visibleSteps}
        activeCustomStep={orgLevel}
        onSelectCustomStep={setOrgLevel}
        action={
          hasPagePermission(currentUser, "gov-data", "view") ? (
            <Button
              size="sm"
              onClick={() =>
                onNext?.({
                  entityId: orgContext.ent?.entity_id || orgRouteState?.orgEnt || "ALL",
                  companyId: orgContext.cmp?.company_id || orgRouteState?.orgCmp || "ALL"
                })
              }
            >
              <span>Next: Data &amp; Storage</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          ) : null
        }
      />
      <Form01Hierarchy
        tenantId={tenantId}
        currentUser={currentUser}
        onChanged={onChanged}
        controlledLevel={orgLevel}
        onLevelChange={setOrgLevel}
        initialRouteIds={orgRouteState}
        onContextChange={handleContextChange}
      />
    </div>
  );
}
