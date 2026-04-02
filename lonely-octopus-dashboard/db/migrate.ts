import Database from "better-sqlite3";
import path from "path";
import fs from "fs";
import bcrypt from "bcryptjs";

const DB_PATH = process.env.DATABASE_PATH || path.join(process.cwd(), "data", "octopus.db");
const SCHEMA_PATH = path.join(__dirname, "schema.sql");

const dataDir = path.dirname(DB_PATH);
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const db = new Database(DB_PATH);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

const schema = fs.readFileSync(SCHEMA_PATH, "utf-8");

// Strip line comments, then split by semicolon
const stripped = schema
  .split("\n")
  .map((line) => line.replace(/--.*$/, ""))  // remove inline comments
  .join("\n");

const statements = stripped
  .split(";")
  .map((s) => s.trim())
  .filter((s) => s.length > 0 && !s.toUpperCase().startsWith("PRAGMA"));

db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.transaction(() => {
  for (const stmt of statements) {
    try {
      db.prepare(stmt).run();
    } catch (e) {
      // Skip already-exists errors for indexes
      const msg = (e as Error).message;
      if (!msg.includes("already exists")) {
        console.error("Migration error on statement:", stmt);
        throw e;
      }
    }
  }
})();

// Create default admin user if no users exist
const userCount = (db.prepare("SELECT COUNT(*) as count FROM users").get() as { count: number }).count;
if (userCount === 0) {
  const defaultPassword = process.env.DEFAULT_ADMIN_PASSWORD || "admin123";
  const hash = bcrypt.hashSync(defaultPassword, 10);
  db.prepare("INSERT INTO users (username, password_hash) VALUES (?, ?)").run("admin", hash);
  console.log(`✓ Created default admin user (password: ${defaultPassword})`);
  console.log("  ⚠ Change this password immediately in production!");
}

console.log("✓ Database migration complete:", DB_PATH);
db.close();
