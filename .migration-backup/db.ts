import { drizzle } from "drizzle-orm/node-postgres";
import { Pool, PoolClient } from "pg";
import * as schema from "@shared/schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const TRANSIENT_ERROR_CODES = [
  '57P01', // admin_shutdown
  '57P02', // crash_shutdown
  '57P03', // cannot_connect_now
  '53300', // too_many_connections
  '08006', // connection_failure
  '08003', // connection_does_not_exist
  '08001', // sqlclient_unable_to_establish_sqlconnection
  'ECONNRESET',
  'ECONNREFUSED',
  'ETIMEDOUT',
];

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000,
  allowExitOnIdle: false,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10000,
});

pool.on('error', (err: Error & { code?: string }, client: PoolClient) => {
  console.error('[DB Pool] Unexpected error on idle client:', err.message, 'code:', err.code);
});

pool.on('connect', () => {
  console.log('[DB Pool] New client connected');
});

async function testConnection(retries = 3, delay = 1000): Promise<boolean> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const client = await pool.connect();
      await client.query('SELECT 1');
      client.release();
      console.log('[DB Pool] Connection test successful');
      return true;
    } catch (error: any) {
      console.error(`[DB Pool] Connection attempt ${attempt}/${retries} failed:`, error.message);
      if (attempt < retries) {
        const backoff = delay * Math.pow(2, attempt - 1);
        console.log(`[DB Pool] Retrying in ${backoff}ms...`);
        await new Promise(resolve => setTimeout(resolve, backoff));
      }
    }
  }
  return false;
}

function isTransientError(error: any): boolean {
  if (!error) return false;
  const code = error.code || '';
  const message = error.message || '';
  return TRANSIENT_ERROR_CODES.includes(code) || 
         message.includes('connection') ||
         message.includes('terminating') ||
         message.includes('Connection terminated');
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  options: { retries?: number; delay?: number; operationName?: string } = {}
): Promise<T> {
  const { retries = 3, delay = 500, operationName = 'DB operation' } = options;
  
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      const isTransient = isTransientError(error);
      
      if (isTransient && attempt < retries) {
        const backoff = delay * Math.pow(2, attempt - 1);
        console.warn(`[DB Retry] ${operationName} failed (attempt ${attempt}/${retries}), code: ${error.code}, retrying in ${backoff}ms...`);
        await new Promise(resolve => setTimeout(resolve, backoff));
      } else {
        if (isTransient) {
          console.error(`[DB Retry] ${operationName} failed after ${retries} attempts:`, error.message);
        }
        throw error;
      }
    }
  }
  
  throw new Error(`${operationName} failed after ${retries} attempts`);
}

testConnection().catch(console.error);

export const db = drizzle(pool, { schema });
export { pool };
