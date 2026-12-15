import React, { useEffect, useState } from "react";
import { Building2, Building } from "lucide-react";
import { API_BASE } from "../../config";
import { isEntityAllowed } from "../../utils/auth";

export default function ScopeSelector({
  tenantId,
  currentUser,
  scopeEntity,
  setScopeEntity,
  scopeCompany,
  setScopeCompany
}) {
  const [entities, setEntities] = useState([]);
  const [companies, setCompanies] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch(`${API_BASE}/dpdp/ropa/entity?tenant_id=${tenantId}`).then((r) => r.json()),
      fetch(`${API_BASE}/dpdp/ropa/company?tenant_id=${tenantId}`).then((r) => r.json())
    ])
      .then(([rE, rC]) => {
        if (!active) return;
        const allowedEnts = (rE.success ? rE.items : []).filter((e) => isEntityAllowed(currentUser, e.entity_id));
        const allowedEntIds = new Set(allowedEnts.map((e) => e.entity_id));
        const allowedCmps = (rC.success ? rC.items : []).filter((c) => allowedEntIds.has(c.entity_id));
        setEntities(allowedEnts);
        setCompanies(allowedCmps);
        if (currentUser?.role !== "SUPER_ADMIN" && allowedEnts.length === 1 && scopeEntity === "ALL") {
          setScopeEntity(allowedEnts[0].entity_id);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [tenantId, currentUser?.user_id]);

  const filteredCompanies =
    scopeEntity === "ALL"
      ? companies
      : companies.filter((c) => c.entity_id === scopeEntity);

  return (
    <div className="bg-surface border border-hairline rounded-xl px-4 py-2.5 shadow-soft flex flex-wrap items-center gap-3 text-[13px]">
      <span className="text-[11.5px] font-semibold uppercase tracking-wider text-ink-muted">
        Working Scope:
      </span>

      <div className="flex items-center gap-2 bg-canvas border border-hairline rounded-md px-2.5 h-8">
        <Building2 className="w-3.5 h-3.5 text-brand flex-shrink-0" />
        <select
          aria-label="Filter by Entity"
          value={scopeEntity}
          onChange={(e) => {
            setScopeEntity(e.target.value);
            setScopeCompany("ALL");
          }}
          className="bg-transparent text-[12.5px] font-medium text-ink-primary outline-none cursor-pointer"
        >
          <option value="ALL" className="bg-surface">
            All Entities ({entities.length})
          </option>
          {entities.map((ent) => (
            <option key={ent.entity_id} value={ent.entity_id} className="bg-surface">
              {ent.entity_id} — {ent.entity_name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex items-center gap-2 bg-canvas border border-hairline rounded-md px-2.5 h-8">
        <Building className="w-3.5 h-3.5 text-brand flex-shrink-0" />
        <select
          aria-label="Filter by Company"
          value={scopeCompany}
          onChange={(e) => setScopeCompany(e.target.value)}
          className="bg-transparent text-[12.5px] font-medium text-ink-primary outline-none cursor-pointer"
        >
          <option value="ALL" className="bg-surface">
            All Companies ({filteredCompanies.length})
          </option>
          {filteredCompanies.map((cmp) => (
            <option key={cmp.company_id} value={cmp.company_id} className="bg-surface">
              {cmp.company_id} — {cmp.company_name}
            </option>
          ))}
        </select>
      </div>

      {(scopeEntity !== "ALL" || scopeCompany !== "ALL") && (
        <button
          type="button"
          onClick={() => {
            setScopeEntity("ALL");
            setScopeCompany("ALL");
          }}
          className="text-[12px] font-medium text-brand hover:underline ml-auto"
        >
          Clear Scope
        </button>
      )}
    </div>
  );
}
