import { SESSION_STORAGE_KEY } from "../constants/appConstants";

export function getSavedSession() {
  return JSON.parse(localStorage.getItem(SESSION_STORAGE_KEY) || "null");
}

export function saveSession(user) {
  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
}

export function clearSession() {
  localStorage.removeItem(SESSION_STORAGE_KEY);
}
