// Thin wrapper around fetch that attaches the auth token and parses JSON.

const TOKEN_KEY = "ppg_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request(path, { method = "GET", body, isForm = false } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  let payload = body;
  if (body && !isForm) {
    headers["Content-Type"] = "application/json";
    payload = JSON.stringify(body);
  }

  const res = await fetch(`/api${path}`, { method, headers, body: payload });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || "Request failed.");
  }
  return data;
}

export const api = {
  signup: (username, password) =>
    request("/signup", { method: "POST", body: { username, password } }),
  signin: (username, password) =>
    request("/signin", { method: "POST", body: { username, password } }),
  signout: () => request("/signout", { method: "POST" }),

  listUsers: () => request("/users"),

  listPhotos: (keyword) =>
    request(`/photos${keyword ? `?keyword=${encodeURIComponent(keyword)}` : ""}`),
  uploadPhoto: (formData) =>
    request("/photos", { method: "POST", body: formData, isForm: true }),
  updatePhoto: (id, description, keywords) =>
    request(`/photos/${id}`, { method: "PUT", body: { description, keywords } }),

  sendMessage: (recipientId, content) =>
    request("/messages", { method: "POST", body: { recipientId, content } }),
  inbox: () => request("/messages"),
  deleteMessage: (id) => request(`/messages/${id}`, { method: "DELETE" }),
};
