const STORAGE_PREFIX = "dpdp_master_data_v1";

function getActiveScopeKey(scopeOverride) {
  if (scopeOverride) return `${STORAGE_PREFIX}_${scopeOverride}`;
  try {
    const rawUser = localStorage.getItem("dpdp_auth_user");
    if (rawUser) {
      const u = JSON.parse(rawUser);
      if (u?.role && u.role !== "SUPER_ADMIN") {
        const ent = Array.isArray(u.assigned_entities) && u.assigned_entities[0] !== "*"
          ? u.assigned_entities[0]
          : u.user_id;
        return `${STORAGE_PREFIX}_${ent}`;
      }
    }
  } catch (_) {}
  return `${STORAGE_PREFIX}_GLOBAL`;
}

export const MASTER_CATEGORIES = [
  { key: "entityTypes", label: "Entity Types", formRef: "Form 01" },
  { key: "riskLevels", label: "Risk / Sensitivity Levels", formRef: "Form 01 & 02" },
  { key: "fieldTypes", label: "PII Field / Input Types", formRef: "Form 02" },
  { key: "requirementLevels", label: "Field Requirement (Req / Opt)", formRef: "Form 02" },
  { key: "storageControls", label: "Storage Controls", formRef: "Form 02" },
  { key: "systemTypes", label: "Application / System Types", formRef: "Form 03" },
  { key: "storageMediums", label: "Storage Medium Types", formRef: "Form 04" },
  { key: "encryptionMethods", label: "Encryption Methods", formRef: "Form 04" },
  { key: "intakeModes", label: "Collection Intake Modes", formRef: "Form 05" },
  { key: "channelMediums", label: "Collection Channel Mediums", formRef: "Form 05" },
  { key: "lawfulBases", label: "Lawful Bases (Sec 6 & 7)", formRef: "Form 07" },
  { key: "disposalActions", label: "Disposal Mechanisms", formRef: "Form 08" },
  { key: "accessPermissions", label: "Access Permissions (RBAC)", formRef: "Form 09" },
  { key: "relationships", label: "Nominee Relationships", formRef: "Form 11" },
  { key: "controlTypes", label: "Security Control Types", formRef: "Form 12" }
];

export const DEFAULT_MASTERS = {
  entityTypes: [
    { value: "Company", label: "Company (Pvt Ltd / Ltd)" },
    { value: "LLP", label: "LLP / Partnership" },
    { value: "Trust", label: "Trust / School / Society" },
    { value: "Government", label: "Government / Public Body" },
    { value: "Other", label: "Other" }
  ],
  riskLevels: [
    { value: "CRITICAL", label: "CRITICAL (Aadhaar, Financial, Health)" },
    { value: "HIGH", label: "HIGH (Phone, Address, Salary)" },
    { value: "MEDIUM", label: "MEDIUM (Email, IP, Logs)" },
    { value: "LOW", label: "LOW (Public attributes)" }
  ],
  fieldTypes: [
    { value: "TEXT", label: "Text (Name / Address / Notes)" },
    { value: "DATE", label: "Date / Birthdate" },
    { value: "PHONE", label: "Phone / Mobile Number" },
    { value: "EMAIL", label: "Email Address" },
    { value: "NUMBER", label: "ID / Number (Aadhaar / PAN / Roll No)" },
    { value: "FILE", label: "File / Document Upload (PDF / Image)" },
    { value: "PHOTO", label: "Photograph / Selfie Upload" },
    { value: "SELECT", label: "Dropdown / Category Select" }
  ],
  requirementLevels: [
    { value: "Required", label: "Required (Mandatory)" },
    { value: "Optional", label: "Optional" }
  ],
  storageControls: [
    { value: "ENCRYPTED_TEXT", label: "ENCRYPTED_TEXT (AES-256-GCM)" },
    { value: "HASHED", label: "HASHED (Blind Index HMAC-SHA256)" },
    { value: "CLEAR_TEXT", label: "CLEAR_TEXT" }
  ],
  systemTypes: [
    { value: "Web Application", label: "Web Application" },
    { value: "Mobile App (Android/iOS)", label: "Mobile App (Android/iOS)" },
    { value: "RDBMS Database", label: "RDBMS Database" },
    { value: "Cloud Object Store (S3)", label: "Cloud Object Store (S3)" },
    { value: "Spreadsheet / Excel", label: "Spreadsheet / Excel" },
    { value: "Shadow IT / WhatsApp", label: "Shadow IT / WhatsApp" }
  ],
  storageMediums: [
    { value: "Cloud Object Store (S3)", label: "Cloud Object Store (S3)" },
    { value: "MySQL / PostgreSQL RDBMS", label: "MySQL / PostgreSQL RDBMS" },
    { value: "Encrypted Cloud Backup Vault", label: "Encrypted Cloud Backup Vault" },
    { value: "Physical Locked Record Room", label: "Physical Locked Record Room" }
  ],
  encryptionMethods: [
    { value: "AES-256-GCM", label: "AES-256-GCM" },
    { value: "AWS-KMS Customer Managed Key", label: "AWS-KMS Customer Managed Key" },
    { value: "Physical Biometric Lock", label: "Physical Biometric Lock" },
    { value: "NONE", label: "NONE" }
  ],
  intakeModes: [
    { value: "DIGITAL", label: "Digital Only (Web / App / Email / API)" },
    { value: "PHYSICAL", label: "Physical Only (Paper / Counter / Register)" },
    { value: "PHYSICAL_TO_DIGITAL", label: "Physical → Digital (Scanned / Entered in ERP)" },
    { value: "DIGITAL_TO_PHYSICAL", label: "Digital → Physical (Printed Card / Receipt)" },
    { value: "HYBRID", label: "Hybrid (Both Physical & Digital)" }
  ],
  channelMediums: [
    { value: "Web Portal / Online Form", label: "Digital — Web Portal / Online Form" },
    { value: "Mobile App (Android / iOS)", label: "Digital — Mobile App (Android / iOS)" },
    { value: "Email / WhatsApp / SMS", label: "Digital — Email / WhatsApp / SMS" },
    { value: "Biometric / QR / Kiosk", label: "Digital — Biometric / QR / Kiosk" },
    { value: "Paper Admission / Intake Form", label: "Physical — Paper Admission / Intake Form" },
    { value: "Office Desk / Gate Register", label: "Physical — Office Desk / Gate Register" },
    { value: "Paper Scanned & Entered into ERP", label: "Physical → Digital — Paper Scanned & Entered into ERP" },
    { value: "ID Photocopy Scanned & Shredded", label: "Physical → Digital — ID Photocopy Scanned & Shredded" },
    { value: "Printed ID Card / Receipt", label: "Digital → Physical — Printed ID Card / Receipt" }
  ],
  lawfulBases: [
    { value: "EXPLICIT_CONSENT", label: "EXPLICIT_CONSENT (Section 6)" },
    { value: "LEGITIMATE_USE", label: "LEGITIMATE_USE (Section 7)" },
    { value: "EMPLOYMENT", label: "EMPLOYMENT (Sec 7(i))" },
    { value: "LEGAL_OBLIGATION", label: "LEGAL_OBLIGATION (Sec 7(c))" }
  ],
  disposalActions: [
    { value: "Cryptographic Shredding (AES-256 Key Erasure)", label: "Cryptographic Shredding (AES-256 Key Erasure)" },
    { value: "Database Record Truncation", label: "Database Record Truncation" },
    { value: "Physical Document Incineration", label: "Physical Document Incineration" }
  ],
  accessPermissions: [
    { value: "READ_MASKED", label: "READ_MASKED (Aadhaar XXXXXXXX1234)" },
    { value: "READ_UNMASKED", label: "READ_UNMASKED (Supervisory Cleartext)" },
    { value: "WRITE", label: "WRITE / EDIT" },
    { value: "NO_ACCESS", label: "NO_ACCESS" }
  ],
  relationships: [
    { value: "Spouse", label: "Spouse" },
    { value: "Child / Legal Heir", label: "Child / Legal Heir" },
    { value: "Parent / Guardian", label: "Parent / Guardian" },
    { value: "Grandparent", label: "Grandparent" },
    { value: "Sibling", label: "Sibling" },
    { value: "Authorized Pickup Person", label: "Authorized Pickup Person" },
    { value: "Emergency Contact", label: "Emergency Contact" }
  ],
  controlTypes: [
    { value: "Technical Control", label: "Technical Control" },
    { value: "Organisational Control", label: "Organisational Control" },
    { value: "Physical Control", label: "Physical Control" }
  ]
};

export function loadAllMasters(scopeOverride) {
  try {
    const key = getActiveScopeKey(scopeOverride);
    const raw = localStorage.getItem(key);
    if (raw) {
      return { ...DEFAULT_MASTERS, ...JSON.parse(raw) };
    }
    const globalRaw = localStorage.getItem(`${STORAGE_PREFIX}_GLOBAL`);
    if (globalRaw) {
      return { ...DEFAULT_MASTERS, ...JSON.parse(globalRaw) };
    }
  } catch (_) {}
  return { ...DEFAULT_MASTERS };
}

export function getMasterOptions(key, scopeOverride) {
  const all = loadAllMasters(scopeOverride);
  return all[key] || DEFAULT_MASTERS[key] || [];
}

export function saveMasterCategory(key, items, scopeOverride) {
  const all = loadAllMasters(scopeOverride);
  all[key] = items;
  localStorage.setItem(getActiveScopeKey(scopeOverride), JSON.stringify(all));
  return all;
}

export function addMasterOption(key, value, label = value, scopeOverride) {
  const cleanVal = String(value || "").trim();
  if (!cleanVal) return getMasterOptions(key, scopeOverride);
  const current = getMasterOptions(key, scopeOverride);
  if (current.some((o) => String(o.value).toLowerCase() === cleanVal.toLowerCase())) {
    return current;
  }
  const next = [...current, { value: cleanVal, label: String(label || cleanVal).trim() }];
  saveMasterCategory(key, next, scopeOverride);
  return next;
}

export function resetAllMasters(scopeOverride) {
  localStorage.removeItem(getActiveScopeKey(scopeOverride));
  return loadAllMasters(scopeOverride);
}
