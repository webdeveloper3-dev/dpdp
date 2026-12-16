const PG_SCHEMAS = [
  `CREATE TABLE IF NOT EXISTS dpdp_clients (
    tenant_id VARCHAR(64) PRIMARY KEY,
    client_name VARCHAR(255) NOT NULL,
    industry VARCHAR(120),
    entity_name VARCHAR(255),
    cin VARCHAR(64),
    pan VARCHAR(32),
    dpo_name VARCHAR(255),
    dpo_email VARCHAR(255),
    api_key VARCHAR(255),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_entities (
    tenant_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64) NOT NULL,
    entity_name VARCHAR(255) NOT NULL,
    entity_type VARCHAR(100),
    head_name VARCHAR(255),
    registered_address TEXT,
    privacy_contact TEXT,
    handles_minors BOOLEAN DEFAULT FALSE,
    remarks TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, entity_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_companies (
    tenant_id VARCHAR(64) NOT NULL,
    company_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    branch_locations TEXT,
    contact_email VARCHAR(255),
    remarks TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, company_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_departments (
    tenant_id VARCHAR(64) NOT NULL,
    department_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    department_name VARCHAR(255) NOT NULL,
    department_head_name VARCHAR(255),
    department_head_email VARCHAR(255),
    processes_personal_data BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, department_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_functions (
    tenant_id VARCHAR(64) NOT NULL,
    function_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    department_id VARCHAR(64) NOT NULL,
    function_name VARCHAR(255) NOT NULL,
    remarks TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, function_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_business_processes (
    tenant_id VARCHAR(64) NOT NULL,
    process_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    department_id VARCHAR(64),
    function_id VARCHAR(64),
    process_name VARCHAR(255) NOT NULL,
    data_format VARCHAR(50),
    risk_rating VARCHAR(32),
    frequency VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, process_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_applications (
    tenant_id VARCHAR(64) NOT NULL,
    app_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    app_name VARCHAR(255) NOT NULL,
    app_type VARCHAR(100),
    hosting_environment TEXT,
    data_residency_country VARCHAR(100),
    vendor_legal_name TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, app_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_storage_locations (
    tenant_id VARCHAR(64) NOT NULL,
    storage_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    storage_name VARCHAR(255) NOT NULL,
    storage_type VARCHAR(100),
    geographic_location TEXT,
    encryption_at_rest VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, storage_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_collection_points (
    tenant_id VARCHAR(64) NOT NULL,
    point_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    point_name VARCHAR(255) NOT NULL,
    channel_type VARCHAR(255) NOT NULL,
    is_notice_displayed BOOLEAN DEFAULT TRUE,
    consent_mechanism TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, point_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_principal_categories (
    tenant_id VARCHAR(64) NOT NULL,
    category_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    category_name TEXT NOT NULL,
    is_minor_category BOOLEAN DEFAULT FALSE,
    special_safeguards_required BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, category_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_data_catalog (
    tenant_id VARCHAR(64) NOT NULL,
    item_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    process_id VARCHAR(255) NOT NULL,
    data_element_name VARCHAR(255) NOT NULL,
    classification_level VARCHAR(32) NOT NULL,
    storage_format VARCHAR(64) DEFAULT 'ENCRYPTED_TEXT',
    storage_control VARCHAR(64),
    has_blind_index BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, item_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_purposes (
    tenant_id VARCHAR(64) NOT NULL,
    purpose_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    purpose_code VARCHAR(120) NOT NULL,
    purpose_description TEXT NOT NULL,
    lawful_basis VARCHAR(64) NOT NULL,
    is_mandatory BOOLEAN DEFAULT TRUE,
    retention_period_months INTEGER DEFAULT 24,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, purpose_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_notices (
    tenant_id VARCHAR(64) NOT NULL,
    notice_id VARCHAR(64) NOT NULL,
    version_tag VARCHAR(32) NOT NULL,
    language_code VARCHAR(16) NOT NULL,
    title VARCHAR(255),
    body_markdown TEXT,
    notice_title VARCHAR(255),
    notice_body_markdown TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    published_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, notice_id, version_tag, language_code)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_consent_records (
    consent_id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    principal_id VARCHAR(128) NOT NULL,
    notice_id VARCHAR(64) NOT NULL,
    notice_version VARCHAR(32) NOT NULL,
    consent_status VARCHAR(32) NOT NULL DEFAULT 'GIVEN',
    ip_address VARCHAR(64) NOT NULL,
    user_agent TEXT NOT NULL,
    consent_signature_hash VARCHAR(128) NOT NULL,
    is_minor BOOLEAN DEFAULT FALSE,
    guardian_principal_id VARCHAR(128),
    given_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    withdrawn_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_consent_items (
    item_id SERIAL PRIMARY KEY,
    consent_id INTEGER NOT NULL,
    purpose_id VARCHAR(64) NOT NULL,
    is_granted BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_dsr_requests (
    request_id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    principal_id VARCHAR(128) NOT NULL,
    request_type VARCHAR(64) NOT NULL,
    request_status VARCHAR(64) NOT NULL DEFAULT 'SUBMITTED',
    details TEXT,
    rejection_reason TEXT,
    export_file_url TEXT,
    sla_deadline TIMESTAMPTZ NOT NULL,
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_grievance_tickets (
    ticket_id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    principal_id VARCHAR(128) NOT NULL,
    complaint_summary TEXT NOT NULL,
    status VARCHAR(32) DEFAULT 'OPEN',
    dpo_response_text TEXT,
    escalated_to_dpbi BOOLEAN DEFAULT FALSE,
    submitted_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_retention_rules (
    tenant_id VARCHAR(64) NOT NULL,
    rule_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    purpose_id VARCHAR(64),
    data_category VARCHAR(255),
    trigger_event VARCHAR(255),
    retention_period_days INTEGER,
    retention_months INTEGER,
    disposal_action VARCHAR(100),
    disposal_method VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, rule_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_disposal_log (
    disposal_id SERIAL PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    principal_id VARCHAR(128) NOT NULL,
    data_categories_erased TEXT,
    erasure_method VARCHAR(100),
    executed_by VARCHAR(128),
    executed_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_breach_incidents (
    incident_id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64) NOT NULL,
    incident_title VARCHAR(255) NOT NULL,
    severity VARCHAR(32) NOT NULL,
    affected_principals_count INTEGER DEFAULT 0,
    data_compromised_summary TEXT,
    discovered_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    dpbi_notified_at TIMESTAMPTZ,
    principals_notified_at TIMESTAMPTZ,
    status VARCHAR(32) DEFAULT 'TRIAGE',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_access_matrix (
    tenant_id VARCHAR(64) NOT NULL,
    matrix_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    role_name VARCHAR(150) NOT NULL,
    data_element VARCHAR(255) NOT NULL,
    access_permission VARCHAR(64) NOT NULL,
    justification TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, matrix_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_data_processors (
    tenant_id VARCHAR(64) NOT NULL,
    processor_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    processor_name VARCHAR(255) NOT NULL,
    service_provided TEXT,
    dpa_signed BOOLEAN DEFAULT FALSE,
    country_hosted VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, processor_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_third_party_data (
    tenant_id VARCHAR(64) NOT NULL,
    third_party_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    principal_id VARCHAR(128),
    nominee_name VARCHAR(255),
    relationship VARCHAR(150),
    contact_phone VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, third_party_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_security_safeguards (
    tenant_id VARCHAR(64) NOT NULL,
    safeguard_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    safeguard_title VARCHAR(255) NOT NULL,
    control_type VARCHAR(100),
    implementation_status VARCHAR(64),
    audit_frequency VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, safeguard_id)
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_users (
    user_id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64),
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(32) NOT NULL,
    assigned_entities TEXT,
    assigned_companies TEXT,
    assigned_departments TEXT,
    assigned_functions TEXT,
    permissions TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_audit_logs (
    log_id VARCHAR(64) PRIMARY KEY,
    tenant_id VARCHAR(64),
    user_id VARCHAR(64),
    user_name VARCHAR(255),
    user_role VARCHAR(32),
    action VARCHAR(64),
    module VARCHAR(120),
    target_id VARCHAR(120),
    details TEXT,
    entity_id VARCHAR(64),
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_sessions (
    session_id VARCHAR(64) PRIMARY KEY,
    user_id VARCHAR(64) NOT NULL,
    user_name VARCHAR(255),
    user_role VARCHAR(32),
    assigned_entities TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    revoked_at TIMESTAMPTZ,
    revoked_by VARCHAR(64),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS dpdp_data_lineage (
    tenant_id VARCHAR(64) NOT NULL,
    lineage_id VARCHAR(64) NOT NULL,
    entity_id VARCHAR(64),
    company_id VARCHAR(64),
    item_id VARCHAR(64),
    stage_order INTEGER DEFAULT 1,
    from_dept_id VARCHAR(64),
    to_dept_id VARCHAR(64),
    stage_action VARCHAR(64),
    extra_fields TEXT,
    allows_external_users BOOLEAN DEFAULT FALSE,
    external_user_types TEXT,
    data_format VARCHAR(128),
    responsible_role VARCHAR(128),
    can_create BOOLEAN DEFAULT FALSE,
    can_read BOOLEAN DEFAULT TRUE,
    can_update BOOLEAN DEFAULT FALSE,
    can_delete BOOLEAN DEFAULT FALSE,
    masking_level VARCHAR(64),
    remarks TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (tenant_id, lineage_id)
  )`
];

const BOOL_COLS = new Set([
  "is_active",
  "handles_minors",
  "processes_personal_data",
  "is_notice_displayed",
  "is_minor_category",
  "special_safeguards_required",
  "has_blind_index",
  "is_mandatory",
  "is_minor",
  "is_granted",
  "escalated_to_dpbi",
  "dpa_signed",
  "allows_external_users",
  "can_create",
  "can_read",
  "can_update",
  "can_delete"
]);

async function ensurePostgresTables(client) {
  for (const ddl of PG_SCHEMAS) {
    await client.query(ddl);
  }
  await client.query(`
    ALTER TABLE dpdp_notices
      ALTER COLUMN title DROP NOT NULL,
      ALTER COLUMN body_markdown DROP NOT NULL,
      ADD COLUMN IF NOT EXISTS notice_title VARCHAR(255),
      ADD COLUMN IF NOT EXISTS notice_body_markdown TEXT
  `).catch(() => {});
  await client.query(`
    ALTER TABLE dpdp_users
      ALTER COLUMN tenant_id DROP NOT NULL,
      ADD COLUMN IF NOT EXISTS permissions TEXT,
      ADD COLUMN IF NOT EXISTS assigned_companies TEXT,
      ADD COLUMN IF NOT EXISTS assigned_departments TEXT,
      ADD COLUMN IF NOT EXISTS assigned_functions TEXT
  `).catch(() => {});
}

async function getPgColumnsCache(client, tableNames) {
  const cache = {};
  const { rows } = await client.query(
    `SELECT table_name, column_name FROM information_schema.columns WHERE table_schema = 'public'`
  );
  for (const name of tableNames) {
    cache[name] = new Set();
  }
  for (const r of rows) {
    if (cache[r.table_name]) {
      cache[r.table_name].add(r.column_name);
    }
  }
  return cache;
}

function formatPgVal(col, val) {
  if (val === undefined || val === null) return null;
  if (BOOL_COLS.has(col)) {
    return Boolean(val && val !== 0 && val !== "0" && val !== "false");
  }
  if (typeof val === "object" && !(val instanceof Date)) {
    return JSON.stringify(val);
  }
  return val;
}

function preparePgRow(validCols, rawRow) {
  const out = {};
  if (!validCols) return out;
  for (const [k, v] of Object.entries(rawRow)) {
    if (validCols.has(k)) {
      out[k] = formatPgVal(k, v);
    }
  }
  return out;
}

async function upsertPgRow(pool, validCols, tableName, pks, item) {
  const row = preparePgRow(validCols, item);
  const keys = Object.keys(row);
  if (keys.length === 0) return null;

  const colsSql = keys.map((k) => `"${k}"`).join(", ");
  const valsSql = keys.map((_, i) => `$${i + 1}`).join(", ");
  const vals = keys.map((k) => row[k]);

  let sql = `INSERT INTO "${tableName}" (${colsSql}) VALUES (${valsSql})`;
  if (pks && pks.length > 0 && pks.every((pk) => row[pk] !== undefined)) {
    const conflictCols = pks.map((pk) => `"${pk}"`).join(", ");
    const nonPkKeys = keys.filter((k) => !pks.includes(k));
    if (nonPkKeys.length > 0) {
      const updates = nonPkKeys.map((k) => `"${k}" = EXCLUDED."${k}"`).join(", ");
      sql += ` ON CONFLICT (${conflictCols}) DO UPDATE SET ${updates}`;
    } else {
      sql += ` ON CONFLICT (${conflictCols}) DO NOTHING`;
    }
  }
  sql += " RETURNING *";
  const { rows } = await pool.query(sql, vals);
  return rows[0] || null;
}

async function syncPgSequences(client) {
  const seqTables = [
    ["dpdp_consent_records", "consent_id"],
    ["dpdp_consent_items", "item_id"],
    ["dpdp_disposal_log", "disposal_id"]
  ];
  for (const [tbl, col] of seqTables) {
    try {
      await client.query(
        `SELECT setval(pg_get_serial_sequence('${tbl}', '${col}'), COALESCE((SELECT MAX("${col}") FROM "${tbl}"), 0) + 1, false)`
      );
    } catch (_) {}
  }
}

module.exports = {
  ensurePostgresTables,
  getPgColumnsCache,
  preparePgRow,
  upsertPgRow,
  syncPgSequences
};
