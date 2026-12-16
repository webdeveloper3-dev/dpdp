import React, { useEffect, useState } from "react";
import { UserCog, Plus, Search, Pencil, Trash2, ShieldCheck, RotateCcw, ChevronRight, ChevronDown } from "lucide-react";
import { API_BASE } from "../../config";
import { PORTAL_MODULES, ALL_PORTAL_PAGES, getDefaultPermissionsForRole } from "../../utils/auth";
import PageHeader from "../../components/ui/PageHeader";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Badge from "../../components/ui/Badge";
import Drawer from "../../components/ui/Drawer";
import EmptyState from "../../components/ui/EmptyState";
import { useToast } from "../../components/ui/Toast";
import { useConfirm } from "../../components/ui/ConfirmDialog";

const ROLE_BADGE = {
  SUPER_ADMIN: "danger",
  ENTITY_ADMIN: "accent",
  EDITOR: "warning",
  VIEWER: "neutral"
};

export default function UsersAccessPage({ tenantId, currentUser }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const [users, setUsers] = useState([]);
  const [entities, setEntities] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [functionsList, setFunctionsList] = useState([]);
  const [expandedPages, setExpandedPages] = useState({ "gov-org": true, "gov-data": true });
  const [search, setSearch] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "ENTITY_ADMIN",
    allEntities: false,
    assigned_entities: [],
    allCompanies: true,
    assigned_companies: [],
    allDepartments: true,
    assigned_departments: [],
    allFunctions: true,
    assigned_functions: [],
    permissions: getDefaultPermissionsForRole("ENTITY_ADMIN"),
    is_active: true
  });

  const loadAll = async () => {
    try {
      const [rU, rE, rC, rD, rF] = await Promise.all([
        fetch(`${API_BASE}/dpdp/users`).then((r) => r.json()),
        fetch(`${API_BASE}/dpdp/ropa/entity?tenant_id=${tenantId}`).then((r) => r.json()),
        fetch(`${API_BASE}/dpdp/ropa/company?tenant_id=${tenantId}`).then((r) => r.json()),
        fetch(`${API_BASE}/dpdp/ropa/department?tenant_id=${tenantId}`).then((r) => r.json()),
        fetch(`${API_BASE}/dpdp/ropa/function?tenant_id=${tenantId}`).then((r) => r.json())
      ]);
      if (rU.success) setUsers(rU.users);
      if (rE.success) setEntities(rE.items || []);
      if (rC.success) setCompanies(rC.items || []);
      if (rD.success) setDepartments(rD.items || []);
      if (rF.success) setFunctionsList(rF.items || []);
    } catch (_) {
      addToast("Failed to load users", "error");
    }
  };

  useEffect(() => {
    loadAll();
  }, [tenantId]);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      full_name: "",
      email: "",
      password: "",
      role: "ENTITY_ADMIN",
      allEntities: false,
      assigned_entities: entities[0] ? [entities[0].entity_id] : [],
      allCompanies: true,
      assigned_companies: [],
      allDepartments: true,
      assigned_departments: [],
      allFunctions: true,
      assigned_functions: [],
      permissions: getDefaultPermissionsForRole("ENTITY_ADMIN"),
      is_active: true
    });
    setDrawerOpen(true);
  };

  const startEdit = (u) => {
    const isAll = (u.assigned_entities || []).includes("*");
    const isAllCompanies = !u.assigned_companies || u.assigned_companies.includes("*");
    const isAllDepts = !u.assigned_departments || u.assigned_departments.includes("*");
    const isAllFuncs = !u.assigned_functions || u.assigned_functions.includes("*");
    const roleDefaults = getDefaultPermissionsForRole(u.role || "VIEWER");
    const mergedPerms = {};
    for (const p of ALL_PORTAL_PAGES) {
      const base = u.permissions?.[p.id] ? { ...roleDefaults[p.id], ...u.permissions[p.id] } : { ...roleDefaults[p.id] };
      if (p.sections) {
        const mergedSections = {};
        for (const sec of p.sections) {
          mergedSections[sec.id] = u.permissions?.[p.id]?.sections?.[sec.id]
            ? { ...roleDefaults[p.id]?.sections?.[sec.id], ...u.permissions[p.id].sections[sec.id] }
            : { view: Boolean(base.view), create: Boolean(base.create), edit: Boolean(base.edit), delete: Boolean(base.delete) };
        }
        base.sections = mergedSections;
      }
      mergedPerms[p.id] = base;
    }
    setEditingId(u.user_id);
    setForm({
      full_name: u.full_name || "",
      email: u.email || "",
      password: "",
      role: u.role || "VIEWER",
      allEntities: isAll,
      assigned_entities: isAll ? [] : u.assigned_entities || [],
      allCompanies: isAllCompanies,
      assigned_companies: isAllCompanies ? [] : u.assigned_companies || [],
      allDepartments: isAllDepts,
      assigned_departments: isAllDepts ? [] : u.assigned_departments || [],
      allFunctions: isAllFuncs,
      assigned_functions: isAllFuncs ? [] : u.assigned_functions || [],
      permissions: mergedPerms,
      is_active: u.is_active !== false
    });
    setDrawerOpen(true);
  };

  const toggleScopeItem = (field, idVal) => {
    setForm((prev) => {
      const list = prev[field] || [];
      const exists = list.includes(idVal);
      return {
        ...prev,
        [field]: exists ? list.filter((x) => x !== idVal) : [...list, idVal]
      };
    });
  };

  const togglePagePerm = (pageId, action) => {
    setForm((prev) => {
      const current = prev.permissions?.[pageId] || { view: false, create: false, edit: false, delete: false };
      const nextVal = !current[action];
      let nextPage;
      if (action === "view" && !nextVal) {
        nextPage = { ...current, view: false, create: false, edit: false, delete: false };
      } else if (action !== "view" && nextVal) {
        nextPage = { ...current, view: true, [action]: true };
      } else {
        nextPage = { ...current, [action]: nextVal };
      }
      if (current.sections) {
        const nextSections = {};
        for (const [secId, secPerm] of Object.entries(current.sections)) {
          if (action === "view" && !nextVal) {
            nextSections[secId] = { view: false, create: false, edit: false, delete: false };
          } else if (action !== "view" && nextVal) {
            nextSections[secId] = { ...secPerm, view: true, [action]: true };
          } else {
            nextSections[secId] = { ...secPerm, [action]: nextVal };
          }
        }
        nextPage.sections = nextSections;
      }
      return {
        ...prev,
        permissions: { ...prev.permissions, [pageId]: nextPage }
      };
    });
  };

  const togglePageAll = (pageId) => {
    setForm((prev) => {
      const current = prev.permissions?.[pageId] || {};
      const isAll = current.view && current.create && current.edit && current.delete;
      const nextVal = { view: !isAll, create: !isAll, edit: !isAll, delete: !isAll };
      if (current.sections) {
        const nextSections = {};
        for (const secId of Object.keys(current.sections)) {
          nextSections[secId] = { ...nextVal };
        }
        nextVal.sections = nextSections;
      }
      return {
        ...prev,
        permissions: {
          ...prev.permissions,
          [pageId]: nextVal
        }
      };
    });
  };

  const toggleSectionPerm = (pageId, secId, action) => {
    setForm((prev) => {
      const pagePerm = prev.permissions?.[pageId] || { view: false, create: false, edit: false, delete: false, sections: {} };
      const curSec = pagePerm.sections?.[secId] || { view: false, create: false, edit: false, delete: false };
      const nextVal = !curSec[action];
      let nextSec;
      if (action === "view" && !nextVal) {
        nextSec = { view: false, create: false, edit: false, delete: false };
      } else if (action !== "view" && nextVal) {
        nextSec = { ...curSec, view: true, [action]: true };
      } else {
        nextSec = { ...curSec, [action]: nextVal };
      }
      const nextSections = { ...(pagePerm.sections || {}), [secId]: nextSec };
      const anyView = Object.values(nextSections).some((s) => s.view);
      const anyCreate = Object.values(nextSections).some((s) => s.create);
      const anyEdit = Object.values(nextSections).some((s) => s.edit);
      const anyDelete = Object.values(nextSections).some((s) => s.delete);
      return {
        ...prev,
        permissions: {
          ...prev.permissions,
          [pageId]: {
            view: anyView,
            create: anyCreate,
            edit: anyEdit,
            delete: anyDelete,
            sections: nextSections
          }
        }
      };
    });
  };

  const toggleSectionAll = (pageId, secId) => {
    setForm((prev) => {
      const pagePerm = prev.permissions?.[pageId] || { sections: {} };
      const curSec = pagePerm.sections?.[secId] || {};
      const isAll = curSec.view && curSec.create && curSec.edit && curSec.delete;
      const nextSections = {
        ...(pagePerm.sections || {}),
        [secId]: { view: !isAll, create: !isAll, edit: !isAll, delete: !isAll }
      };
      return {
        ...prev,
        permissions: {
          ...prev.permissions,
          [pageId]: {
            view: Object.values(nextSections).some((s) => s.view),
            create: Object.values(nextSections).some((s) => s.create),
            edit: Object.values(nextSections).some((s) => s.edit),
            delete: Object.values(nextSections).some((s) => s.delete),
            sections: nextSections
          }
        }
      };
    });
  };

  const toggleModuleAll = (pages) => {
    setForm((prev) => {
      const allEnabled = pages.every((p) => {
        const c = prev.permissions?.[p.id];
        return c?.view && c?.create && c?.edit && c?.delete;
      });
      const nextPerms = { ...prev.permissions };
      for (const p of pages) {
        const val = {
          view: !allEnabled,
          create: !allEnabled,
          edit: !allEnabled,
          delete: !allEnabled
        };
        if (p.sections) {
          const secs = {};
          for (const sec of p.sections) {
            secs[sec.id] = { ...val };
          }
          val.sections = secs;
        }
        nextPerms[p.id] = val;
      }
      return { ...prev, permissions: nextPerms };
    });
  };

  const toggleEntity = (entId) => {
    setForm((prev) => {
      const exists = prev.assigned_entities.includes(entId);
      const next = exists
        ? prev.assigned_entities.filter((x) => x !== entId)
        : [...prev.assigned_entities, entId];
      return { ...prev, assigned_entities: next };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const payload = {
      full_name: form.full_name,
      email: form.email,
      role: form.role,
      assigned_entities:
        form.role === "SUPER_ADMIN" || form.allEntities
          ? ["*"]
          : form.assigned_entities,
      assigned_companies:
        form.role === "SUPER_ADMIN" || form.allCompanies
          ? ["*"]
          : form.assigned_companies,
      assigned_departments:
        form.role === "SUPER_ADMIN" || form.allDepartments
          ? ["*"]
          : form.assigned_departments,
      assigned_functions:
        form.role === "SUPER_ADMIN" || form.allFunctions
          ? ["*"]
          : form.assigned_functions,
      permissions: form.role === "SUPER_ADMIN" ? null : form.permissions,
      is_active: form.is_active
    };
    if (form.password.trim()) payload.password = form.password;

    const url = editingId ? `${API_BASE}/dpdp/users/${editingId}` : `${API_BASE}/dpdp/users`;
    const method = editingId ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload)
    });
    const j = await res.json();
    if (!res.ok || !j.success) {
      addToast(j.message || "Failed to save user", "error");
      return;
    }
    addToast(editingId ? `User ${editingId} updated` : `User ${j.user.user_id} created`, "success");
    setDrawerOpen(false);
    loadAll();
  };

  const handleDelete = async (u) => {
    const ok = await confirmAction({
      title: `Delete User "${u.full_name}"?`,
      message: `Remove user account (${u.email}) and revoke access?`,
      confirmLabel: "Delete User",
      variant: "danger"
    });
    if (!ok) return;
    const res = await fetch(`${API_BASE}/dpdp/users/${u.user_id}`, { method: "DELETE" });
    const j = await res.json();
    if (!res.ok || !j.success) {
      addToast(j.message || "Cannot delete user", "error");
      return;
    }
    addToast(`User ${u.full_name} deleted`, "info");
    loadAll();
  };

  const filtered = users.filter(
    (u) =>
      !search.trim() ||
      u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.role?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-5">
      <PageHeader
        icon={UserCog}
        badge="Super Admin"
        title="Users & Entity Access Control"
        description="Create users, assign roles, and restrict access to specific Entities."
        action={
          <Button size="sm" onClick={openCreate}>
            <Plus className="w-3.5 h-3.5" />
            Add User
          </Button>
        }
      />

      <div className="bg-surface border border-hairline rounded-xl shadow-soft overflow-hidden">
        <div className="px-5 py-3.5 border-b border-hairline flex items-center justify-between gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-ink-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name, email, or role..."
              className="h-8 pl-8 pr-3 w-64 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary placeholder:text-ink-muted focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
            />
          </div>
          <Badge variant="neutral">{filtered.length} Users</Badge>
        </div>

        {filtered.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={UserCog}
              title="No users found"
              description="Add team members and assign them to specific Entities."
              actionLabel="+ Add User"
              onAction={openCreate}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13.5px]">
              <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-3 px-4 font-semibold">ID</th>
                  <th className="py-3 px-4 font-semibold">User</th>
                  <th className="py-3 px-4 font-semibold">Role</th>
                  <th className="py-3 px-4 font-semibold">Assigned Entities</th>
                  <th className="py-3 px-4 font-semibold">Module Access</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {filtered.map((u) => (
                  <tr key={u.user_id} className="hover:bg-hover/70 transition-colors">
                    <td className="py-3 px-4 font-mono text-[12px] font-medium text-brand">{u.user_id}</td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-ink-primary">{u.full_name}</div>
                      <div className="text-[12px] text-ink-muted">{u.email}</div>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={ROLE_BADGE[u.role] || "neutral"}>{u.role}</Badge>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap gap-1">
                        {(u.assigned_entities || []).includes("*") ? (
                          <Badge variant="success">All Entities (*)</Badge>
                        ) : (
                          (u.assigned_entities || []).map((eid) => (
                            <Badge key={eid} variant="neutral">{eid}</Badge>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {u.role === "SUPER_ADMIN" ? (
                        <Badge variant="accent">All {ALL_PORTAL_PAGES.length} Pages</Badge>
                      ) : (
                        (() => {
                          const effective = u.permissions || getDefaultPermissionsForRole(u.role);
                          const count = ALL_PORTAL_PAGES.filter((p) => effective?.[p.id]?.view).length;
                          return (
                            <Badge variant={count > 0 ? "neutral" : "warning"}>
                              {count} / {ALL_PORTAL_PAGES.length} Pages
                            </Badge>
                          );
                        })()
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant={u.is_active ? "success" : "danger"}>
                        {u.is_active ? "Active" : "Disabled"}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(u)}
                          aria-label="Edit user"
                          className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-subtle transition-colors"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        {currentUser?.user_id !== u.user_id && (
                          <button
                            type="button"
                            onClick={() => handleDelete(u)}
                            aria-label="Delete user"
                            className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Drawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        width="max-w-2xl"
        title={editingId ? `Edit User (${editingId})` : "Create New User"}
        subtitle="Assign role, Entity scope, and module/page-wise CRUD permissions."
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Full Name *"
            required
            autoComplete="off"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            placeholder="e.g. Coach Victor Fernandes"
          />
          <Input
            label="Email Address *"
            type="email"
            required
            autoComplete="off"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            placeholder="victor@stpeterschool.edu.in"
          />
          <Input
            label={editingId ? "New Password (leave blank to keep)" : "Password *"}
            type="password"
            required={!editingId}
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            placeholder="••••••••"
          />
          <Select
            label="Role *"
            value={form.role}
            onChange={(e) => {
              const nextRole = e.target.value;
              setForm((prev) => ({
                ...prev,
                role: nextRole,
                permissions: getDefaultPermissionsForRole(nextRole)
              }));
            }}
          >
            <option value="SUPER_ADMIN">SUPER_ADMIN (Full Platform & User Control)</option>
            <option value="ENTITY_ADMIN">ENTITY_ADMIN (Full Access to Assigned Entities)</option>
            <option value="EDITOR">EDITOR (Add & Edit in Assigned Entities)</option>
            <option value="VIEWER">VIEWER (Read-Only in Assigned Entities)</option>
          </Select>

          {form.role !== "SUPER_ADMIN" && (
            <div className="space-y-3 pt-2 border-t border-hairline">
              <div className="space-y-2">
                <label className="block text-[12px] font-medium text-ink-secondary">
                  Assign Entities
                </label>
                <label className="flex items-center gap-2 text-[13px] text-ink-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allEntities}
                    onChange={(e) => setForm({ ...form, allEntities: e.target.checked })}
                    className="rounded border-hairline"
                  />
                  <span>All Entities (*)</span>
                </label>
                {!form.allEntities && (
                  <div className="space-y-1.5 pl-1 pt-1">
                    {entities.map((ent) => (
                      <label key={ent.entity_id} className="flex items-center gap-2 text-[13px] text-ink-secondary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.assigned_entities.includes(ent.entity_id)}
                          onChange={() => toggleEntity(ent.entity_id)}
                          className="rounded border-hairline"
                        />
                        <span className="font-mono text-[12px] text-brand">{ent.entity_id}</span>
                        <span>{ent.entity_name}</span>
                      </label>
                    ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-hairline/70">
                <label className="block text-[12px] font-medium text-ink-secondary">
                  Assign Companies / Campuses (Entity-Wise)
                </label>
                <label className="flex items-center gap-2 text-[13px] text-ink-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allCompanies}
                    onChange={(e) => setForm({ ...form, allCompanies: e.target.checked })}
                    className="rounded border-hairline"
                  />
                  <span>All Companies (*)</span>
                </label>
                {!form.allCompanies && (
                  <div className="space-y-1.5 pl-1 pt-1">
                    {companies
                      .filter((c) => form.allEntities || form.assigned_entities.length === 0 || form.assigned_entities.includes(c.entity_id))
                      .map((cmp) => (
                        <label key={cmp.company_id} className="flex items-center gap-2 text-[12.5px] text-ink-secondary cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.assigned_companies.includes(cmp.company_id)}
                            onChange={() => toggleScopeItem("assigned_companies", cmp.company_id)}
                            className="rounded border-hairline"
                          />
                          <span className="font-mono text-[11.5px] text-brand">{cmp.company_id}</span>
                          <span>{cmp.company_name}</span>
                          <span className="text-[11px] text-ink-muted">({cmp.entity_id})</span>
                        </label>
                      ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-hairline/70">
                <label className="block text-[12px] font-medium text-ink-secondary">
                  Assign Departments (Department-Wise Access)
                </label>
                <label className="flex items-center gap-2 text-[13px] text-ink-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allDepartments}
                    onChange={(e) => setForm({ ...form, allDepartments: e.target.checked })}
                    className="rounded border-hairline"
                  />
                  <span>All Departments (*)</span>
                </label>
                {!form.allDepartments && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-1 pt-1">
                    {departments
                      .filter((d) => form.allCompanies || form.assigned_companies.length === 0 || !d.company_id || form.assigned_companies.includes(d.company_id))
                      .map((dep) => (
                        <label key={dep.department_id} className="flex items-center gap-2 text-[12.5px] text-ink-secondary cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.assigned_departments.includes(dep.department_id)}
                            onChange={() => toggleScopeItem("assigned_departments", dep.department_id)}
                            className="rounded border-hairline"
                          />
                          <span className="font-mono text-[11.5px] text-brand">{dep.department_id}</span>
                          <span className="truncate">{dep.department_name}</span>
                        </label>
                      ))}
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-hairline/70">
                <label className="block text-[12px] font-medium text-ink-secondary">
                  Assign Functions (Function-Wise Process Access)
                </label>
                <label className="flex items-center gap-2 text-[13px] text-ink-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.allFunctions}
                    onChange={(e) => setForm({ ...form, allFunctions: e.target.checked })}
                    className="rounded border-hairline"
                  />
                  <span>All Functions (*)</span>
                </label>
                {!form.allFunctions && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-1 pt-1 max-h-44 overflow-y-auto">
                    {functionsList
                      .filter((f) => form.allDepartments || form.assigned_departments.length === 0 || form.assigned_departments.includes(f.department_id))
                      .map((fn) => (
                        <label key={fn.function_id} className="flex items-center gap-2 text-[12px] text-ink-secondary cursor-pointer">
                          <input
                            type="checkbox"
                            checked={form.assigned_functions.includes(fn.function_id)}
                            onChange={() => toggleScopeItem("assigned_functions", fn.function_id)}
                            className="rounded border-hairline"
                          />
                          <span className="font-mono text-[11px] text-brand">{fn.function_id}</span>
                          <span className="truncate">{fn.function_name}</span>
                          <span className="text-[10.5px] text-ink-muted">({fn.department_id})</span>
                        </label>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          <Select
            label="Account Status"
            value={String(form.is_active)}
            onChange={(e) => setForm({ ...form, is_active: e.target.value === "true" })}
          >
            <option value="true">Active</option>
            <option value="false">Disabled</option>
          </Select>

          {form.role === "SUPER_ADMIN" && (
            <div className="p-3.5 rounded-lg border border-brand/30 bg-brand/5 space-y-1.5">
              <div className="flex items-center gap-2 text-[12.5px] font-semibold text-ink-primary">
                <ShieldCheck className="w-4 h-4 text-brand" />
                <span>Full Platform Access (Super Admin)</span>
              </div>
              <p className="text-[12px] text-ink-muted">
                Super Admin has unrestricted View, Create, Edit, and Delete access across{" "}
                <strong className="text-ink-primary">All Entities (*)</strong> and all{" "}
                <strong className="text-ink-primary">{ALL_PORTAL_PAGES.length} portal pages</strong>. Change Role to{" "}
                <span className="font-mono text-ink-secondary">ENTITY_ADMIN</span>,{" "}
                <span className="font-mono text-ink-secondary">EDITOR</span>, or{" "}
                <span className="font-mono text-ink-secondary">VIEWER</span> to customize Entities and page-wise permissions.
              </p>
            </div>
          )}

          {form.role !== "SUPER_ADMIN" && (
            <div className="space-y-3 pt-3 border-t border-hairline">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-primary">
                    <ShieldCheck className="w-4 h-4 text-brand" />
                    <span>Module &amp; Page-Wise Permissions</span>
                  </div>
                  <p className="text-[11.5px] text-ink-muted">
                    Choose which pages this user can open and whether they can Create, Edit, or Delete records.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setForm((prev) => ({ ...prev, permissions: getDefaultPermissionsForRole(prev.role) }))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-hairline bg-canvas hover:bg-hover text-[11.5px] font-medium text-ink-secondary transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Role Defaults</span>
                </button>
              </div>

              <div className="space-y-3">
                {PORTAL_MODULES.map((mod) => {
                  const modAllOn = mod.pages.every((p) => {
                    const c = form.permissions?.[p.id];
                    return c?.view && c?.create && c?.edit && c?.delete;
                  });
                  return (
                    <div key={mod.module} className="border border-hairline rounded-lg overflow-hidden bg-canvas/40">
                      <div className="px-3 py-2 bg-subtle/70 border-b border-hairline flex items-center justify-between">
                        <span className="text-[12px] font-semibold text-ink-primary">{mod.module}</span>
                        <button
                          type="button"
                          onClick={() => toggleModuleAll(mod.pages)}
                          className="text-[11px] font-medium text-brand hover:underline"
                        >
                          {modAllOn ? "Clear Module" : "Allow Full Module"}
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-[12px]">
                          <thead className="text-[10.5px] uppercase tracking-wider text-ink-muted border-b border-hairline/70">
                            <tr>
                              <th className="py-1.5 px-3 font-semibold">Page</th>
                              <th className="py-1.5 px-2 text-center font-semibold">View</th>
                              <th className="py-1.5 px-2 text-center font-semibold">Create</th>
                              <th className="py-1.5 px-2 text-center font-semibold">Edit</th>
                              <th className="py-1.5 px-2 text-center font-semibold">Delete</th>
                              <th className="py-1.5 px-2 text-center font-semibold">All</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-hairline/60">
                            {mod.pages.map((p) => {
                              const perm = form.permissions?.[p.id] || { view: false, create: false, edit: false, delete: false };
                              const rowAll = perm.view && perm.create && perm.edit && perm.delete;
                              const hasSections = Array.isArray(p.sections) && p.sections.length > 0;
                              const isExpanded = Boolean(expandedPages[p.id]);
                              return (
                                <React.Fragment key={p.id}>
                                  <tr className="hover:bg-hover/50">
                                    <td className="py-2 px-3">
                                      <div className="flex items-center gap-2">
                                        <span className="font-medium text-ink-primary">{p.label}</span>
                                        {hasSections && (
                                          <button
                                            type="button"
                                            onClick={() => setExpandedPages((prev) => ({ ...prev, [p.id]: !prev[p.id] }))}
                                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-subtle hover:bg-hover text-[10.5px] font-medium text-ink-secondary"
                                          >
                                            {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                                            <span>{p.sections.length} Sections</span>
                                          </button>
                                        )}
                                      </div>
                                      <div className="text-[11px] text-ink-muted">{p.description}</div>
                                    </td>
                                    {["view", "create", "edit", "delete"].map((act) => (
                                      <td key={act} className="py-2 px-2 text-center">
                                        <input
                                          type="checkbox"
                                          checked={Boolean(perm[act])}
                                          onChange={() => togglePagePerm(p.id, act)}
                                          aria-label={`${p.label} ${act}`}
                                          className="rounded border-hairline cursor-pointer accent-brand"
                                        />
                                      </td>
                                    ))}
                                    <td className="py-2 px-2 text-center">
                                      <input
                                        type="checkbox"
                                        checked={Boolean(rowAll)}
                                        onChange={() => togglePageAll(p.id)}
                                        aria-label={`${p.label} all permissions`}
                                        className="rounded border-hairline cursor-pointer accent-brand"
                                      />
                                    </td>
                                  </tr>
                                  {hasSections && isExpanded && p.sections.map((sec) => {
                                    const secPerm = perm.sections?.[sec.id] || {
                                      view: Boolean(perm.view),
                                      create: Boolean(perm.create),
                                      edit: Boolean(perm.edit),
                                      delete: Boolean(perm.delete)
                                    };
                                    const secAll = secPerm.view && secPerm.create && secPerm.edit && secPerm.delete;
                                    return (
                                      <tr key={`${p.id}-${sec.id}`} className="bg-subtle/25 hover:bg-hover/40">
                                        <td className="py-1.5 pl-7 pr-3 text-[11.5px] text-ink-secondary">
                                          <span className="text-ink-muted mr-1.5">↳</span>
                                          <span>{sec.label}</span>
                                        </td>
                                        {["view", "create", "edit", "delete"].map((act) => (
                                          <td key={act} className="py-1.5 px-2 text-center">
                                            <input
                                              type="checkbox"
                                              checked={Boolean(secPerm[act])}
                                              onChange={() => toggleSectionPerm(p.id, sec.id, act)}
                                              aria-label={`${p.label} - ${sec.label} ${act}`}
                                              className="rounded border-hairline cursor-pointer accent-brand"
                                            />
                                          </td>
                                        ))}
                                        <td className="py-1.5 px-2 text-center">
                                          <input
                                            type="checkbox"
                                            checked={Boolean(secAll)}
                                            onChange={() => toggleSectionAll(p.id, sec.id)}
                                            aria-label={`${p.label} - ${sec.label} all`}
                                            className="rounded border-hairline cursor-pointer accent-brand"
                                          />
                                        </td>
                                      </tr>
                                    );
                                  })}
                                </React.Fragment>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="sticky bottom-0 -mx-5 -mb-5 px-5 py-3.5 bg-surface border-t border-hairline flex justify-end gap-2 z-20">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Create User"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
