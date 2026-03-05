import Database from "better-sqlite3";
import { env } from "../config/env.js";
import fs from "fs";
import path from "path";

// Asegurar que el directorio base exista
const dbDir = path.dirname(env.DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const db = new Database(env.DB_PATH);

// Configurar SQLite para un rendimiento óptimo
db.pragma("journal_mode = WAL");

// Inicializar tablas necesarias
function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      telegram_user_id INTEGER NOT NULL,
      role TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
    CREATE INDEX IF NOT EXISTS idx_messages_user_id ON messages(telegram_user_id);
  `);
}

initDb();

export interface MessageRecord {
  role: "system" | "user" | "assistant";
  content: string;
}

export const memory = {
  addMessage: (
    userId: number,
    role: "system" | "user" | "assistant",
    content: string,
  ) => {
    const stmt = db.prepare(
      "INSERT INTO messages (telegram_user_id, role, content) VALUES (?, ?, ?)",
    );
    stmt.run(userId, role, content);
  },

  getHistory: (userId: number, limit: number = 20): MessageRecord[] => {
    // Obtenemos los últimos mensajes y los ordenamos cronológicamente
    const stmt = db.prepare(`
      SELECT role, content 
      FROM messages 
      WHERE telegram_user_id = ? 
      ORDER BY id DESC 
      LIMIT ?
    `);

    const rows = stmt.all(userId, limit) as MessageRecord[];
    return rows.reverse();
  },

  clearHistory: (userId: number) => {
    const stmt = db.prepare("DELETE FROM messages WHERE telegram_user_id = ?");
    stmt.run(userId);
  },
};
