const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "..", "data", "octopus.db"));

const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' ORDER BY name").all();
console.log("Tables:", tables.map((t) => t.name).join(", "));

const user = db.prepare("SELECT username, created_at FROM users").get();
console.log("Admin user:", user.username, "| created:", user.created_at);

const sources = db.prepare("SELECT id, type, label, external_id, status FROM sources").all();
console.log("\nSources:");
sources.forEach((s) => console.log(`  [${s.id}] ${s.label} (${s.external_id}) - ${s.status}`));

db.close();
console.log("\nDatabase looks healthy!");
