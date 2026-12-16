import React, { useEffect, useState } from "react";
import { UserCog, Plus, Search, Pencil, Trash2 } from "lucide-react";
import { API_BASE } from "../../config";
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
    is_active: true
  });

  const loadAll = async () => {
    try {
      const [rU, rE] = await Promise.all([
        fetch(`${API_BASE}/dpdp/users`).then((r) => r.json()),
        fetch(`${API_BASE}/dpdp/ropa/entity?tenant_id=${tenantId}`).then((r) => r.json())
      ]);
      if (rU.success) setUsers(rU.users);
      if (rE.success) setEntities(rE.items);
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
      is_active: true
    });
    setDrawerOpen(true);
  };

  const startEdit = (u) => {
    const isAll = (u.assigned_entities || []).includes("*");
    setEditingId(u.user_id);
    setForm({
      full_name: u.full_name || "",
      email: u.email || "",
      password: "",
      role: u.role || "VIEWER",
      allEntities: isAll,
      assigned_entities: isAll ? [] : u.assigned_entities || [],
      is_active: u.is_active !== false
    });
    setDrawerOpen(true);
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
        title={editingId ? `Edit User (${editingId})` : "Create New User"}
        subtitle="Assign role and Entity-level access permissions."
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
            onChange={(e) => setForm({ ...form, role: e.target.value })}
          >
            <option value="SUPER_ADMIN">SUPER_ADMIN (Full Platform & User Control)</option>
            <option value="ENTITY_ADMIN">ENTITY_ADMIN (Full Access to Assigned Entities)</option>
            <option value="EDITOR">EDITOR (Add & Edit in Assigned Entities)</option>
            <option value="VIEWER">VIEWER (Read-Only in Assigned Entities)</option>
          </Select>

          {form.role !== "SUPER_ADMIN" && (
            <div className="space-y-2 pt-2 border-t border-hairline">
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
          )}

          <Select
            label="Account Status"
            value={String(form.is_active)}
            onChange={(e) => setForm({ ...form, is_active: e.target.value === "true" })}
          >
            <option value="true">Active</option>
            <option value="false">Disabled</option>
          </Select>

          <div className="pt-4 border-t border-hairline flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDrawerOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? "Save Changes" : "Create User"}</Button>
          </div>
        </form>
      </Drawer>
    </div>
  );
}
