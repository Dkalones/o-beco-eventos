const PREFIX = "obeco_local_";

function legacySnapshot() {
  if (typeof window === "undefined") return null;
  const snapshot = { users: [], entities: {} };
  for (let index = 0; index < localStorage.length; index += 1) {
    const key = localStorage.key(index);
    if (!key?.startsWith(PREFIX)) continue;
    const name = key.slice(PREFIX.length);
    if (name === "session") continue;
    try {
      const value = JSON.parse(localStorage.getItem(key));
      if (name === "users" && Array.isArray(value)) snapshot.users = value;
      else if (name.startsWith("entity_") && Array.isArray(value)) snapshot.entities[name.slice(7)] = value;
    } catch {
      // Ignora somente entradas locais inválidas; os dados originais não são apagados.
    }
  }
  return snapshot;
}

async function request(action, payload = {}, method = "POST") {
  const response = await fetch("/api/storage", {
    method,
    credentials: "same-origin",
    headers: method === "POST" ? { "Content-Type": "application/json" } : undefined,
    body: method === "POST" ? JSON.stringify({ action, ...payload }) : undefined,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Não foi possível acessar o armazenamento.");
  return data;
}

const entity = (name) => ({
  async list(opts = {}) {
    return (await request("entity", { entity: name, method: "list", args: opts })).result;
  },
  async filter(criteria = {}, opts = {}) {
    return (await request("entity", { entity: name, method: "filter", args: { criteria, ...opts } })).result;
  },
  async get(id) {
    return (await request("entity", { entity: name, method: "get", args: { id } })).result;
  },
  async create(data) {
    return (await request("entity", { entity: name, method: "create", args: { data } })).result;
  },
  async update(id, data) {
    return (await request("entity", { entity: name, method: "update", args: { id, data } })).result;
  },
  async delete(id) {
    return (await request("entity", { entity: name, method: "delete", args: { id } })).result;
  },
  async deleteMany(criteria = {}) {
    return (await request("entity", { entity: name, method: "deleteMany", args: { criteria } })).result;
  },
  async bulkCreate(items) {
    return (await request("entity", { entity: name, method: "bulkCreate", args: { items } })).result;
  },
});

const entities = new Proxy({}, { get: (_, name) => entity(String(name)) });

const auth = {
  hasToken: () => typeof window !== "undefined" && !!localStorage.getItem(PREFIX + "session"),
  isAuthenticated: async () => !!(await request(null, {}, "GET")).user,
  me: async () => (await request(null, {}, "GET")).user,
  async login(username, password) {
    const result = await request("login", { username, password, legacy: legacySnapshot() });
    return result.user;
  },
  async register({ username, password, full_name }) {
    const result = await request("register", { username, password, full_name });
    return result.user;
  },
  async setupAdmin({ username, password, full_name, setup_secret }) {
    const result = await request("setup_admin", { username, password, full_name, setup_secret });
    return result.user;
  },
  async logout() {
    if (typeof window !== "undefined") {
      try { await request("logout"); } finally { localStorage.removeItem(PREFIX + "session"); }
    }
  },
  setToken() {},
  redirectToLogin() {
    if (typeof window !== "undefined") window.location.href = "/login";
  },
};

const db = {
  auth,
  entities,
  integrations: {
    Core: {
      UploadFile: async () => ({ file_url: "" }),
    },
  },
};

export const base44 = db;
export { db };
export default db;
