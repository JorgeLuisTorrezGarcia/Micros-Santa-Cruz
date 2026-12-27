import { Pool } from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema.ts';

let poolInstance: Pool | null = null;
let dbInstance: NodePgDatabase<typeof schema> | null = null;

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

export function databaseConnectionOptions(connectionString: string) {
  if (!URL.canParse(connectionString)) throw new Error('DATABASE_URL no es válida.');
  const url = new URL(connectionString);
  if (!['postgres:', 'postgresql:'].includes(url.protocol)) throw new Error('DATABASE_URL debe usar PostgreSQL.');
  const disableTls = process.env.DATABASE_SSL === 'false';
  if (disableTls && (process.env.NODE_ENV === 'production' ||
      !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))) {
    throw new Error('DATABASE_SSL=false solo está disponible para desarrollo local.');
  }
  // pg merges SSL fields from the URL after the explicit options.
  for (const key of [...url.searchParams.keys()]) {
    if (/^(ssl|uselibpqcompat)/i.test(key)) url.searchParams.delete(key);
  }
  const ca = process.env.DATABASE_CA_CERT?.replace(/\\n/g, '\n');
  return {
    connectionString: url.toString(),
    ssl: disableTls ? false as const : { rejectUnauthorized: true, ...(ca ? { ca } : {}) },
  };
}

/**
 * Lazily initializes the PostgreSQL connection pool only when DATABASE_URL is configured.
 * Supports external managed Postgres providers (Supabase, Neon) with SSL enabled by default.
 */
export function getDb(): NodePgDatabase<typeof schema> | null {
  if (!isDatabaseConfigured()) {
    return null;
  }

  if (dbInstance) {
    return dbInstance;
  }

  const connectionString = process.env.DATABASE_URL!.trim();

  poolInstance = new Pool({
    ...databaseConnectionOptions(connectionString),
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  });

  poolInstance.on('error', (err) => {
    console.error('[PostgreSQL Pool] Unexpected idle client error:', err.message);
  });

  dbInstance = drizzle(poolInstance, { schema });
  return dbInstance;
}

export async function checkDatabaseHealth(): Promise<{
  configured: boolean;
  connected: boolean;
  latencyMs?: number;
}> {
  if (!isDatabaseConfigured()) {
    return {
      configured: false,
      connected: false,
    };
  }

  const db = getDb();
  if (!db || !poolInstance) {
    return {
      configured: false,
      connected: false,
    };
  }

  const start = Date.now();
  try {
    await poolInstance.query('SELECT 1');
    return {
      configured: true,
      connected: true,
      latencyMs: Date.now() - start,
    };
  } catch {
    return {
      configured: true,
      connected: false,
    };
  }
}
