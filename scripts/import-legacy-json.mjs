import { readFileSync, writeFileSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";

const input = process.argv[2];
if (!input) {
  console.error("Uso: node scripts/import-legacy-json.mjs ./data.json");
  process.exit(1);
}
const source = JSON.parse(readFileSync(resolve(input), "utf8"));
const quote = (value) => "'" + String(value ?? "").replace(/'/g, "''") + "'";
const statements = [];
const users = Array.isArray(source.users) ? source.users : [];
for (const user of users) {
  if (!user?.id || !user?.username || !user?.salt || !user?.password_hash) continue;
  statements.push(`INSERT OR IGNORE INTO users (id, username, salt, password_hash, full_name, role, team_access, created_at) VALUES (${quote(user.id)}, ${quote(String(user.username).toLowerCase())}, ${quote(user.salt)}, ${quote(user.password_hash)}, ${quote(user.full_name)}, ${quote(user.role || "user")}, ${user.team_access ? 1 : 0}, ${Date.now()});`);
}
const entities = source.entities && typeof source.entities === "object" ? source.entities : {};
for (const [name, rows] of Object.entries(entities)) {
  if (!/^[A-Za-z][A-Za-z0-9_]{0,50}$/.test(name) || !Array.isArray(rows)) continue;
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const id = row.id || crypto.randomUUID();
    const data = JSON.stringify({ ...row, id });
    statements.push(`INSERT OR IGNORE INTO entity_records (entity, id, data, created_at, updated_at) VALUES (${quote(name)}, ${quote(id)}, ${quote(data)}, ${Date.now()}, ${Date.now()});`);
  }
}
for (const user of users) {
  if (!user?.id) continue;
  const safe = { id: user.id, username: user.username, full_name: user.full_name || "", role: user.role || "user", team_access: user.team_access === true };
  statements.push(`INSERT OR IGNORE INTO entity_records (entity, id, data, created_at, updated_at) VALUES ('User', ${quote(user.id)}, ${quote(JSON.stringify(safe))}, ${Date.now()}, ${Date.now()});`);
}
if (!statements.length) {
  console.error("Nenhum registro válido encontrado no arquivo.");
  process.exit(1);
}
const sqlFile = resolve(".legacy-import.generated.sql");
writeFileSync(sqlFile, statements.join("\n") + "\n");
const result = spawnSync("npx", ["wrangler", "d1", "execute", "o-beco-eventos", "--remote", "--file", sqlFile], { stdio: "inherit", shell: process.platform === "win32" });
rmSync(sqlFile, { force: true });
if (result.status !== 0) process.exit(result.status || 1);
console.log(`Importação concluída: ${users.length} contas e ${Object.values(entities).reduce((n, rows) => n + (Array.isArray(rows) ? rows.length : 0), 0)} registros de entidades verificados. Registros com IDs já existentes foram preservados.`);
