import { createFileRoute } from "@tanstack/react-router";
import { get, put } from "@vercel/blob";

// Force the private store connected to this Vercel project. The project has
// more than one Blob store connected, so relying on the default token can
// silently select a different store.
function blobOptions() {
  const storeId = process.env.BLOB_STORE_ID;
  if (!storeId) {
    throw new Error("BLOB_STORE_ID não está configurado. Reconecte o armazenamento privado do Vercel Blob ao projeto.");
  }

  // On Vercel, @vercel/blob resolves the short-lived OIDC credential from
  // the runtime request context. It is intentionally not exposed as a
  // regular process.env variable, so do not read or pass it manually.
  return { access: "private", storeId };
}

const DATA_PATH = "obeco-eventos/data.json";
const COOKIE = "obeco_session";
const SESSION_SECONDS = 60 * 60 * 24 * 14;
const emptyDb = () => ({ users: [], entities: {} });
const json = (data, status = 200, headers = {}) => Response.json(data, { status, headers });

function safeUser(user) {
  if (!user) return null;
  const { id, username, full_name, role, team_access } = user;
  return { id, username, full_name, role, team_access: team_access === true };
}

function encodeText(value) {
  return btoa(String.fromCharCode(...new TextEncoder().encode(value)))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function encodeBytes(bytes) {
  return btoa(String.fromCharCode(...bytes))
    .replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function decodeText(value) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return new TextDecoder().decode(Uint8Array.from(atob(padded), (char) => char.charCodeAt(0)));
}

async function hmacKey() {
  const secret = process.env.BLOB_READ_WRITE_TOKEN;
  if (!secret) throw new Error("BLOB_READ_WRITE_TOKEN não está configurado.");
  return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

async function createSession(userId) {
  const payload = encodeText(JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + SESSION_SECONDS }));
  const signature = await crypto.subtle.sign("HMAC", await hmacKey(), new TextEncoder().encode(payload));
  return payload + "." + encodeBytes(new Uint8Array(signature));
}

async function sessionUser(request, db) {
  const cookie = request.headers.get("cookie") || "";
  const token = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!token) return null;
  try {
    const [payload, signature] = token.split(".");
    if (!payload || !signature) return null;
    const normalized = signature.replace(/-/g, "+").replace(/_/g, "/");
    const signatureText = atob(normalized + "=".repeat((4 - normalized.length % 4) % 4));
    const signatureBytes = Uint8Array.from(signatureText, (char) => char.charCodeAt(0));
    const valid = await crypto.subtle.verify("HMAC", await hmacKey(), signatureBytes, new TextEncoder().encode(payload));
    if (!valid) return null;
    const session = JSON.parse(decodeText(payload));
    if (session.exp < Math.floor(Date.now() / 1000)) return null;
    return db.users.find((user) => user.id === session.sub) || null;
  } catch {
    return null;
  }
}

function sessionCookie(value, maxAge = SESSION_SECONDS) {
  return COOKIE + "=" + value + "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=" + maxAge;
}

async function readDatabase() {
  const result = await get(DATA_PATH, { ...blobOptions(), useCache: false });
  if (!result || result.statusCode === 404) return emptyDb();
  if (result.statusCode !== 200 || !result.stream) {
    throw new Error("Não foi possível ler o arquivo de dados do Vercel Blob.");
  }
  const parsed = JSON.parse(await new Response(result.stream).text());
  return {
    users: Array.isArray(parsed.users) ? parsed.users : [],
    entities: parsed.entities && typeof parsed.entities === "object" ? parsed.entities : {},
  };
}

async function writeDatabase(db) {
  await put(DATA_PATH, JSON.stringify(db), {
    ...blobOptions(),
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json; charset=utf-8",
  });
}

async function passwordMatches(password, user) {
  if (!user?.salt || !user?.password_hash) return false;
  const salt = Uint8Array.from(user.salt.match(/.{1,2}/g).map((part) => parseInt(part, 16)));
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, key, 256);
  const hash = Array.from(new Uint8Array(bits)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return hash === user.password_hash;
}

async function importLegacyUser(db, snapshot, username, password) {
  if (!snapshot || !Array.isArray(snapshot.users) || !snapshot.users.length) return false;

  const legacyUser = snapshot.users.find(
    (user) => String(user.username || "").trim().toLowerCase() === username,
  );
  if (!legacyUser || !(await passwordMatches(password, legacyUser))) return false;

  const alreadyExists = db.users.some(
    (user) => String(user.username || "").trim().toLowerCase() === username,
  );
  if (alreadyExists) return false;

  // Merge the authenticated legacy account without overwriting records already in Blob.
  // This allows each old profile to migrate on its first successful login, even when
  // another profile has already initialized the remote database.
  db.users = [...db.users, legacyUser];

  const legacyEntities =
    snapshot.entities && typeof snapshot.entities === "object" ? snapshot.entities : {};
  for (const [name, legacyRows] of Object.entries(legacyEntities)) {
    if (!Array.isArray(legacyRows)) continue;
    const currentRows = Array.isArray(db.entities[name]) ? db.entities[name] : [];
    const currentIds = new Set(currentRows.map((row) => row?.id).filter(Boolean));
    db.entities[name] = [
      ...currentRows,
      ...legacyRows.filter((row) => !row?.id || !currentIds.has(row.id)),
    ];
  }

  const userRows = Array.isArray(db.entities.User) ? db.entities.User : [];
  if (!userRows.some((row) => row.id === legacyUser.id)) {
    db.entities.User = [...userRows, safeUser(legacyUser)];
  }
  return true;
}

function normalizeEntity(name) {
  if (!/^[A-Za-z][A-Za-z0-9_]{0,50}$/.test(name || "")) throw new Error("Tipo de registro inválido.");
  return name;
}

async function handlePost(request) {
  const body = await request.json();
  const db = await readDatabase();
  const action = body?.action;

  if (action === "login") {
    const username = String(body.username || "").trim().toLowerCase();
    const imported = await importLegacyUser(db, body.legacy, username, String(body.password || ""));
    const user = db.users.find((item) => String(item.username || "").trim().toLowerCase() === username);
    if (!user || !(await passwordMatches(String(body.password || ""), user))) {
      return json({ error: "Usuário ou senha inválidos." }, 401);
    }
    if (imported) await writeDatabase(db);
    const token = await createSession(user.id);
    return json({ user: safeUser(user) }, 200, { "Set-Cookie": sessionCookie(token) });
  }

  if (action === "register") {
    const username = String(body.username || "").trim().toLowerCase();
    const password = String(body.password || "");
    const fullName = String(body.full_name || username).trim().slice(0, 100);
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) return json({ error: "Usuário deve ter 3 a 30 caracteres (letras, números, ponto, _ ou -)." }, 400);
    if (password.length < 6 || password.length > 128) return json({ error: "A senha deve ter entre 6 e 128 caracteres." }, 400);
    if (db.users.some((user) => user.username === username)) return json({ error: "Este usuário já existe." }, 409);
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const saltHex = Array.from(salt).map((byte) => byte.toString(16).padStart(2, "0")).join("");
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
    const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, key, 256);
    const passwordHash = Array.from(new Uint8Array(bits)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
    const user = { id: crypto.randomUUID(), username, salt: saltHex, password_hash: passwordHash, full_name: fullName, role: db.users.length ? "user" : "admin", team_access: false };
    db.users.push(user);
    db.entities.User = [...(db.entities.User || []).filter((item) => item.id !== user.id), safeUser(user)];
    await writeDatabase(db);
    const token = await createSession(user.id);
    return json({ user: safeUser(user) }, 201, { "Set-Cookie": sessionCookie(token) });
  }

  if (action === "logout") return json({ ok: true }, 200, { "Set-Cookie": sessionCookie("", 0) });

  const user = await sessionUser(request, db);
  if (!user) return json({ error: "Sessão expirada. Entre novamente." }, 401);

  if (action !== "entity") return json({ error: "Ação inválida." }, 400);
  const name = normalizeEntity(body.entity);
  const rows = db.entities[name] || [];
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
    db.entities[name] = [...rows, record];
    if (name === "User") db.users.push(record);
    await writeDatabase(db);
    result = record;
  } else if (body.method === "update") {
    const index = rows.findIndex((row) => row.id === args.id);
    if (index < 0) return json({ error: "Registro não encontrado." }, 404);
    const updated = { ...rows[index], ...args.data, updated_date: new Date().toISOString() };
    db.entities[name] = rows.map((row, i) => i === index ? updated : row);
    if (name === "User") db.users = db.users.map((row) => row.id === args.id ? { ...row, ...args.data } : row);
    await writeDatabase(db);
    result = updated;
  } else if (body.method === "delete") {
    db.entities[name] = rows.filter((row) => row.id !== args.id);
    if (name === "User") db.users = db.users.filter((row) => row.id !== args.id);
    await writeDatabase(db);
    result = true;
  } else if (body.method === "deleteMany") {
    const criteria = args.criteria || {};
    db.entities[name] = rows.filter((row) => !Object.entries(criteria).every(([key, value]) => row[key] === value));
    await writeDatabase(db);
    result = true;
  } else if (body.method === "bulkCreate") {
    const created = (args.items || []).slice(0, 500).map((item) => ({ ...item, id: item.id || crypto.randomUUID(), created_date: new Date().toISOString() }));
    db.entities[name] = [...rows, ...created];
    await writeDatabase(db);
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
        try {
          const db = await readDatabase();
          return json({ user: safeUser(await sessionUser(request, db)) });
        } catch (error) {
          return json({ error: error.message || "Falha ao consultar sessão." }, 500);
        }
      },
      POST: async ({ request }) => {
        try {
          const origin = request.headers.get("origin");
          if (origin && new URL(origin).origin !== new URL(request.url).origin) return json({ error: "Origem não permitida." }, 403);
          return await handlePost(request);
        } catch (error) {
          console.error("OBECO Blob storage:", error);
          return json({ error: error.message || "Não foi possível salvar os dados." }, 500);
        }
      },
    },
  },
});
