import db from "../index";
import type { User } from "@/types/db";

export const getUserByUsername = (username: string): User | undefined => {
  return db.prepare("SELECT * FROM users WHERE username = ?").get(username) as User | undefined;
};

export const updateLastLogin = db.prepare<[string]>(`
  UPDATE users SET last_login = datetime('now') WHERE username = ?
`);
