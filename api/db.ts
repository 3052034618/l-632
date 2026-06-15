import { Low } from 'lowdb';
import { JSONFile } from 'lowdb/node';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataDir = path.join(__dirname, '..', 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'db.json');

interface DB {
  users: any[];
  ingredients: any[];
  recipes: any[];
  recipe_ingredients: any[];
  diet_records: any[];
  favorites: any[];
  counters: { users: number; ingredients: number; recipes: number; recipe_ingredients: number; diet_records: number; favorites: number };
}

const defaultData: DB = {
  users: [], ingredients: [], recipes: [], recipe_ingredients: [],
  diet_records: [], favorites: [],
  counters: { users: 0, ingredients: 0, recipes: 0, recipe_ingredients: 0, diet_records: 0, favorites: 0 }
};

export const adapter = new JSONFile<DB>(dbPath);
export const db: Low<DB> = new Low(adapter, defaultData);
await db.read();
if (!db.data || !db.data.counters) { db.data = defaultData; await db.write(); }

export function nextId(name: keyof DB['counters']): number {
  db.data!.counters[name] += 1;
  db.write();
  return db.data!.counters[name];
}

export function all<T = any>(table: keyof DB): T[] {
  return (db.data![table] as any) ?? [];
}

export function findById<T = any>(table: keyof DB, id: number): T | undefined {
  return (db.data![table] as any[]).find((r: any) => r.id === id);
}

export function findMany<T = any>(table: keyof DB, predicate: (r: any) => boolean): T[] {
  return (db.data![table] as any[]).filter(predicate);
}

export function findOne<T = any>(table: keyof DB, predicate: (r: any) => boolean): T | undefined {
  return (db.data![table] as any[]).find(predicate);
}

export function insertRow(table: keyof DB, row: any): any {
  row.id = row.id ?? nextId(table as any);
  row.created_at = row.created_at ?? new Date().toLocaleString('zh-CN', { hour12: false }).replace(/\//g, '-');
  (db.data![table] as any[]).push(row);
  db.write();
  return row;
}

export function updateRow(table: keyof DB, id: number, updates: any): boolean {
  const idx = (db.data![table] as any[]).findIndex((r: any) => r.id === id);
  if (idx === -1) return false;
  (db.data![table] as any)[idx] = { ...(db.data![table] as any)[idx], ...updates };
  db.write();
  return true;
}

export function deleteRow(table: keyof DB, predicate: (r: any) => boolean): number {
  const before = (db.data![table] as any[]).length;
  (db.data as any)[table] = (db.data![table] as any[]).filter((r: any) => !predicate(r));
  db.write();
  return before - (db.data![table] as any[]).length;
}

export function deleteById(table: keyof DB, id: number): boolean {
  return deleteRow(table, (r: any) => r.id === id) > 0;
}

export async function initDatabase() {
  await db.read();
  if (!db.data || !db.data.counters) {
    db.data = defaultData;
    await db.write();
  }
}
