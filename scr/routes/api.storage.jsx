import { createFileRoute } from "@tanstack/react-router";
import { env } from "cloudflare:workers";

const COOKIE = "obeco_session";
const SESSION_SECONDS = 60 * 60 * 24 * 14;
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers });
const db = () => {
  if (!env.DB) throw new Error("Binding D1 'DB' não configurado. Confira o wrangler.jsonc.");
  return env.DB;
};

function safeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    username: user.username,
    full_name: user.full_name,
    role: user.role,
    team_access: user.team_access === 1 || user.team_access === true,
  };
}
function toHex(bytes) {
  return Array.from(bytes).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
function fromHex(value) {
  return Uint8Array.from(String(value).match(/.{1,2}/g) || [], (part) => parseInt(part, 16));
}
async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 100000, hash: "SHA-256" }, key, 256);
  return toHex(new Uint8Array(bits));
}
async function passwordMatches(password, user) {
  if (!user?.salt || !user?.password_hash) return false;
  const actual = await passwordHash(password, fromHex(user.salt));
  return actual === user.password_hash;
}
async function tokenHash(token) {
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token))));
}
function cookie(value, maxAge = SESSION_SECONDS) {
  return `${COOKIE}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;
}
async function createSession(userId) {
  const token = `${crypto.randomUUID()}.${crypto.randomUUID()}`;
  await db().prepare("INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)")
    .bind(await tokenHash(token), userId, Date.now() + SESSION_SECONDS * 1000, Date.now()).run();
  return token;
}
async function sessionUser(request) {
  const raw = request.headers.get("cookie") || "";
  const token = raw.split(";").map((part) => part.trim()).find((part) => part.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!token) return null;
  const session = await db().prepare(
    "SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ? AND s.expires_at > ? LIMIT 1",
  ).bind(await tokenHash(token), Date.now()).first();
  return session || null;
}
function normalizeEntity(name) {
  if (!/^[A-Za-z][A-Za-z0-9_]{0,50}$/.test(name || "")) throw new Error("Tipo de registro inválido.");
  return name;
}
async function getRows(name) {
  if (name === "User") {
    const users = await db().prepare("SELECT id, username, full_name, role, team_access FROM users ORDER BY created_at").all();
    return (users.results || []).map(safeUser);
  }
  const result = await db().prepare("SELECT data FROM entity_records WHERE entity = ? ORDER BY created_at").bind(name).all();
  return (result.results || []).map((row) => JSON.parse(row.data));
}
async function saveRecord(name, record) {
  await db().prepare(
    "INSERT INTO entity_records (entity, id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(entity, id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at",
  ).bind(name, record.id, JSON.stringify(record), record.created_date || Date.now(), Date.now()).run();
}
async function importLegacy(snapshot, username, password) {
  if (!Array.isArray(snapshot?.users)) return false;
  const oldUser = snapshot.users.find((item) => String(item.username || "").trim().toLowerCase() === username);
  if (!oldUser || !(await passwordMatches(password, oldUser))) return false;
  const existing = await db().prepare("SELECT id FROM users WHERE lower(username) = ?").bind(username).first();
  if (existing) return false;

  await db().prepare(
    "INSERT OR IGNORE INTO users (id, username, salt, password_hash, full_name, role, team_access, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
  ).bind(oldUser.id, username, oldUser.salt, oldUser.password_hash, oldUser.full_name || username, oldUser.role || "user", oldUser.team_access ? 1 : 0, Date.now()).run();

  const batches = [];
  const entityMap = snapshot.entities && typeof snapshot.entities === "object" ? snapshot.entities : {};
  for (const [rawName, rows] of Object.entries(entityMap)) {
    const name = normalizeEntity(rawName);
    if (!Array.isArray(rows)) continue;
    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const record = { ...row, id: row.id || crypto.randomUUID() };
      batches.push(db().prepare("INSERT OR IGNORE INTO entity_records (entity, id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
        .bind(name, record.id, JSON.stringify(record), Date.now(), Date.now()));
    }
  }
  const safe = safeUser(oldUser);
  batches.push(db().prepare("INSERT OR IGNORE INTO entity_records (entity, id, data, created_at, updated_at) VALUES ('User', ?, ?, ?, ?)")
    .bind(safe.id, JSON.stringify(safe), Date.now(), Date.now()));
  for (let i = 0; i < batches.length; i += 80) await db().batch(batches.slice(i, i + 80));
  return true;
}
async function handlePost(request) {
  const body = await request.json();
  const action = body?.action;

  if (action === "login") {
    const username = String(body.username || "").trim().toLowerCase();
    await importLegacy(body.legacy, username, String(body.password || ""));
    const user = await db().prepare("SELECT * FROM users WHERE lower(username) = ? LIMIT 1").bind(username).first();
    if (!user || !(await passwordMatches(String(body.password || ""), user))) {
      return json({ error: "Usuário ou senha inválidos." }, 401);
    }
    const token = await createSession(user.id);
    return json({ user: safeUser(user) }, 200, { "Set-Cookie": cookie(token) });
  }

  if (action === "setup_admin") {
    const setupSecret = String(body.setup_secret || "");
    const configuredSecret = String(env.SETUP_SECRET || "");
    if (!configuredSecret || setupSecret.length < 20 || setupSecret !== configuredSecret) {
      return json({ error: "Código de configuração inválido." }, 403);
    }
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const fullName = String(body.full_name || username).trim().slice(0, 100);
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) return json({ error: "Usuário deve ter 3 a 30 caracteres (letras, números, ponto, _ ou -)." }, 400);
    if (password.length < 8 || password.length > 128) return json({ error: "A senha do administrador deve ter entre 8 e 128 caracteres." }, 400);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const user = {
      id: crypto.randomUUID(), username, salt: toHex(salt),
      password_hash: await passwordHash(password, salt), full_name: fullName,
      role: "admin", team_access: 0,
    };
    const inserted = await db().prepare(
      "INSERT INTO users (id, username, salt, password_hash, full_name, role, team_access, created_at) SELECT ?, ?, ?, ?, ?, 'admin', 0, ? WHERE NOT EXISTS (SELECT 1 FROM users)",
    ).bind(user.id, user.username, user.salt, user.password_hash, user.full_name, Date.now()).run();
    if (!inserted.meta?.changes) return json({ error: "A configuração inicial já foi concluída. Entre com sua conta." }, 409);
    await saveRecord("User", safeUser(user));
    const token = await createSession(user.id);
    return json({ user: safeUser(user) }, 201, { "Set-Cookie": cookie(token) });
  }

  if (action === "register") {
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const fullName = String(body.full_name || username).trim().slice(0, 100);
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) return json({ error: "Usuário deve ter 3 a 30 caracteres (letras, números, ponto, _ ou -)." }, 400);
    if (password.length < 6 || password.length > 128) return json({ error: "A senha deve ter entre 6 e 128 caracteres." }, 400);
    const userCount = Number((await db().prepare("SELECT COUNT(*) AS total FROM users").first()).total || 0);
    if (!userCount) return json({ error: "Crie primeiro o administrador pela configuração inicial protegida." }, 403);
    const exists = await db().prepare("SELECT id FROM users WHERE username = ?").bind(username).first();
    if (exists) return json({ error: "Este usuário já existe." }, 409);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const user = {
      id: crypto.randomUUID(), username, salt: toHex(salt), password_hash: await passwordHash(password, salt),
      full_name: fullName, role: (await db().prepare("SELECT COUNT(*) AS total FROM users").first()).total ? "user" : "admin",
      team_access: 0,
    };
    await db().prepare("INSERT INTO users (id, username, salt, password_hash, full_name, role, team_access, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(user.id, user.username, user.salt, user.password_hash, user.full_name, user.role, 0, Date.now()).run();
    await saveRecord("User", safeUser(user));
    const token = await createSession(user.id);
    return json({ user: safeUser(user) }, 201, { "Set-Cookie": cookie(token) });
  }

  if (action === "logout") {
    const current = await sessionUser(request);
    if (current) {
      const token = (request.headers.get("cookie") || "").split(";").map((part) => part.trim()).find((part) => part.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
      if (token) await db().prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await tokenHash(token)).run();
    }
    return json({ ok: true }, 200, { "Set-Cookie": cookie("", 0) });
  }

  const user = await sessionUser(request);
  if (!user) return json({ error: "Sessão expirada. Entre novamente." }, 401);
  if (action !== "entity") return json({ error: "Ação inválida." }, 400);

  const name = normalizeEntity(body.entity);
  const rows = await getRows(name);
  const args = body.args || {};
  let result;

  if (body.method === "list" || body.method === "filter") {
    result = [...rows];
    if (body.method === "filter") {
      result = result.filter((row) => Object.entries(args.criteria || {}).every(([key, value]) =>
        value && typeof value === "object" && !Array.isArray(value)
          ? Object.entries(value).every(([operator, expected]) => operator === "$gte" ? row[key] >= expected : operator === "$lte" ? row[key] <= expected : row[key] === expected)
          : row[key] === value
      ));
    }
    if (args.sort) {
      const key = String(args.sort).replace(/^-/, "");
      const direction = String(args.sort).startsWith("-") ? -1 : 1;
      result.sort((a, b) => String(a[key] ?? "").localeCompare(String(b[key] ?? "")) * direction);
    }
    if (args.limit) result = result.slice(0, Math.max(0, Math.min(Number(args.limit) || 0, 1000)));
  } else if (body.method === "get") {
    result = rows.find((row) => row.id === args.id) || null;
  } else if (body.method === "create") {
    const record = { ...args.data, id: args.data?.id || crypto.randomUUID(), created_date: new Date().toISOString() };
    if (name === "User") {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const password = String(args.data?.password || "");
      if (password.length < 6) return json({ error: "A senha deve ter pelo menos 6 caracteres." }, 400);
      await db().prepare("INSERT INTO users (id, username, salt, password_hash, full_name, role, team_access, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(record.id, String(record.username || "").toLowerCase(), toHex(salt), await passwordHash(password, salt), record.full_name || "", record.role || "user", record.team_access ? 1 : 0, Date.now()).run();
      result = safeUser(record);
    } else {
      await saveRecord(name, record);
      result = record;
    }
  } else if (body.method === "update") {
    const current = rows.find((row) => row.id === args.id);
    if (!current) return json({ error: "Registro não encontrado." }, 404);
    const updated = { ...current, ...args.data, updated_date: new Date().toISOString() };
    if (name === "User") {
      await db().prepare("UPDATE users SET full_name = ?, role = ?, team_access = ? WHERE id = ?")
        .bind(updated.full_name || "", updated.role || "user", updated.team_access ? 1 : 0, args.id).run();
      result = safeUser(updated);
      await saveRecord(name, result);
    } else {
      await saveRecord(name, updated);
      result = updated;
    }
  } else if (body.method === "delete" || body.method === "deleteMany") {
    const targets = body.method === "delete" ? rows.filter((row) => row.id === args.id) : rows.filter((row) => Object.entries(args.criteria || {}).every(([key, value]) => row[key] === value));
    if (name === "User") {
      for (const target of targets) await db().prepare("DELETE FROM users WHERE id = ?").bind(target.id).run();
    }
    for (const target of targets) await db().prepare("DELETE FROM entity_records WHERE entity = ? AND id = ?").bind(name, target.id).run();
    result = true;
  } else if (body.method === "bulkCreate") {
    const created = (args.items || []).slice(0, 500).map((item) => ({ ...item, id: item.id || crypto.randomUUID(), created_date: new Date().toISOString() }));
    for (let i = 0; i < created.length; i += 80) {
      await db().batch(created.slice(i, i + 80).map((record) => db().prepare("INSERT INTO entity_records (entity, id, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?)")
        .bind(name, record.id, JSON.stringify(record), Date.now(), Date.now())));
    }
    result = created;
  } else {
    return json({ error: "Operação inválida." }, 400);
  }
  return json({ result });
}

export const Route = createFileRoute("/api/storage")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try { return json({ user: safeUser(await sessionUser(request)) }); }
        catch (error) { console.error("OBECO D1 session:", error); return json({ error: "Falha ao consultar sessão." }, 500); }
      },
      POST: async ({ request }) => {
        try {
          const origin = request.headers.get("origin");
          if (origin && new URL(origin).origin !== new URL(request.url).origin) return json({ error: "Origem não permitida." }, 403);
          return await handlePost(request);
        } catch (error) {
          console.error("OBECO D1 storage:", error);
          return json({ error: error.message || "Não foi possível salvar os dados." }, 500);
        }
      },
    },
  },
});
