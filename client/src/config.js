const rawBase = (import.meta.env.VITE_API_BASE || "/api").trim().replace(/\/+$/, "");
export const API_BASE = rawBase.endsWith("/api") ? rawBase : `${rawBase}/api`;
