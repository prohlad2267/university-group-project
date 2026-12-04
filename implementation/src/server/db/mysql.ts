import { db } from './connection.js';

/**
 * Direct MySQL database helpers for raw SQL execution and query building.
 * Uses mysql2 connection pool when remote credentials are provided,
 * and the local MySQL engine for offline/sandbox operation.
 */

export const mysqlDb = db;

export async function query<T = any>(sql: string, params: any[] = []): Promise<[T[], any]> {
  return db.query<T>(sql, params);
}

export async function execute<T = any>(sql: string, params: any[] = []): Promise<[T[], any]> {
  return db.query<T>(sql, params);
}

export default db;
