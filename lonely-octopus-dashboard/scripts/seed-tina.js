const Database = require("better-sqlite3");
const path = require("path");

const db = new Database(path.join(__dirname, "..", "data", "octopus.db"));
db.pragma("foreign_keys = ON");

const existing = db.prepare("SELECT id FROM sources WHERE label = 'Tina Huang YouTube'").get();

if (!existing) {
  const result = db.prepare(
    "INSERT INTO sources (type, label, external_id, config) VALUES ('youtube', 'Tina Huang YouTube', '@TinaHuang1', '{}')"
  ).run();
  console.log("Created Tina Huang YouTube source, ID:", result.lastInsertRowid);
} else {
  console.log("Source already exists, ID:", existing.id);
}

const sources = db.prepare("SELECT id, type, label, external_id, status FROM sources").all();
console.log("\nAll sources:");
sources.forEach((s) => console.log(`  [${s.id}] ${s.type} - ${s.label} (${s.external_id}) - ${s.status}`));

db.close();
