const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8000";

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(path, { method = "GET", body } = {}) {
  const options = { method, credentials: "include" };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${path}`, options);
  if (!response.ok) {
    let message = `Request failed with status ${response.status}`;
    if (response.headers.get("content-type")?.includes("application/json")) {
      const error = await response.json();
      if (typeof error.detail === "string") {
        message = error.detail;
      }
    }
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return null;
  }
  return response.json();
}

export function healthCheck() {
  return request("/health");
}

export function register(credentials) {
  return request("/auth/register", { method: "POST", body: credentials });
}

export function login(credentials) {
  return request("/auth/login", { method: "POST", body: credentials });
}

export function logout() {
  return request("/auth/logout", { method: "POST" });
}

export function getCurrentUser() {
  return request("/auth/me");
}
