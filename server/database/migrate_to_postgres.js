/**
 * Migrate all DPDP data (from MySQL if running, else dpdp_data.json) to Neon PostgreSQL
 */
const fs = require("node:fs");
const path = require("node:path");
const rootEnv = path.join(__dirname, "../../.env");
if (fs.existsSync(rootEnv)) {
  for (const line of fs.readFileSync(rootEnv, "utf8").split("\n")) {
    const t = line.trim();
    if (t && !t.startsWith("#")) {
      const idx = t.indexOf("=");
      if (idx > 0) {
        const k = t.slice(0, idx).trim();
        const v = t.slice(idx + 1).trim();
        if (!(k in process.env)) process.env[k] = v;
      }
    }
  }
}
const config = require("../config");
const mysql = require("mysql2/promise");
const { Pool: PgPool } = require("pg");
const { ensurePostgresTables, getPgColumnsCache, upsertPgRow, syncPgSequences } = require("./pgAdapter");

const TABLE_PKS = {
  dpdp_clients: ["tenant_id"],
  dpdp_entities: ["tenant_id", "entity_id"],
  dpdp_companies: ["tenant_id", "company_id"],
  dpdp_departments: ["tenant_id", "department_id"],
  dpdp_functions: ["tenant_id", "function_id"],
  dpdp_business_processes: ["tenant_id", "process_id"],
  dpdp_applications: ["tenant_id", "app_id"],
  dpdp_storage_locations: ["tenant_id", "storage_id"],
  dpdp_collection_points: ["tenant_id", "point_id"],
  dpdp_principal_categories: ["tenant_id", "category_id"],
  dpdp_data_catalog: ["tenant_id", "item_id"],
  dpdp_purposes: ["tenant_id", "purpose_id"],
  dpdp_notices: ["tenant_id", "notice_id", "version_tag", "language_code"],
  dpdp_consent_records: ["consent_id"],
  dpdp_consent_items: ["item_id"],
  dpdp_dsr_requests: ["request_id"],
  dpdp_grievance_tickets: ["ticket_id"],
  dpdp_retention_rules: ["tenant_id", "rule_id"],
  dpdp_disposal_log: ["disposal_id"],
  dpdp_breach_incidents: ["incident_id"],
  dpdp_access_matrix: ["tenant_id", "matrix_id"],
  dpdp_data_processors: ["tenant_id", "processor_id"],
  dpdp_third_party_data: ["tenant_id", "third_party_id"],
  dpdp_security_safeguards: ["tenant_id", "safeguard_id"],
  dpdp_users: ["user_id"],
  dpdp_audit_logs: ["log_id"],
  dpdp_sessions: ["session_id"],
  dpdp_data_lineage: ["tenant_id", "lineage_id"]
};

async function run() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("ERROR: DATABASE_URL is not set in .env");
    process.exit(1);
  }

  const jsonPath = path.join(__dirname, "dpdp_data.json");
  const jsonData = fs.existsSync(jsonPath) ? JSON.parse(fs.readFileSync(jsonPath, "utf8")).tables || {} : {};
  const sourceTables = { ...jsonData };

  // Prefer live local MySQL rows if local MySQL is accessible
  try {
    const myConn = await mysql.createConnection({
      host: config.db.host,
      port: config.db.port,
      user: config.db.user,
      password: config.db.password,
      database: config.db.database,
      connectTimeout: 2500
    });
    console.log(`[Migrate] Connected to local MySQL (${config.db.database}). Reading latest rows...`);
    for (const tbl of Object.keys(TABLE_PKS)) {
      try {
        const [rows] = await myConn.query(`SELECT * FROM \`${tbl}\``);
        if (rows && rows.length > 0) {
          sourceTables[tbl] = rows;
        }
      } catch (_) {}
    }
    await myConn.end();
  } catch (err) {
    console.log(`[Migrate] Local MySQL unavailable (${err.message}); migrating from dpdp_data.json.`);
  }

  const pgPool = new PgPool({
    connectionString: dbUrl,
    ssl: { rejectUnauthorized: false }
  });
  const client = await pgPool.connect();

  try {
    await ensurePostgresTables(client);
    const colCache = await getPgColumnsCache(client, Object.keys(TABLE_PKS));
    let totalMigrated = 0;

    for (const tbl of Object.keys(TABLE_PKS)) {
      const rows = sourceTables[tbl] || [];
      let count = 0;
      for (const row of rows) {
        await upsertPgRow(client, colCache[tbl], tbl, TABLE_PKS[tbl], row);
        count++;
        totalMigrated++;
      }
      if (count > 0) {
        console.log(`  ✓ ${tbl}: ${count} rows`);
      }
    }

    await syncPgSequences(client);
    console.log(`\n[Migrate] Done! Total rows migrated to Neon PostgreSQL: ${totalMigrated}`);
  } finally {
    client.release();
    await pgPool.end();
  }
}

run().catch((err) => {
  console.error("[Migrate] Fatal error:", err);
  process.exit(1);
});
