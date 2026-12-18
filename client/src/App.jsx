import React, { useState, useEffect } from "react";
import { FileText, Database, Users, Shield, Building2, Target } from "lucide-react";
import { API_BASE } from "./config";
import { parseRouteFromLocation, buildUrlFromState } from "./utils/urlRouter";
import { getStoredUser, setAuthSession, clearAuthSession, installAuthFetchInterceptor, setUnauthorizedHandler, hasPagePermission } from "./utils/auth";
import LoginPage from "./pages/auth/LoginPage";
import UsersAccessPage from "./pages/admin/UsersAccessPage";
import ActivityLogsPage from "./pages/admin/ActivityLogsPage";
import AppShell, { NAV_GROUPS } from "./layout/AppShell";
import { ToastProvider } from "./components/ui/Toast";
import { ConfirmProvider } from "./components/ui/ConfirmDialog";
import CommandPalette from "./components/ui/CommandPalette";
import ErrorBoundary from "./components/ui/ErrorBoundary";
import LandingPage from "./components/LandingPage";
import DossierModal from "./components/modals/DossierModal";
import NewClientModal from "./components/modals/NewClientModal";

// Master Page
import MasterDataPage from "./pages/master/MasterDataPage";

// DPDP Governance Portal Pages
import OrganizationPage from "./pages/governance/OrganizationPage";
import DataStoragePage from "./pages/governance/DataStoragePage";
import CollectionPurposePage from "./pages/governance/CollectionPurposePage";
import RulesSafeguardsPage from "./pages/governance/RulesSafeguardsPage";
import DataFlowPage from "./pages/governance/DataFlowPage";
import ClientRosterPage from "./pages/governance/ClientRosterPage";

// Consent Management Portal Pages
import NoticesPage from "./pages/consent/NoticesPage";
import ConsentSimulatorPage from "./pages/consent/ConsentSimulatorPage";
import PrivacyCenterPage from "./pages/consent/PrivacyCenterPage";
import DsrGrievancesPage from "./pages/consent/DsrGrievancesPage";
import EmbedConsentPage from "./pages/consent/EmbedConsentPage";

// Security & SDK Pages
import CryptoSandboxPage from "./pages/security/CryptoSandboxPage";
import BreachTriagePage from "./pages/security/BreachTriagePage";
import SdkIntegrationPage from "./pages/security/SdkIntegrationPage";
import ApiReferencePage from "./pages/security/ApiReferencePage";

const FORM_TAB_MAP = {
  "01": { tab: "gov-org" },
  "02": { tab: "gov-data", sub: "02" },
  "03": { tab: "gov-data", sub: "03" },
  "04": { tab: "gov-data", sub: "04" },
  "05": { tab: "gov-collection", sub: "05" },
  "06": { tab: "gov-collection", sub: "06" },
  "07": { tab: "gov-collection", sub: "07" },
  "08": { tab: "gov-rules", sub: "08" },
  "09": { tab: "gov-rules", sub: "09" },
  "10": { tab: "gov-data", sub: "10" },
  "11": { tab: "privacy" },
  "12": { tab: "gov-rules", sub: "12" },
  "13": { tab: "notices" }
};

installAuthFetchInterceptor();

export default function App() {
  if (typeof window !== "undefined" && window.location.pathname.startsWith("/embed/consent")) {
    return <EmbedConsentPage />;
  }
  return <PortalApp />;
}

function PortalApp() {
  const initialRoute = parseRouteFromLocation();
  const [authUser, setAuthUser] = useState(() => getStoredUser());
  const [backendStatus, setBackendStatus] = useState("CHECKING");
  const [showLanding, setShowLanding] = useState(false);
  const [theme, setTheme] = useState(() => localStorage.getItem("dpdp_theme") || "light");
  const [activeTab, setActiveTab] = useState(initialRoute.activeTab);

  const [clients, setClients] = useState([
    {
      tenant_id: "ASCII_GROUP",
      client_name: "ASCII Trail-Delegation ERP",
      industry: "Enterprise ERP (HR, Payroll, Attendance & Task Delegation)",
      entity_name: "ASCII Online Solutions Pvt. Ltd.",
      cin: "U72900MH2020PTC345678",
      pan: "AAACA1234D",
      dpo_name: "Gopal Gawas (Chief Compliance Officer)",
      dpo_email: "compliance@asciionline.com",
      api_key: "dpdp_live_ascii_master_key_2026"
    }
  ]);
  const [selectedTenant, setSelectedTenant] = useState("ST_PETER_SCHOOL");
  const [ropaData, setRopaData] = useState(null);

  const [dataSubTab, setDataSubTab] = useState(initialRoute.dataSubTab);
  const [colSubTab, setColSubTab] = useState(initialRoute.colSubTab);
  const [rulesSubTab, setRulesSubTab] = useState(initialRoute.rulesSubTab);
  const [privacySubTab, setPrivacySubTab] = useState(initialRoute.privacySubTab);
  const [noticesSubTab, setNoticesSubTab] = useState(initialRoute.noticesSubTab);
  const [dsrSubTab, setDsrSubTab] = useState(initialRoute.dsrSubTab);
  const [logsSubTab, setLogsSubTab] = useState(initialRoute.logsSubTab);
  const [flowSubTab, setFlowSubTab] = useState(initialRoute.flowSubTab);
  const [scopeEntity, setScopeEntity] = useState(initialRoute.scopeEntity);
  const [scopeCompany, setScopeCompany] = useState(initialRoute.scopeCompany);
  const [orgRouteState, setOrgRouteState] = useState({
    orgLevel: initialRoute.orgLevel,
    orgEnt: initialRoute.orgEnt,
    orgCmp: initialRoute.orgCmp,
    orgDep: initialRoute.orgDep,
    orgFn: initialRoute.orgFn
  });
  const [showDossierModal, setShowDossierModal] = useState(false);
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [liveSearchItems, setLiveSearchItems] = useState([]);

  useEffect(() => {
    if (!cmdOpen || !selectedTenant) return;
    let active = true;
    const t = selectedTenant;
    Promise.all([
      fetch(`${API_BASE}/dpdp/ropa/entity?tenant_id=${t}`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/dpdp/ropa/company?tenant_id=${t}`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/dpdp/ropa/department?tenant_id=${t}`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/dpdp/ropa/catalog?tenant_id=${t}`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/dpdp/ropa/purpose?tenant_id=${t}`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/dpdp/ropa/processor?tenant_id=${t}`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/dpdp/ropa/third-party?tenant_id=${t}`).then((r) => r.json()).catch(() => ({})),
      fetch(`${API_BASE}/dpdp/ropa/security-safeguard?tenant_id=${t}`).then((r) => r.json()).catch(() => ({}))
    ]).then(([rE, rC, rD, rCat, rPur, rProc, rTpd, rSaf]) => {
      if (!active) return;
      const out = [];
      (rE.items || []).forEach((x) =>
        out.push({ id: `live-ent-${x.entity_id}`, label: `${x.entity_id} — ${x.entity_name}`, group: "1. Organization → Entity (click to open Companies)", icon: Building2, keywords: `${x.head_name || ""} ${x.entity_type || ""} entity organization`, type: "ORG_JUMP", level: "company", entId: x.entity_id })
      );
      (rC.items || []).forEach((x) =>
        out.push({ id: `live-cmp-${x.company_id}`, label: `${x.company_id} — ${x.company_name}`, group: "1. Organization → Company (click to open Departments)", icon: Building2, keywords: `${x.branch_locations || ""} company branch organization`, type: "ORG_JUMP", level: "department", entId: x.entity_id, cmpId: x.company_id })
      );
      (rD.items || []).forEach((x) =>
        out.push({ id: `live-dep-${x.department_id}`, label: `${x.department_id} — ${x.department_name}`, group: "1. Organization → Department (click to open Functions)", icon: Users, keywords: `${x.department_head_name || ""} department organization`, type: "ORG_JUMP", level: "function", entId: x.entity_id, cmpId: x.company_id, depId: x.department_id })
      );
      (rCat.items || []).forEach((x) =>
        out.push({ id: `live-cat-${x.item_id}`, label: `${x.item_id} — ${x.data_element_name}`, group: "2. Data & Storage → PII Fields", icon: Database, keywords: `${x.classification_level || ""} pii aadhaar phone email`, type: "FORM", formId: "02" })
      );
      (rPur.items || []).forEach((x) =>
        out.push({ id: `live-pur-${x.purpose_id}`, label: `${x.purpose_id} — ${x.purpose_code}`, group: "3. Collection & Purpose → Purposes", icon: Target, keywords: `${x.purpose_description || ""} ${x.lawful_basis || ""} purpose`, type: "FORM", formId: "07" })
      );
      (rProc.items || []).forEach((x) =>
        out.push({ id: `live-proc-${x.processor_id}`, label: `${x.processor_id} — ${x.processor_name}`, group: "4. Rules & Safeguards → Vendors & DPAs", icon: Shield, keywords: `${x.service_provided || ""} vendor dpa third party`, type: "FORM", formId: "10" })
      );
      (rTpd.items || []).forEach((x) =>
        out.push({ id: `live-tpd-${x.third_party_id}`, label: `${x.third_party_id} — ${x.nominee_name} (${x.relationship})`, group: "4. Rules & Safeguards → Nominees & 3rd-Party", icon: Users, keywords: `nominee emergency contact spouse guardian parent ${x.principal_id || ""}`, type: "FORM", formId: "11" })
      );
      (rSaf.items || []).forEach((x) =>
        out.push({ id: `live-saf-${x.safeguard_id}`, label: `${x.safeguard_id} — ${x.safeguard_title}`, group: "4. Rules & Safeguards → Security Safeguards", icon: Shield, keywords: `${x.control_type || ""} security lock encryption`, type: "FORM", formId: "12" })
      );
      setLiveSearchItems(out);
    });
    return () => { active = false; };
  }, [cmdOpen, selectedTenant]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("dpdp_theme", theme);
  }, [theme]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearAuthSession();
      setAuthUser(null);
    });
    if (!authUser) return undefined;

    const verifySession = () => {
      fetch(`${API_BASE}/dpdp/auth/me`).catch(() => {});
    };
    verifySession();
    const timer = setInterval(verifySession, 5000);
    window.addEventListener("focus", verifySession);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", verifySession);
    };
  }, [authUser?.user_id]);

  const fetchStatus = async () => {
    try {
      const res = await fetch(`${API_BASE}/health`);
      setBackendStatus(res.ok ? "ACTIVE" : "OFFLINE");
    } catch (_) {
      setBackendStatus("OFFLINE");
    }
  };

  const fetchClients = async () => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/clients`);
      const json = await res.json();
      if (json.success && json.clients.length > 0) {
        setClients(json.clients);
        setSelectedTenant((prev) =>
          json.clients.some((c) => c.tenant_id === prev) ? prev : json.clients[0].tenant_id
        );
      }
    } catch (_) {}
  };

  const fetchRopa = async (tId) => {
    try {
      const res = await fetch(`${API_BASE}/dpdp/ropa/overview?tenant_id=${tId}`);
      const json = await res.json();
      if (json.success) setRopaData(json);
    } catch (_) {}
  };

  useEffect(() => {
    fetchStatus();
    fetchClients();
    fetchRopa(selectedTenant);
    const timer = setInterval(fetchStatus, 10000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchRopa(selectedTenant);
  }, [selectedTenant]);

  // Sync state to browser URL path & query string
  useEffect(() => {
    const nextUrl = buildUrlFromState({
      activeTab,
      dataSubTab,
      colSubTab,
      rulesSubTab,
      privacySubTab,
      noticesSubTab,
      dsrSubTab,
      logsSubTab,
      flowSubTab,
      scopeEntity,
      scopeCompany,
      ...orgRouteState
    });
    const currentUrl = window.location.pathname + window.location.search;
    if (currentUrl !== nextUrl) {
      window.history.pushState(null, "", nextUrl);
    }
  }, [activeTab, dataSubTab, colSubTab, rulesSubTab, privacySubTab, noticesSubTab, dsrSubTab, logsSubTab, flowSubTab, scopeEntity, scopeCompany, orgRouteState]);

  // Support browser Back/Forward navigation
  useEffect(() => {
    const onPopState = () => {
      const r = parseRouteFromLocation();
      setActiveTab(r.activeTab);
      setDataSubTab(r.dataSubTab);
      setColSubTab(r.colSubTab);
      setRulesSubTab(r.rulesSubTab);
      setPrivacySubTab(r.privacySubTab);
      setNoticesSubTab(r.noticesSubTab);
      setDsrSubTab(r.dsrSubTab);
      setLogsSubTab(r.logsSubTab);
      setFlowSubTab(r.flowSubTab);
      setScopeEntity(r.scopeEntity);
      setScopeCompany(r.scopeCompany);
      setOrgRouteState({
        orgLevel: r.orgLevel,
        orgEnt: r.orgEnt,
        orgCmp: r.orgCmp,
        orgDep: r.orgDep,
        orgFn: r.orgFn
      });
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const currentClient = clients.find((c) => c.tenant_id === selectedTenant) || clients[0];
  const counts = ropaData?.counts || {};

  const SUBPAGE_SEARCH_ITEMS = [
    { id: "sub-02", formId: "02", label: "PII Fields & Personal Data Inventory", group: "2. Data & Storage • Form 02", icon: Database, keywords: "aadhaar pan phone email biometric medical risk classification", type: "FORM" },
    { id: "sub-03", formId: "03", label: "Applications & Software Systems", group: "2. Data & Storage • Form 03", icon: Database, keywords: "apps portal mobile erp software tally excel", type: "FORM" },
    { id: "sub-04", formId: "04", label: "Databases & Storage Locations", group: "2. Data & Storage • Form 04", icon: Database, keywords: "mysql s3 cloud server cupboard physical archive", type: "FORM" },
    { id: "sub-05", formId: "05", label: "Collection Points & Intake Channels", group: "3. Collection & Purpose • Form 05", icon: Target, keywords: "signup modal form intake desk notice", type: "FORM" },
    { id: "sub-06", formId: "06", label: "User Groups & Minors (<18)", group: "3. Collection & Purpose • Form 06", icon: Users, keywords: "students children minors parental consent vpc section 9", type: "FORM" },
    { id: "sub-07", formId: "07", label: "Purposes, 16 Activities & Questions", group: "3. Collection & Purpose • Form 07", icon: Target, keywords: "lawful basis consent legitimate use act-01", type: "FORM" },
    { id: "sub-08", formId: "08", label: "Retention & Disposal Rules", group: "4. Rules & Safeguards • Form 08", icon: Shield, keywords: "delete shred expiry retention days cron", type: "FORM" },
    { id: "sub-09", formId: "09", label: "Roles & Access Matrix (RBAC)", group: "4. Rules & Safeguards • Form 09", icon: Shield, keywords: "permissions masked unmasked teacher admin hr", type: "FORM" },
    { id: "sub-10", formId: "10", label: "External Vendors & Processors (DPAs)", group: "4. Rules & Safeguards • Form 10", icon: Shield, keywords: "razorpay aws sms vendor dpa third party sharing", type: "FORM" },
    { id: "sub-11", formId: "11", label: "Third-Party Data & Nominees (Sec 14)", group: "4. Rules & Safeguards • Form 11", icon: Users, keywords: "nominee emergency contact spouse guardian parent legal heir", type: "FORM" },
    { id: "sub-12", formId: "12", label: "Security Safeguards (Sec 8(5))", group: "4. Rules & Safeguards • Form 12", icon: Shield, keywords: "encryption cupboard lock audit security", type: "FORM" }
  ];

  const commandItems = [
    ...NAV_GROUPS.filter((g) => !g.roles || g.roles.includes(authUser?.role || "VIEWER")).flatMap((g) =>
      g.items.map((item) => ({ ...item, group: g.title, type: "TAB" }))
    ),
    ...SUBPAGE_SEARCH_ITEMS,
    ...liveSearchItems
  ];

  if (!authUser) {
    return (
      <LoginPage
        onLoginSuccess={(token, user) => {
          setAuthSession(token, user);
          setAuthUser(user);
        }}
      />
    );
  }

  if (showLanding) {
    return (
      <LandingPage
        backendStatus={backendStatus}
        onEnterWorkspace={() => setShowLanding(false)}
        onOpenTab={(tab) => {
          setActiveTab(tab);
          setShowLanding(false);
        }}
      />
    );
  }

  return (
    <ToastProvider>
      <ConfirmProvider>
      <ErrorBoundary>
        <AppShell
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          clients={clients}
          selectedTenant={selectedTenant}
          onSelectTenant={setSelectedTenant}
          onOpenNewClient={() => setShowNewClientModal(true)}
          backendStatus={backendStatus}
          theme={theme}
          onToggleTheme={() => setTheme(theme === "dark" ? "light" : "dark")}
          onGoHome={() => setShowLanding(true)}
          onOpenCommandPalette={() => setCmdOpen(true)}
          currentUser={authUser}
          onLogout={async () => {
            try {
              await fetch(`${API_BASE}/dpdp/auth/logout`, { method: "POST" });
            } catch (_) {}
            clearAuthSession();
            setAuthUser(null);
          }}
        >
          <div className="p-4 sm:p-6 max-w-[1440px] mx-auto space-y-6">
            {activeTab === "admin-users" && hasPagePermission(authUser, "admin-users", "view") && (
              <UsersAccessPage tenantId={selectedTenant} currentUser={authUser} />
            )}
            {activeTab === "activity-logs" && hasPagePermission(authUser, "activity-logs", "view") && (
              <ActivityLogsPage
                currentUser={authUser}
                subTab={logsSubTab}
                setSubTab={setLogsSubTab}
                onForceLogout={() => {
                  clearAuthSession();
                  setAuthUser(null);
                }}
              />
            )}
            {activeTab === "master-data" && <MasterDataPage currentUser={authUser} />}
            {activeTab === "data-flow" && (
              <DataFlowPage
                tenantId={selectedTenant}
                currentUser={authUser}
                subTab={flowSubTab}
                setSubTab={setFlowSubTab}
                onNavigateTab={(tab) => setActiveTab(tab)}
              />
            )}
            {activeTab === "gov-org" && (
              <OrganizationPage
                tenantId={selectedTenant}
                currentUser={authUser}
                orgRouteState={orgRouteState}
                onOrgRouteChange={setOrgRouteState}
                onChanged={() => fetchRopa(selectedTenant)}
                onNext={({ entityId, companyId } = {}) => {
                  if (entityId) setScopeEntity(entityId);
                  if (companyId) setScopeCompany(companyId);
                  setActiveTab("gov-data");
                }}
              />
            )}

            {activeTab === "gov-data" && (
              <DataStoragePage
                tenantId={selectedTenant}
                currentUser={authUser}
                counts={counts}
                subTab={dataSubTab}
                setSubTab={setDataSubTab}
                scopeEntity={scopeEntity}
                setScopeEntity={setScopeEntity}
                scopeCompany={scopeCompany}
                setScopeCompany={setScopeCompany}
                onNext={() => setActiveTab("gov-collection")}
                onSelectStep={setActiveTab}
              />
            )}

            {activeTab === "gov-collection" && (
              <CollectionPurposePage
                tenantId={selectedTenant}
                currentUser={authUser}
                counts={counts}
                subTab={colSubTab}
                setSubTab={setColSubTab}
                scopeEntity={scopeEntity}
                setScopeEntity={setScopeEntity}
                scopeCompany={scopeCompany}
                setScopeCompany={setScopeCompany}
                onNext={() => setActiveTab("gov-rules")}
                onSelectStep={setActiveTab}
              />
            )}

            {activeTab === "gov-rules" && (
              <RulesSafeguardsPage
                tenantId={selectedTenant}
                currentUser={authUser}
                counts={counts}
                subTab={rulesSubTab}
                setSubTab={setRulesSubTab}
                scopeEntity={scopeEntity}
                setScopeEntity={setScopeEntity}
                scopeCompany={scopeCompany}
                setScopeCompany={setScopeCompany}
                onExportDossier={() => setShowDossierModal(true)}
                onSelectStep={setActiveTab}
              />
            )}

            {activeTab === "clients" && (
              <ClientRosterPage
                clients={clients}
                selectedTenant={selectedTenant}
                setSelectedTenant={(id) => {
                  setSelectedTenant(id);
                  setActiveTab("gov-org");
                }}
                refreshClients={fetchClients}
                openNewModal={() => setShowNewClientModal(true)}
              />
            )}

            {activeTab === "notices" && (
              <NoticesPage
                tenantId={selectedTenant}
                client={currentClient}
                currentUser={authUser}
                subTab={noticesSubTab}
                setSubTab={setNoticesSubTab}
              />
            )}
            {activeTab === "consent" && <ConsentSimulatorPage tenantId={selectedTenant} client={currentClient} />}
            {activeTab === "privacy" && (
              <PrivacyCenterPage
                tenantId={selectedTenant}
                client={currentClient}
                subTab={privacySubTab}
                setSubTab={setPrivacySubTab}
              />
            )}
            {activeTab === "dsr" && (
              <DsrGrievancesPage
                tenantId={selectedTenant}
                client={currentClient}
                subTab={dsrSubTab}
                setSubTab={setDsrSubTab}
              />
            )}
            {activeTab === "crypto" && <CryptoSandboxPage tenantId={selectedTenant} client={currentClient} />}
            {activeTab === "breach" && <BreachTriagePage tenantId={selectedTenant} client={currentClient} />}
            {activeTab === "integration" && <SdkIntegrationPage tenantId={selectedTenant} client={currentClient} />}
            {activeTab === "api-reference" && <ApiReferencePage tenantId={selectedTenant} client={currentClient} />}
          </div>

          <CommandPalette
            open={cmdOpen}
            onClose={() => setCmdOpen(false)}
            items={commandItems}
            onSelect={(item) => {
              if (item.type === "TOGGLE_PALETTE") setCmdOpen((o) => !o);
              else if (item.type === "TAB") setActiveTab(item.id);
              else if (item.type === "ORG_JUMP") {
                setActiveTab("gov-org");
                setOrgRouteState({
                  orgLevel: item.level || "entity",
                  orgEnt: item.entId || null,
                  orgCmp: item.cmpId || null,
                  orgDep: item.depId || null,
                  orgFn: null
                });
              }
              else if (item.type === "FORM") {
                const target = FORM_TAB_MAP[item.formId];
                if (target) {
                  setActiveTab(target.tab);
                  if (target.tab === "gov-data") setDataSubTab(target.sub);
                  if (target.tab === "gov-collection") setColSubTab(target.sub);
                  if (target.tab === "gov-rules") setRulesSubTab(target.sub);
                }
              }
            }}
          />

          {showDossierModal && (
            <DossierModal
              client={currentClient}
              tenantId={selectedTenant}
              ropaData={ropaData}
              onClose={() => setShowDossierModal(false)}
            />
          )}

          {showNewClientModal && (
            <NewClientModal
              onClose={() => setShowNewClientModal(false)}
              onSuccess={(nc) => {
                setClients([...clients, nc]);
                setSelectedTenant(nc.tenant_id);
                setShowNewClientModal(false);
              }}
            />
          )}
        </AppShell>
      </ErrorBoundary>
      </ConfirmProvider>
    </ToastProvider>
  );
}
