const crypto = require("crypto");
const db = require("../database/db");

const TOKEN_SECRET = process.env.JWT_SECRET || process.env.BLIND_INDEX_SECRET || "dpdp_rbac_secret_key_2026";

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(String(password), salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || !stored.includes(":")) return false;
  const [salt, key] = stored.split(":");
  const hashBuf = crypto.scryptSync(String(password), salt, 64);
  const keyBuf = Buffer.from(key, "hex");
  if (hashBuf.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(hashBuf, keyBuf);
}

function signToken(payload) {
  const data = Buffer.from(JSON.stringify({ ...payload, exp: Date.now() + 7 * 24 * 60 * 60 * 1000 })).toString("base64url");
  const sig = crypto.createHmac("sha256", TOKEN_SECRET).update(data).digest("base64url");
  return `${data}.${sig}`;
}

function verifyToken(token) {
  try {
    if (!token || !token.includes(".")) return null;
    const [data, sig] = token.split(".");
    const expected = crypto.createHmac("sha256", TOKEN_SECRET).update(data).digest("base64url");
    if (sig !== expected) return null;
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
    if (parsed.exp && Date.now() > parsed.exp) return null;
    return parsed;
  } catch (_) {
    return null;
  }
}

function parseEntities(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '["*"]');
    return Array.isArray(parsed) ? parsed : ["*"];
  } catch (_) {
    return ["*"];
  }
}

function parsePermissions(raw) {
  if (!raw) return null;
  if (typeof raw === "object" && !Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : null;
  } catch (_) {
    return null;
  }
}

function sanitizeUser(u) {
  if (!u) return null;
  return {
    user_id: u.user_id,
    full_name: u.full_name,
    email: u.email,
    role: u.role,
    assigned_entities: parseEntities(u.assigned_entities),
    assigned_companies: parseEntities(u.assigned_companies),
    assigned_departments: parseEntities(u.assigned_departments),
    assigned_functions: parseEntities(u.assigned_functions),
    permissions: parsePermissions(u.permissions),
    is_active: Boolean(u.is_active),
    created_at: u.created_at
  };
}

class AuthService {
  async ensureDefaultAdmin() {
    const users = await db.all("dpdp_users");
    if (users.length === 0) {
      await db.insert("dpdp_users", {
        user_id: "superAdmin",
        full_name: "Gopal Gawas (Super Admin)",
        email: "admin@dpdp.local",
        password_hash: hashPassword("Admin@123"),
        role: "SUPER_ADMIN",
        assigned_entities: JSON.stringify(["*"]),
        is_active: 1
      });
    }
  }

  async login(identifier, password) {
    await this.ensureDefaultAdmin();
    const clean = String(identifier || "").trim().toLowerCase();
    const user = await db.get(
      "dpdp_users",
      (u) => String(u.email).toLowerCase() === clean || String(u.user_id).toLowerCase() === clean
    );
    if (!user || !user.is_active || !verifyPassword(password, user.password_hash)) {
      return null;
    }
    const safe = sanitizeUser(user);
    const nowIso = new Date().toISOString();
    await db.update(
      "dpdp_sessions",
      (s) => s.user_id === safe.user_id && Boolean(s.is_active),
      {
        is_active: 0,
        revoked_at: nowIso,
        revoked_by: `${safe.user_id} (new login)`
      }
    );
    const sessionId = `SES-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;
    await db.insert("dpdp_sessions", {
      session_id: sessionId,
      user_id: safe.user_id,
      user_name: safe.full_name,
      user_role: safe.role,
      assigned_entities: JSON.stringify(safe.assigned_entities),
      is_active: 1,
      created_at: nowIso
    });
    const token = signToken({ user_id: safe.user_id, role: safe.role, session_id: sessionId });
    return { token, user: safe, session_id: sessionId };
  }

  async getUserById(userId) {
    await this.ensureDefaultAdmin();
    const user = await db.get("dpdp_users", (u) => u.user_id === userId);
    return user && user.is_active ? sanitizeUser(user) : null;
  }

  async listUsers() {
    await this.ensureDefaultAdmin();
    const all = await db.all("dpdp_users");
    return all.map(sanitizeUser);
  }

  async createUser(data) {
    await this.ensureDefaultAdmin();
    const all = await db.all("dpdp_users");
    const email = String(data.email || "").trim().toLowerCase();
    if (all.some((u) => String(u.email).toLowerCase() === email)) {
      throw new Error("A user with this email already exists");
    }
    const maxNum = all.reduce((m, u) => {
      const match = String(u.user_id || "").match(/^USR-(\d+)$/);
      return match ? Math.max(m, parseInt(match[1], 10)) : m;
    }, 0);
    const userId = `USR-${String(maxNum + 1).padStart(2, "0")}`;
    const entities = Array.isArray(data.assigned_entities) && data.assigned_entities.length > 0
      ? data.assigned_entities
      : ["*"];
    const companies = Array.isArray(data.assigned_companies) && data.assigned_companies.length > 0
      ? data.assigned_companies
      : ["*"];
    const departments = Array.isArray(data.assigned_departments) && data.assigned_departments.length > 0
      ? data.assigned_departments
      : ["*"];
    const functions = Array.isArray(data.assigned_functions) && data.assigned_functions.length > 0
      ? data.assigned_functions
      : ["*"];

    const record = await db.insert("dpdp_users", {
      user_id: userId,
      full_name: data.full_name,
      email,
      password_hash: hashPassword(data.password || "User@123"),
      role: data.role || "VIEWER",
      assigned_entities: JSON.stringify(entities),
      assigned_companies: JSON.stringify(companies),
      assigned_departments: JSON.stringify(departments),
      assigned_functions: JSON.stringify(functions),
      permissions: data.permissions ? JSON.stringify(data.permissions) : null,
      is_active: data.is_active !== false ? 1 : 0
    });
    return sanitizeUser(record);
  }

  async updateUser(userId, data) {
    const updates = {};
    if (data.full_name !== undefined) updates.full_name = data.full_name;
    if (data.email !== undefined) updates.email = String(data.email).trim().toLowerCase();
    if (data.role !== undefined) updates.role = data.role;
    if (data.assigned_entities !== undefined) {
      updates.assigned_entities = JSON.stringify(
        Array.isArray(data.assigned_entities) && data.assigned_entities.length > 0 ? data.assigned_entities : ["*"]
      );
    }
    if (data.assigned_companies !== undefined) {
      updates.assigned_companies = JSON.stringify(
        Array.isArray(data.assigned_companies) && data.assigned_companies.length > 0 ? data.assigned_companies : ["*"]
      );
    }
    if (data.assigned_departments !== undefined) {
      updates.assigned_departments = JSON.stringify(
        Array.isArray(data.assigned_departments) && data.assigned_departments.length > 0 ? data.assigned_departments : ["*"]
      );
    }
    if (data.assigned_functions !== undefined) {
      updates.assigned_functions = JSON.stringify(
        Array.isArray(data.assigned_functions) && data.assigned_functions.length > 0 ? data.assigned_functions : ["*"]
      );
    }
    if (data.permissions !== undefined) {
      updates.permissions = data.permissions ? JSON.stringify(data.permissions) : null;
    }
    if (data.is_active !== undefined) updates.is_active = data.is_active ? 1 : 0;
    if (data.password && String(data.password).trim().length > 0) {
      updates.password_hash = hashPassword(data.password);
    }
    await db.update("dpdp_users", (u) => u.user_id === userId, updates);
    const updated = await db.get("dpdp_users", (u) => u.user_id === userId);
    return sanitizeUser(updated);
  }

  async deleteUser(userId) {
    return await db.delete("dpdp_users", (u) => u.user_id === userId);
  }

  verifyToken(token) {
    return verifyToken(token);
  }

  async isSessionActive(sessionId) {
    if (!sessionId) return true;
    const session = await db.get("dpdp_sessions", (s) => s.session_id === sessionId);
    return session ? Boolean(session.is_active) : false;
  }

  async getSessionsForUser(currentUser) {
    const all = await db.all("dpdp_sessions");
    const sorted = [...all].sort(
      (a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime()
    );
    const formatted = sorted.map((s) => ({
      ...s,
      assigned_entities: parseEntities(s.assigned_entities),
      is_active: Boolean(s.is_active)
    }));

    if (currentUser?.role === "SUPER_ADMIN") return formatted;
    if (currentUser?.role === "ENTITY_ADMIN") {
      const assigned = currentUser.assigned_entities || [];
      return formatted.filter(
        (s) =>
          s.user_id === currentUser.user_id ||
          (s.user_role !== "SUPER_ADMIN" && s.assigned_entities.some((ent) => assigned.includes(ent)))
      );
    }
    return formatted.filter((s) => s.user_id === currentUser?.user_id);
  }

  async revokeSession(sessionId, revokedByUser) {
    const target = await db.get("dpdp_sessions", (s) => s.session_id === sessionId);
    if (!target) {
      const err = new Error("Session not found");
      err.status = 404;
      throw err;
    }

    if (revokedByUser?.role !== "SUPER_ADMIN") {
      const assigned = revokedByUser?.assigned_entities || [];
      const targetEntities = parseEntities(target.assigned_entities);
      const canManage =
        target.user_id === revokedByUser?.user_id ||
        (target.user_role !== "SUPER_ADMIN" && targetEntities.some((ent) => assigned.includes(ent)));
      if (!canManage) {
        const err = new Error("Not authorized to revoke this user's session");
        err.status = 403;
        throw err;
      }
    }

    await db.update(
      "dpdp_sessions",
      (s) => s.session_id === sessionId,
      {
        is_active: 0,
        revoked_at: new Date().toISOString(),
        revoked_by: revokedByUser?.user_id || "SYSTEM"
      }
    );
    return {
      ...target,
      assigned_entities: parseEntities(target.assigned_entities),
      is_active: false
    };
  }
}

module.exports = new AuthService();
