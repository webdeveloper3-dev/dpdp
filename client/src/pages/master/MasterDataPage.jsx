import React, { useState } from "react";
import { SlidersHorizontal, Plus, Pencil, Check, X, Trash2, RotateCcw } from "lucide-react";
import { API_BASE } from "../../config";
import PageHeader from "../../components/ui/PageHeader";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Badge from "../../components/ui/Badge";
import { useToast } from "../../components/ui/Toast";
import { useConfirm } from "../../components/ui/ConfirmDialog";
import {
  MASTER_CATEGORIES,
  loadAllMasters,
  saveMasterCategory,
  resetAllMasters
} from "../../utils/masterStore";

export default function MasterDataPage({ currentUser }) {
  const { addToast } = useToast();
  const confirmAction = useConfirm();
  const isSuper = currentUser?.role === "SUPER_ADMIN";
  const defaultScope = isSuper
    ? "GLOBAL"
    : (currentUser?.assigned_entities?.[0] && currentUser.assigned_entities[0] !== "*"
      ? currentUser.assigned_entities[0]
      : currentUser?.user_id || "GLOBAL");
  const [scopeKey, setScopeKey] = useState(defaultScope);
  const [masters, setMasters] = useState(() => loadAllMasters(defaultScope));
  const [activeKey, setActiveKey] = useState(MASTER_CATEGORIES[0].key);
  const [newValue, setNewValue] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [editingVal, setEditingVal] = useState(null);
  const [editValue, setEditValue] = useState("");
  const [editLabel, setEditLabel] = useState("");

  const activeCategory = MASTER_CATEGORIES.find((c) => c.key === activeKey) || MASTER_CATEGORIES[0];
  const currentList = masters[activeKey] || [];

  const logMasterChange = (actionType, recordId, details) => {
    fetch(`${API_BASE}/dpdp/logs`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        actionType,
        module: "Dropdown Masters",
        entityId: scopeKey !== "GLOBAL" ? scopeKey : null,
        recordId,
        details
      })
    }).catch(() => {});
  };

  const handleAddOption = (e) => {
    e.preventDefault();
    const val = newValue.trim();
    if (!val) return;
    if (currentList.some((o) => o.value === val)) {
      addToast("This option value already exists", "warning");
      return;
    }
    const updated = [...currentList, { value: val, label: newLabel.trim() || val }];
    setMasters(saveMasterCategory(activeKey, updated, scopeKey));
    setNewValue("");
    setNewLabel("");
    logMasterChange("CREATE", activeCategory.label, `Added "${val}" to ${activeCategory.label} (${scopeKey})`);
    addToast(`Added "${val}" to ${activeCategory.label} (${scopeKey})`, "success");
  };

  const handleRemoveOption = (val) => {
    const updated = currentList.filter((o) => o.value !== val);
    setMasters(saveMasterCategory(activeKey, updated, scopeKey));
    if (editingVal === val) setEditingVal(null);
    logMasterChange("DELETE", activeCategory.label, `Removed "${val}" from ${activeCategory.label} (${scopeKey})`);
    addToast(`Removed "${val}"`, "info");
  };

  const startEdit = (opt) => {
    setEditingVal(opt.value);
    setEditValue(opt.value);
    setEditLabel(opt.label || "");
  };

  const cancelEdit = () => {
    setEditingVal(null);
    setEditValue("");
    setEditLabel("");
  };

  const saveEdit = (oldVal) => {
    const nextVal = editValue.trim();
    if (!nextVal) {
      addToast("Option value cannot be empty", "warning");
      return;
    }
    if (nextVal !== oldVal && currentList.some((o) => o.value === nextVal)) {
      addToast("Another option with this value already exists", "warning");
      return;
    }
    const updated = currentList.map((o) =>
      o.value === oldVal ? { value: nextVal, label: editLabel.trim() || nextVal } : o
    );
    setMasters(saveMasterCategory(activeKey, updated, scopeKey));
    setEditingVal(null);
    logMasterChange(
      "UPDATE",
      activeCategory.label,
      `Updated "${oldVal}" → "${nextVal}" in ${activeCategory.label} (${scopeKey})`
    );
    addToast(`Updated "${nextVal}" in ${activeCategory.label} (${scopeKey})`, "success");
  };

  const handleReset = async () => {
    const ok = await confirmAction({
      title: "Reset Dropdown Masters?",
      message: "Reset this scope's Master dropdown options back to defaults?",
      confirmLabel: "Reset Defaults",
      variant: "warning"
    });
    if (!ok) return;
    setMasters(resetAllMasters(scopeKey));
    logMasterChange("UPDATE", scopeKey, `Reset all Dropdown Masters to defaults (${scopeKey})`);
    addToast("Master options reset to defaults", "info");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        icon={SlidersHorizontal}
        badge={scopeKey === "GLOBAL" ? "Global Defaults" : `Entity: ${scopeKey}`}
        title="Master Dropdowns & Options"
        description="Customized per Entity / Admin — changes here stay isolated to the selected scope."
        action={
          <div className="flex items-center gap-2">
            {isSuper && (
              <select
                value={scopeKey}
                onChange={(e) => {
                  setScopeKey(e.target.value);
                  setMasters(loadAllMasters(e.target.value));
                  cancelEdit();
                }}
                className="h-8 px-2.5 rounded-md bg-canvas border border-hairline text-[12.5px] text-ink-primary outline-none"
              >
                <option value="GLOBAL">Global Defaults</option>
                <option value="ENT-01">Entity ENT-01</option>
                <option value="ENT-02">Entity ENT-02</option>
              </select>
            )}
            <Button variant="secondary" size="sm" onClick={handleReset}>
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Defaults
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Category List */}
        <div className="lg:col-span-4 bg-surface border border-hairline rounded-xl shadow-soft overflow-hidden">
          <div className="px-4 py-3 border-b border-hairline text-[12px] font-semibold uppercase tracking-wider text-ink-muted">
            Dropdown Categories ({MASTER_CATEGORIES.length})
          </div>
          <div className="divide-y divide-hairline">
            {MASTER_CATEGORIES.map((cat) => {
              const isSel = cat.key === activeKey;
              const count = (masters[cat.key] || []).length;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => {
                    setActiveKey(cat.key);
                    cancelEdit();
                  }}
                  className={`w-full px-4 py-3 flex items-center justify-between text-left transition-colors ${isSel ? "bg-brand/10 text-brand" : "hover:bg-hover text-ink-primary"
                    }`}
                >
                  <div>
                    <div className="text-[13.5px] font-medium">{cat.label}</div>
                    <div className="text-[11px] text-ink-muted">{cat.formRef}</div>
                  </div>
                  <Badge variant={isSel ? "accent" : "neutral"}>{count}</Badge>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Options Editor */}
        <div className="lg:col-span-8 bg-surface border border-hairline rounded-xl shadow-soft p-5 space-y-5">
          <div className="pb-3 border-b border-hairline flex items-center justify-between">
            <div>
              <h2 className="text-[16px] font-semibold text-ink-primary">{activeCategory.label}</h2>
              <p className="text-[12.5px] text-ink-muted">Used in {activeCategory.formRef} dropdowns</p>
            </div>
            <Badge variant="accent">{currentList.length} Options</Badge>
          </div>

          <form onSubmit={handleAddOption} className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <Input
                label="Option Value *"
                required
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="e.g. SaaS Portal"
              />
            </div>
            <div className="sm:col-span-5">
              <Input
                label="Display Label (Optional)"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="e.g. SaaS Web Portal"
              />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" size="md" className="w-full">
                <Plus className="w-3.5 h-3.5" />
                Add
              </Button>
            </div>
          </form>

          <div className="border border-hairline rounded-lg overflow-hidden">
            <table className="w-full text-left text-[13.5px]">
              <thead className="bg-subtle/70 text-[11.5px] uppercase tracking-wider text-ink-muted border-b border-hairline">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Value</th>
                  <th className="py-2.5 px-4 font-semibold">Display Label</th>
                  <th className="py-2.5 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {currentList.map((opt) => {
                  const isEditing = editingVal === opt.value;
                  return (
                    <tr key={opt.value} className="hover:bg-hover/70 transition-colors">
                      <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-brand">
                        {isEditing ? (
                          <input
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-full h-8 px-2.5 rounded-md bg-canvas border border-hairline text-[12.5px] font-mono text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                          />
                        ) : (
                          opt.value
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-ink-primary">
                        {isEditing ? (
                          <input
                            value={editLabel}
                            onChange={(e) => setEditLabel(e.target.value)}
                            placeholder="Display Label"
                            className="w-full h-8 px-2.5 rounded-md bg-canvas border border-hairline text-[13px] text-ink-primary focus:outline-none focus:ring-2 focus:ring-brand/25 focus:border-brand"
                          />
                        ) : (
                          opt.label
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        {isEditing ? (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => saveEdit(opt.value)}
                              aria-label={`Save ${opt.value}`}
                              title="Save"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-medium text-emerald-600 hover:bg-emerald-500/10 transition-colors"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Save</span>
                            </button>
                            <button
                              type="button"
                              onClick={cancelEdit}
                              aria-label="Cancel edit"
                              title="Cancel"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-medium text-ink-muted hover:text-ink-primary hover:bg-hover transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Cancel</span>
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(opt)}
                              aria-label={`Edit ${opt.value}`}
                              title="Edit"
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[12px] font-medium text-ink-secondary hover:text-brand hover:bg-brand/10 transition-colors"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveOption(opt.value)}
                              aria-label={`Remove ${opt.value}`}
                              title="Delete"
                              className="p-1.5 rounded-md text-ink-muted hover:text-rose-600 hover:bg-rose-500/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
