import sqlite3 from "sqlite3";
import { open } from "sqlite";
import path from "node:path";

export async function openDb() {
  const dbFile = process.env.DB_FILE || path.resolve(process.cwd(), "data.sqlite");
  const db = await open({
    filename: dbFile,
    driver: sqlite3.Database,
  });

  // safer defaults
  await db.exec("PRAGMA foreign_keys = ON;");
  await db.exec("PRAGMA journal_mode = WAL;");
  return db;
}