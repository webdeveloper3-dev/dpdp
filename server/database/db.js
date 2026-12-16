/**
 * ====================================================================
 * DPDP MASTER DATABASE ADAPTER & STORAGE ENGINE (MySQL + JSON Dual Persistence)
 * ====================================================================
 * Provides a unified async query interface (get, all, insert, update, delete, rawQuery)
 * for the 21 DPDP Compliance Tables.
 *
 * Persistence Strategy:
 * 1. Primary: Direct MySQL Engine connection pool (Sequelize / mysql2)
 *    when DB_DIALECT=mysql (localhost:3306).
 * 2. Secondary & Fallback: Persistent embedded JSON cache (dpdp_data.json)
 *    ensuring resilience, fast zero-latency reads, and standalone testing.
 */

const fs = require("node:fs");
const path = require("node:path");
const mysql = require("mysql2/promise");
const { Pool: PgPool } = require("pg");
const config = require("../config");
const logger = require("../utils/logger");
const {
  ensurePostgresTables,
  getPgColumnsCache,
  preparePgRow,
  upsertPgRow,
  syncPgSequences
} = require("./pgAdapter");

const DB_FILE = path.join(__dirname, "dpdp_data.json");

// Primary keys mapping for the 21 DPDP compliance tables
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

// Initial in-memory table structures matching schema.sql
let tables = {
  dpdp_clients: [],
  dpdp_entities: [],
  dpdp_companies: [],
  dpdp_departments: [],
  dpdp_functions: [],
  dpdp_business_processes: [],
  dpdp_applications: [],
  dpdp_storage_locations: [],
  dpdp_collection_points: [],
  dpdp_principal_categories: [],
  dpdp_data_catalog: [],
  dpdp_purposes: [],
  dpdp_notices: [],
  dpdp_consent_records: [],
  dpdp_consent_items: [],
  dpdp_dsr_requests: [],
  dpdp_grievance_tickets: [],
  dpdp_retention_rules: [],
  dpdp_disposal_log: [],
  dpdp_breach_incidents: [],
  dpdp_access_matrix: [],
  dpdp_data_processors: [],
  dpdp_third_party_data: [],
  dpdp_security_safeguards: [],
  dpdp_users: [],
  dpdp_audit_logs: [],
  dpdp_sessions: [],
  dpdp_data_lineage: []
};

let autoInc = {
  dpdp_consent_records: 1,
  dpdp_consent_items: 1,
  dpdp_disposal_log: 1
};

// Cached table valid columns from MySQL
let tableColumnsCache = {};

// Database Pool Instances
let pool = null;
let pgPool = null;
let isMySQLReady = false;
let isPgReady = false;
let initPromise = null;

// 1. Initial file load (immediate synchronous start)
function loadFromFile() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const data = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
      tables = Object.assign(tables, data.tables || {});
      autoInc = Object.assign(autoInc, data.autoInc || {});
    }
  } catch (err) {
    logger.warn("[DPDP DB] Error reading JSON file, starting fresh:", err.message);
  }
}

// 2. Persist tables to JSON file
function saveToFile() {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify({ tables, autoInc }, null, 2), "utf8");
  } catch (err) {
    logger.error("[DPDP DB] Error persisting database file:", err.message);
  }
}

loadFromFile();

// Value formatter for MySQL queries
function formatMySQLVal(colName, val) {
  if (val === null || val === undefined) return null;
  if (typeof val === "boolean") return val ? 1 : 0;
  if (typeof val === "object" && !(val instanceof Date)) {
    return JSON.stringify(val);
  }
  if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(val)) {
    const d = new Date(val);
    if (!isNaN(d.getTime())) {
      return d.toISOString().slice(0, 19).replace("T", " ");
    }
  }
  return val;
}

// Format incoming record for MySQL table columns
function prepareRecordForMySQL(tableName, rawRow) {
  const validCols = tableColumnsCache[tableName];
  const row = { ...rawRow };

  if (validCols) {
    // Timestamp aliases
    if (!validCols.has("created_at") && validCols.has("given_at") && row.created_at) {
      row.given_at = row.created_at;
      delete row.created_at;
    }
    if (!validCols.has("created_at") && validCols.has("submitted_at") && row.created_at) {
      row.submitted_at = row.created_at;
      delete row.created_at;
    }
    if (!validCols.has("updated_at") && row.updated_at) {
      delete row.updated_at;
    }
    if (validCols.has("updated_at") && !row.updated_at) {
      row.updated_at = row.created_at || new Date().toISOString();
    }
    if (validCols.has("created_at") && !row.created_at) {
      row.created_at = new Date().toISOString();
    }

    const filtered = {};
    for (const k of Object.keys(row)) {
      if (validCols.has(k)) {
        filtered[k] = formatMySQLVal(k, row[k]);
      }
    }
    return filtered;
  }

  // Fallback if columns not cached yet
  const cleaned = {};
  for (const k of Object.keys(row)) {
    cleaned[k] = formatMySQLVal(k, row[k]);
  }
  return cleaned;
}

// Initialize MySQL Pool and sync data
async function initMySQL() {
  if (initPromise) return initPromise;
  if (config.db.dialect !== "mysql") return false;

  initPromise = (async () => {
    const dbName = (config.db.database && config.db.database.trim()) || "dpdp";

    try {
      // First, ensure DB exists
      const rootConn = await mysql.createConnection({
        host: config.db.host,
        port: config.db.port,
        user: config.db.username,
        password: config.db.password
      });
      await rootConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`);
      await rootConn.end();

      pool = mysql.createPool({
        host: config.db.host,
        port: config.db.port,
        user: config.db.username,
        password: config.db.password,
        database: dbName,
        waitForConnections: true,
        connectionLimit: 10,
        queueLimit: 0
      });

      // Test connection
      const conn = await pool.getConnection();

      // Ensure dynamic runtime tables exist
      await conn.query(`
        CREATE TABLE IF NOT EXISTS dpdp_sessions (
          session_id VARCHAR(64) PRIMARY KEY,
          user_id VARCHAR(64) NOT NULL,
          user_name VARCHAR(255),
          user_role VARCHAR(32),
          assigned_entities TEXT,
          is_active TINYINT(1) DEFAULT 1,
          revoked_at DATETIME NULL,
          revoked_by VARCHAR(64) NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);

      await conn.query(`
        CREATE TABLE IF NOT EXISTS dpdp_data_lineage (
          tenant_id VARCHAR(64) NOT NULL,
          lineage_id VARCHAR(64) NOT NULL,
          entity_id VARCHAR(64),
          company_id VARCHAR(64),
          item_id VARCHAR(64),
          stage_order INT DEFAULT 1,
          from_dept_id VARCHAR(64),
          to_dept_id VARCHAR(64),
          stage_action VARCHAR(64),
          extra_fields TEXT,
          allows_external_users TINYINT(1) DEFAULT 0,
          external_user_types TEXT,
          data_format VARCHAR(128),
          responsible_role VARCHAR(128),
          can_create TINYINT(1) DEFAULT 0,
          can_read TINYINT(1) DEFAULT 1,
          can_update TINYINT(1) DEFAULT 0,
          can_delete TINYINT(1) DEFAULT 0,
          masking_level VARCHAR(64),
          remarks TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          PRIMARY KEY (tenant_id, lineage_id)
        )
      `);

      try {
        const [appCols] = await conn.query("SHOW COLUMNS FROM `dpdp_applications` LIKE 'vendor_legal_name'");
        if (!appCols || appCols.length === 0) {
          await conn.query("ALTER TABLE `dpdp_applications` ADD COLUMN `vendor_legal_name` TEXT NULL");
        }
      } catch (_) {}

      try {
        const [userCols] = await conn.query("SHOW COLUMNS FROM `dpdp_users` LIKE 'permissions'");
        if (!userCols || userCols.length === 0) {
          await conn.query("ALTER TABLE `dpdp_users` ADD COLUMN `permissions` TEXT NULL");
        }
        const [userDeptCols] = await conn.query("SHOW COLUMNS FROM `dpdp_users` LIKE 'assigned_departments'");
        if (!userDeptCols || userDeptCols.length === 0) {
          await conn.query("ALTER TABLE `dpdp_users` ADD COLUMN `assigned_departments` TEXT NULL");
        }
      } catch (_) {}

      try {
        const [cpCols] = await conn.query("SHOW COLUMNS FROM `dpdp_collection_points` LIKE 'consent_mechanism'");
        if (!cpCols || cpCols.length === 0) {
          await conn.query("ALTER TABLE `dpdp_collection_points` ADD COLUMN `consent_mechanism` TEXT NULL");
        }
        await conn.query("ALTER TABLE `dpdp_collection_points` MODIFY COLUMN `channel_type` VARCHAR(255) NOT NULL");
        await conn.query("ALTER TABLE `dpdp_data_catalog` MODIFY COLUMN `process_id` VARCHAR(255) NOT NULL");
        await conn.query("ALTER TABLE `dpdp_data_catalog` MODIFY COLUMN `data_element_name` VARCHAR(255) NOT NULL");
        await conn.query(
          "UPDATE `dpdp_collection_points` SET `channel_type` = ?, `consent_mechanism` = ? WHERE `tenant_id` = 'ST_PETER_SCHOOL' AND `point_id` = 'COL-01' AND (`consent_mechanism` IS NULL OR `consent_mechanism` = '')",
          ["PHYSICAL_TO_DIGITAL • Paper Scanned & Entered into ERP", "Signed Physical Form [Procs: PRO-01, PRO-06 | Apps: APP-01 | Groups: DPR-01, DPR-02]"]
        );
        await conn.query(
          "UPDATE `dpdp_collection_points` SET `channel_type` = ?, `consent_mechanism` = ? WHERE `tenant_id` = 'ST_PETER_SCHOOL' AND `point_id` = 'COL-02' AND (`consent_mechanism` IS NULL OR `consent_mechanism` = '')",
          ["DIGITAL • Web Portal / Online Form", "Unbundled Opt-In Checkbox [Procs: PRO-01, PRO-02, PRO-07 | Apps: APP-01, APP-02, APP-03 | Groups: DPR-01, DPR-02]"]
        );
      } catch (_) {}

      // Cache valid column schemas
      for (const tableName of Object.keys(tables)) {
        try {
          const [cols] = await conn.query(`SHOW COLUMNS FROM \`${tableName}\`;`);
          tableColumnsCache[tableName] = new Set(cols.map(c => c.Field));
        } catch (e) {
          // Table might not exist yet if before sync
        }
      }

      // Load data from MySQL into memory
      let totalLoaded = 0;
      for (const tableName of Object.keys(tables)) {
        if (!pool) break;
        if (tableColumnsCache[tableName]) {
          try {
            const [rows] = await conn.query(`SELECT * FROM \`${tableName}\`;`);
            if (rows && rows.length > 0) {
              tables[tableName] = rows.map(r => {
                const obj = { ...r };
                // Normalize JSON columns if stringified
                if (obj.purposes && typeof obj.purposes === "string") {
                  try { obj.purposes = JSON.parse(obj.purposes); } catch (_) {}
                }
                if (obj.safeguard_details && typeof obj.safeguard_details === "string") {
                  try { obj.safeguard_details = JSON.parse(obj.safeguard_details); } catch (_) {}
                }
                return obj;
              });
              totalLoaded += rows.length;
            }
          } catch (err) {
            if (pgPool) {
      try {
        await pgPool.end();
      } catch (_) {}
      pgPool = null;
      isPgReady = false;
    }
    if (pool) {
              logger.warn(`[DPDP DB] Error reading ${tableName} from MySQL:`, err.message);
            }
          }
        }
      }

      conn.release();
      isMySQLReady = true;
      logger.info(`[DPDP DB] Connected to MySQL (${dbName}) on ${config.db.host}:${config.db.port} [${totalLoaded} rows loaded]`);
      return true;
    } catch (err) {
      logger.warn(`[DPDP DB] MySQL connection unavailable (${err.message}). Using JSON store fallback.`);
      isMySQLReady = false;
      return false;
    }
  })();

  return initPromise;
}

async function initPostgres() {
  try {
    pgPool = new PgPool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 10
    });
    const client = await pgPool.connect();
    await ensurePostgresTables(client);
    tableColumnsCache = await getPgColumnsCache(client, Object.keys(tables));

    let totalLoaded = 0;
    for (const tableName of Object.keys(tables)) {
      try {
        const { rows } = await client.query(`SELECT * FROM "${tableName}"`);
        if (rows && rows.length > 0) {
          tables[tableName] = rows;
          totalLoaded += rows.length;
        }
      } catch (err) {
        logger.warn(`[DPDP DB] Error reading ${tableName} from PostgreSQL:`, err.message);
      }
    }

    // If Neon DB is brand new / empty, auto-seed from local dpdp_data.json snapshot
    if ((tables.dpdp_clients || []).length === 0 && fs.existsSync(DB_FILE)) {
      try {
        const seedJson = JSON.parse(fs.readFileSync(DB_FILE, "utf8"));
        const seedTables = seedJson.tables || {};
        let seededCount = 0;
        for (const tableName of Object.keys(tables)) {
          const rows = seedTables[tableName] || [];
          for (const r of rows) {
            await upsertPgRow(client, tableColumnsCache[tableName], tableName, TABLE_PKS[tableName], r);
            seededCount++;
          }
          if (rows.length > 0) tables[tableName] = rows;
        }
        await syncPgSequences(client);
        logger.info(`[DPDP DB] Auto-seeded ${seededCount} rows into empty Neon PostgreSQL database`);
      } catch (seedErr) {
        logger.warn("[DPDP DB] Neon auto-seed warning:", seedErr.message);
      }
    } else {
      await syncPgSequences(client);
    }

    client.release();
    isPgReady = true;
    logger.info(`[DPDP DB] Connected to Neon PostgreSQL [${totalLoaded} rows loaded]`);
    return true;
  } catch (err) {
    logger.warn(`[DPDP DB] PostgreSQL connection unavailable (${err.message}). Falling back.`);
    isPgReady = false;
    return false;
  }
}

// Auto-trigger Database initialization (Neon PostgreSQL if DATABASE_URL set, else MySQL)
if (process.env.DATABASE_URL) {
  initPromise = initPostgres();
  initPromise.catch(err => {
    logger.warn("[DPDP DB] Deferred PostgreSQL initialization notice:", err.message);
  });
} else {
  initMySQL().catch(err => {
    logger.warn("[DPDP DB] Deferred MySQL initialization notice:", err.message);
  });
}

const db = {
  /**
   * Get all rows from a table matching conditions
   */
  async all(tableName, filterFn = () => true) {
    const list = tables[tableName] || [];
    return list.filter(filterFn);
  },

  /**
   * Get single row matching filter
   */
  async get(tableName, filterFn) {
    const list = tables[tableName] || [];
    return list.find(filterFn) || null;
  },

  /**
   * Insert row into table (writes to MySQL and local cache)
   */
  async insert(tableName, record) {
    if (!tables[tableName]) {
      tables[tableName] = [];
    }
    const item = { ...record };

    if (tableName === "dpdp_consent_records" && !item.consent_id) {
      item.consent_id = autoInc.dpdp_consent_records++;
    }
    if (tableName === "dpdp_consent_items" && !item.item_id) {
      item.item_id = autoInc.dpdp_consent_items++;
    }
    if (tableName === "dpdp_disposal_log" && !item.disposal_id) {
      item.disposal_id = autoInc.dpdp_disposal_log++;
    }
    if (!item.created_at) {
      item.created_at = new Date().toISOString();
    }

    // Write-through to PostgreSQL (Neon)
    if (isPgReady && pgPool) {
      try {
        const inserted = await upsertPgRow(pgPool, tableColumnsCache[tableName], tableName, TABLE_PKS[tableName], item);
        if (inserted) {
          if (tableName === "dpdp_consent_records" && inserted.consent_id) item.consent_id = inserted.consent_id;
          if (tableName === "dpdp_consent_items" && inserted.item_id) item.item_id = inserted.item_id;
          if (tableName === "dpdp_disposal_log" && inserted.disposal_id) item.disposal_id = inserted.disposal_id;
        }
      } catch (err) {
        logger.error(`[DPDP DB] PostgreSQL insert error on ${tableName}:`, err.message);
      }
    }

    // Write-through to MySQL
    if (isMySQLReady && pool) {
      try {
        const myRow = prepareRecordForMySQL(tableName, item);
        const keys = Object.keys(myRow);
        if (keys.length > 0) {
          const quotedKeys = keys.map(k => `\`${k}\``).join(", ");
          const placeholders = keys.map(() => "?").join(", ");
          const updateAssignments = keys.map(k => `\`${k}\`=VALUES(\`${k}\`)`).join(", ");
          const vals = keys.map(k => myRow[k]);

          const sql = `INSERT INTO \`${tableName}\` (${quotedKeys}) VALUES (${placeholders}) ON DUPLICATE KEY UPDATE ${updateAssignments}`;
          const [result] = await pool.execute(sql, vals);
          if (result && result.insertId) {
            if (tableName === "dpdp_consent_records") item.consent_id = result.insertId;
            if (tableName === "dpdp_consent_items") item.item_id = result.insertId;
            if (tableName === "dpdp_disposal_log") item.disposal_id = result.insertId;
          }
        }
      } catch (err) {
        logger.error(`[DPDP DB] MySQL insert error on ${tableName}:`, err.message);
      }
    }

    // Upsert in-memory cache (matching MySQL ON DUPLICATE KEY UPDATE)
    const pks = TABLE_PKS[tableName] || [];
    const existingIdx = pks.length > 0 && pks.every(k => item[k] !== undefined)
      ? tables[tableName].findIndex(row => pks.every(k => row[k] === item[k]))
      : -1;

    if (existingIdx >= 0) {
      tables[tableName][existingIdx] = { ...tables[tableName][existingIdx], ...item };
    } else {
      tables[tableName].push(item);
    }
    saveToFile();
    return item;
  },

  /**
   * Update rows matching filter (writes to MySQL and local cache)
   */
  async update(tableName, filterFn, updates) {
    const list = tables[tableName] || [];
    let updatedCount = 0;
    const nowIso = new Date().toISOString();

    for (let i = 0; i < list.length; i++) {
      if (filterFn(list[i])) {
        const oldItem = list[i];
        const updatedItem = { ...oldItem, ...updates, updated_at: nowIso };

        if (isPgReady && pgPool) {
          try {
            const pks = TABLE_PKS[tableName] || [];
            const pkConditions = pks.filter(k => oldItem[k] !== undefined);
            if (pkConditions.length > 0) {
              const pgUpdates = preparePgRow(tableColumnsCache[tableName], { ...updates, updated_at: nowIso });
              const updateKeys = Object.keys(pgUpdates);
              if (updateKeys.length > 0) {
                const setClause = updateKeys.map((k, idx) => `"${k}" = $${idx + 1}`).join(", ");
                const whereClause = pkConditions.map((k, idx) => `"${k}" = $${updateKeys.length + idx + 1}`).join(" AND ");
                const params = [...updateKeys.map(k => pgUpdates[k]), ...pkConditions.map(k => oldItem[k])];
                await pgPool.query(`UPDATE "${tableName}" SET ${setClause} WHERE ${whereClause}`, params);
              }
            }
          } catch (err) {
            logger.error(`[DPDP DB] PostgreSQL update error on ${tableName}:`, err.message);
          }
        }

        if (isMySQLReady && pool) {
          try {
            const pks = TABLE_PKS[tableName] || [];
            const pkConditions = pks.filter(k => oldItem[k] !== undefined);
            if (pkConditions.length > 0) {
              const preparedUpdates = prepareRecordForMySQL(tableName, { ...updates, updated_at: nowIso });
              const updateKeys = Object.keys(preparedUpdates);

              if (updateKeys.length > 0) {
                const setClause = updateKeys.map(k => `\`${k}\` = ?`).join(", ");
                const whereClause = pkConditions.map(k => `\`${k}\` = ?`).join(" AND ");
                const params = [
                  ...updateKeys.map(k => preparedUpdates[k]),
                  ...pkConditions.map(k => oldItem[k])
                ];
                await pool.execute(`UPDATE \`${tableName}\` SET ${setClause} WHERE ${whereClause}`, params);
              }
            }
          } catch (err) {
            logger.error(`[DPDP DB] MySQL update error on ${tableName}:`, err.message);
          }
        }

        list[i] = updatedItem;
        updatedCount++;
      }
    }

    if (updatedCount > 0) saveToFile();
    return updatedCount;
  },

  /**
   * Delete rows matching filter (writes to MySQL and local cache)
   */
  async delete(tableName, filterFn) {
    const list = tables[tableName] || [];
    const toDelete = list.filter(item => filterFn(item));

    if (toDelete.length > 0 && isPgReady && pgPool) {
      const pks = TABLE_PKS[tableName] || [];
      for (const item of toDelete) {
        try {
          const pkConditions = pks.filter(k => item[k] !== undefined);
          if (pkConditions.length > 0) {
            const whereClause = pkConditions.map((k, idx) => `"${k}" = $${idx + 1}`).join(" AND ");
            const params = pkConditions.map(k => item[k]);
            await pgPool.query(`DELETE FROM "${tableName}" WHERE ${whereClause}`, params);
          }
        } catch (err) {
          logger.error(`[DPDP DB] PostgreSQL delete error on ${tableName}:`, err.message);
        }
      }
    }

    if (toDelete.length > 0 && isMySQLReady && pool) {
      const pks = TABLE_PKS[tableName] || [];
      for (const item of toDelete) {
        try {
          const pkConditions = pks.filter(k => item[k] !== undefined);
          if (pkConditions.length > 0) {
            const whereClause = pkConditions.map(k => `\`${k}\` = ?`).join(" AND ");
            const params = pkConditions.map(k => item[k]);
            await pool.execute(`DELETE FROM \`${tableName}\` WHERE ${whereClause}`, params);
          }
        } catch (err) {
          logger.error(`[DPDP DB] MySQL delete error on ${tableName}:`, err.message);
        }
      }
    }

    const initial = list.length;
    tables[tableName] = list.filter(item => !filterFn(item));
    const deletedCount = initial - tables[tableName].length;
    if (deletedCount > 0) saveToFile();
    return deletedCount;
  },

  /**
   * Execute raw SQL query directly on MySQL connection pool
   */
  async rawQuery(sql, params = []) {
    if (!isMySQLReady || !pool) {
      throw new Error("MySQL connection is not initialized.");
    }
    const [rows, fields] = await pool.execute(sql, params);
    return { rows, fields };
  },

  /**
   * Explicitly sync all records from MySQL into memory cache
   */
  async syncFromMySQL() {
    return await initMySQL();
  },

  /**
   * Raw direct access to in-memory tables
   */
  getTables() {
    return tables;
  },

  /**
   * Reset / clear database
   */
  async reset() {
    for (const key of Object.keys(tables)) {
      tables[key] = [];
    }
    autoInc = { dpdp_consent_records: 1, dpdp_consent_items: 1, dpdp_disposal_log: 1 };
    saveToFile();
  },

  /**
   * Graceful close of MySQL pool connection
   */
  async close() {
    if (initPromise) {
      try { await initPromise; } catch (_) {}
    }
    if (pgPool) {
      try {
        await pgPool.end();
      } catch (_) {}
      pgPool = null;
      isPgReady = false;
    }
    if (pool) {
      try {
        await pool.end();
      } catch (_) {}
      pool = null;
      isMySQLReady = false;
      initPromise = null;
    }
  }
};

module.exports = db;
