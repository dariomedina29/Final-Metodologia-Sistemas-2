const API_BASE = "http://127.0.0.1:8000";

/* =========================
   TOKEN
========================= */
export function getToken() {
  return localStorage.getItem("token") || "";
}

export function setToken(token) {
  localStorage.setItem("token", token);
}

export function clearToken() {
  localStorage.removeItem("token");
}

/* =========================
   REQUEST BASE
========================= */
async function request(path, options = {}) {
  const token = getToken();

  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  // Si hay token, lo mandamos
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(API_BASE + path, {
    ...options,
    headers,
  });

  // Manejo de errores
  if (!response.ok) {
    let message = `HTTP ${response.status}`;
    try {
      const data = await response.json();
      message = data?.detail || JSON.stringify(data);
    } catch {
      try {
        message = await response.text();
      } catch {}
    }
    throw new Error(message);
  }

  // Sin contenido
  if (response.status === 204) return null;

  // Devuelve JSON o texto
  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return await response.json();
  }
  return await response.text();
}

/* =========================
   MÉTODOS HTTP
========================= */
export const getJSON = (path) =>
  request(path, { method: "GET" });

export const postJSON = (path, body) =>
  request(path, { method: "POST", body: JSON.stringify(body) });

export const putJSON = (path, body) =>
  request(path, { method: "PUT", body: JSON.stringify(body) });

export const patchJSON = (path, body) =>
  request(path, { method: "PATCH", body: JSON.stringify(body) });

export const del = (path) =>
  request(path, { method: "DELETE" });
