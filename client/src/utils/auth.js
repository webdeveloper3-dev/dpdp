import { API_BASE } from "../config";

const TOKEN_KEY = "dpdp_auth_token";
const USER_KEY = "dpdp_auth_user";

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY) || null;
}

export function getStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (_) {
    return null;
  }
}

export function setAuthSession(token, user) {
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearAuthSession() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function canCreateOrEdit(user) {
  if (!user) return false;
  return ["SUPER_ADMIN", "ENTITY_ADMIN", "EDITOR"].includes(user.role);
}

export function canDeleteRecords(user) {
  if (!user) return false;
  return ["SUPER_ADMIN", "ENTITY_ADMIN"].includes(user.role);
}

export function isEntityAllowed(user, entityId) {
  if (!user || user.role === "SUPER_ADMIN") return true;
  const list = user.assigned_entities || [];
  if (list.includes("*")) return true;
  return list.includes(entityId);
}

let interceptorInstalled = false;
let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = typeof fn === "function" ? fn : null;
}

export function installAuthFetchInterceptor() {
  if (interceptorInstalled || typeof window === "undefined") return;
  interceptorInstalled = true;
  const origFetch = window.fetch.bind(window);
  window.fetch = async (input, init = {}) => {
    const url = typeof input === "string" ? input : input?.url || "";
    const token = getStoredToken();
    let res;
    if (token && url.startsWith(API_BASE)) {
      const headers = new Headers(init.headers || {});
      if (!headers.has("Authorization")) {
        headers.set("Authorization", `Bearer ${token}`);
      }
      res = await origFetch(input, { ...init, headers });
    } else {
      res = await origFetch(input, init);
    }

    if (
      res.status === 401 &&
      url.startsWith(API_BASE) &&
      !url.includes("/dpdp/auth/login") &&
      getStoredToken()
    ) {
      clearAuthSession();
      if (unauthorizedHandler) unauthorizedHandler();
    }

    return res;
  };
}
