import React, { useState } from "react";
import {
  ShieldCheck,
  Network,
  Database,
  Target,
  Building2,
  Languages,
  FileCheck2,
  UserCheck,
  Scale,
  KeyRound,
  ShieldAlert,
  Code2,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  Menu,
  X,
  Home,
  ChevronRight,
  SlidersHorizontal,
  Settings,
  LogOut,
  ScrollText,
  Workflow,
  Server
} from "lucide-react";
import Badge from "../components/ui/Badge";
import { hasPagePermission } from "../utils/auth";

export const NAV_GROUPS = [
  {
    title: "Admin & Audit",
    roles: ["SUPER_ADMIN", "ENTITY_ADMIN"],
    items: [
      { id: "admin-users", label: "Users & Access", icon: Settings, roles: ["SUPER_ADMIN"], keywords: "users roles super admin permissions rbac entity access" },
      { id: "activity-logs", label: "Activity & Audit Logs", icon: ScrollText, roles: ["SUPER_ADMIN", "ENTITY_ADMIN"], keywords: "logs audit login history edit delete activity" }
    ]
  },
  {
    title: "Master",
    roles: ["SUPER_ADMIN", "ENTITY_ADMIN"],
    items: [
      { id: "master-data", label: "Dropdown Masters", icon: SlidersHorizontal, keywords: "master options dropdowns config settings" }
    ]
  },
  {
    title: "DPDP Governance Portal",
    roles: ["SUPER_ADMIN", "ENTITY_ADMIN", "EDITOR", "VIEWER"],
    items: [
      { id: "gov-org", label: "1. Organization", icon: Building2, keywords: "entity company department function process hierarchy form 01" },
      { id: "gov-data", label: "2. Data & Storage", icon: Database, keywords: "pii catalog applications systems storage locations form 02 03 04" },
      { id: "gov-collection", label: "3. Collection & Purpose", icon: Target, keywords: "collection points principals minors purposes form 05 06 07" },
      { id: "gov-rules", label: "4. Rules & Safeguards", icon: Network, keywords: "retention rbac vendors processors third party security form 08 09 10 11 12" },
      { id: "data-flow", label: "Visual Data Flow", icon: Workflow, keywords: "diagram visual graph flow architecture nodes joints" }
    ]
  },
  {
    title: "Consent Management Portal",
    roles: ["SUPER_ADMIN", "ENTITY_ADMIN", "EDITOR"],
    items: [
      { id: "notices", label: "Notices & 24 Languages", icon: Languages, keywords: "section 5 translation form 13" },
      { id: "consent", label: "Consent Simulator", icon: FileCheck2, keywords: "section 6 opt-in receipt" },
      { id: "privacy", label: "User Privacy Center", icon: UserCheck, keywords: "withdraw consent lookup" },
      { id: "dsr", label: "DSR & Grievances", icon: Scale, keywords: "access erasure sla 30 days" }
    ]
  },
  {
    title: "Security & SDK",
    roles: ["SUPER_ADMIN"],
    items: [
      { id: "crypto", label: "Crypto Sandbox", icon: KeyRound, keywords: "aes encryption blind index" },
      { id: "breach", label: "72-Hr Breach Triage", icon: ShieldAlert, keywords: "incident dpbi section 8" },
      { id: "integration", label: "SDK Integration", icon: Code2, keywords: "api middleware node express" },
      { id: "api-reference", label: "API Reference", icon: Server, keywords: "api endpoints rest docs routes test" }
    ]
  }
];

export default function AppShell({
  activeTab,
  setActiveTab,
  breadcrumbExtra,
  clients,
  selectedTenant,
  onSelectTenant,
  onOpenNewClient,
  backendStatus,
  theme,
  onToggleTheme,
  onGoHome,
  onOpenCommandPalette,
  currentUser,
  onLogout,
  children
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeGroup = NAV_GROUPS.find((g) => g.items.some((i) => i.id === activeTab));
  const activeItem = activeGroup?.items.find((i) => i.id === activeTab);

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className={`h-[60px] px-3.5 border-b border-hairline flex items-center ${collapsed && !isMobile ? "justify-center" : "justify-between"}`}>
        <button
          type="button"
          onClick={onGoHome}
          className="flex items-center gap-2.5 text-left group focus:outline-none"
          title="Back to Landing Page"
        >
          <div className="w-8 h-8 rounded-sm bg-brand text-white flex items-center justify-center flex-shrink-0">
            <ShieldCheck className="w-[18px] h-[18px]" strokeWidth={1.75} />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="text-[13.5px] font-semibold text-ink-primary tracking-tight leading-none">
                ASCII Privacy
              </div>
              <div className="text-[11px] text-ink-muted mt-0.5 truncate">DPDP Engine v2.1</div>
            </div>
          )}
        </button>

        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden lg:inline-flex p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-hover transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" strokeWidth={1.75} />
            ) : (
              <PanelLeftClose className="w-4 h-4" strokeWidth={1.75} />
            )}
          </button>
        )}

        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="p-1.5 rounded-md text-ink-muted hover:text-ink-primary hover:bg-hover"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav className="flex-1 overflow-y-auto px-2.5 py-4 space-y-6" aria-label="Primary Navigation">
        {NAV_GROUPS.map((group) => ({
          ...group,
          visibleItems: group.items.filter((item) => hasPagePermission(currentUser, item.id, "view"))
        }))
          .filter((group) => group.visibleItems.length > 0)
          .map((group) => (
          <div key={group.title} className="space-y-1">
            {(!collapsed || isMobile) && (
              <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                {group.title}
              </div>
            )}
            {group.visibleItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              const badgeCount = item.id === "clients" ? clients.length : undefined;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(item.id);
                    if (isMobile) setMobileOpen(false);
                  }}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={`w-full flex items-center justify-between rounded-sm px-2.5 py-2 text-[13.5px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand/30 ${
                    isActive
                      ? "bg-brand text-white"
                      : "text-ink-secondary hover:bg-hover hover:text-ink-primary"
                  } ${collapsed && !isMobile ? "justify-center px-0" : ""}`}
                >
                  <div className={`flex items-center gap-2.5 min-w-0 ${collapsed && !isMobile ? "justify-center" : ""}`}>
                    <Icon
                      className={`w-[18px] h-[18px] flex-shrink-0 ${isActive ? "text-white" : "text-ink-muted"}`}
                      strokeWidth={1.75}
                    />
                    {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                  </div>
                  {(!collapsed || isMobile) && badgeCount !== undefined && (
                    <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-md bg-subtle text-ink-muted tabular-nums">
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Bottom Footer */}
      <div className="p-3 border-t border-hairline">
        <button
          type="button"
          onClick={onGoHome}
          className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium text-ink-secondary hover:bg-hover hover:text-ink-primary transition-colors ${
            collapsed && !isMobile ? "justify-center px-0" : ""
          }`}
        >
          <Home className="w-4 h-4 text-ink-muted flex-shrink-0" strokeWidth={1.75} />
          {(!collapsed || isMobile) && <span>Landing Overview</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-canvas text-ink-primary">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col flex-shrink-0 bg-subtle border-r border-hairline transition-all duration-200 ${
          collapsed ? "w-[72px]" : "w-[240px]"
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/50 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <aside className="w-72 max-w-[85vw] h-full bg-surface border-r border-hairline shadow-elevated">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Sticky Top Utility Bar */}
        <header className="h-[60px] bg-surface border-b border-hairline px-4 sm:px-6 flex items-center justify-between gap-3 flex-shrink-0 z-20">
          {/* Left: Mobile menu + Breadcrumbs */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-1.5 rounded-md text-ink-secondary hover:bg-hover"
            >
              <Menu className="w-5 h-5" strokeWidth={1.75} />
            </button>

            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] min-w-0">
              <span className="hidden sm:inline text-ink-muted truncate">{activeGroup?.title || "Workspace"}</span>
              <ChevronRight className="hidden sm:inline w-3.5 h-3.5 text-ink-muted flex-shrink-0" />
              <span className="font-semibold text-ink-primary truncate">{activeItem?.label || "Overview"}</span>
              {breadcrumbExtra && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-ink-muted flex-shrink-0" />
                  <span className="text-ink-secondary truncate">{breadcrumbExtra}</span>
                </>
              )}
            </nav>
          </div>

          {/* Right: Cmd+K, Client Switcher, Engine Status, Theme */}
          <div className="flex items-center gap-2 sm:gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="hidden md:inline-flex items-center justify-between gap-3 h-9 px-3.5 w-64 lg:w-80 rounded-lg bg-subtle/80 hover:bg-hover border border-hairline text-[13px] text-ink-muted transition-colors"
              title="Quick Search (Ctrl+K)"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.75} />
                <span className="truncate">Search forms, nominees, PII, entities...</span>
              </span>
              <kbd className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-surface border border-hairline text-ink-muted flex-shrink-0">
                ⌘K
              </kbd>
            </button>

            <Badge variant={backendStatus === "ACTIVE" ? "success" : "danger"} className="hidden sm:inline-flex">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  backendStatus === "ACTIVE" ? "bg-emerald-500" : "bg-rose-500"
                }`}
              />
              <span>{backendStatus === "ACTIVE" ? ":5000 Live" : "Offline"}</span>
            </Badge>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle color theme"
              className="w-8 h-8 rounded-md border border-hairline bg-surface hover:bg-hover flex items-center justify-center text-ink-secondary transition-colors"
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4" strokeWidth={1.75} />
              ) : (
                <Moon className="w-4 h-4" strokeWidth={1.75} />
              )}
            </button>

            {currentUser && (
              <div className="flex items-center gap-2 pl-2 border-l border-hairline">
                <div className="hidden sm:block text-right leading-tight">
                  <div className="text-[12px] font-medium text-ink-primary truncate max-w-[130px]">{currentUser.full_name}</div>
                  <div className="text-[10px] font-mono text-brand">{currentUser.role}</div>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  title="Sign Out"
                  aria-label="Sign Out"
                  className="w-8 h-8 rounded-md border border-hairline bg-surface hover:bg-rose-500/10 hover:text-rose-600 flex items-center justify-center text-ink-secondary transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} />
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Scrollable Page Content with subtle architectural ledger texture */}
        <main className="flex-1 overflow-y-auto bg-canvas bg-ledger-texture">{children}</main>
      </div>
    </div>
  );
}
