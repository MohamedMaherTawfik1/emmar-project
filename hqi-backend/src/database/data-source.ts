import 'reflect-metadata';
import 'dotenv/config';
import { DataSource, DataSourceOptions } from 'typeorm';
import { entities } from './entity-registry';
import { readFileSync } from 'fs';

export function databaseOptions(): DataSourceOptions {
  const required = (key: string) => { const v = process.env[key]; if (!v) throw new Error(`${key} is required`); return v; };
  const host = required('DB_HOST');
  if (!['127.0.0.1','localhost','::1'].includes(host) && process.env.ALLOW_REMOTE_DB !== 'true') throw new Error('Remote DB requires ALLOW_REMOTE_DB=true');
  const password = process.env.DB_PASSWORD;
  if (password === undefined || (!password && (process.env.NODE_ENV === 'production' || !['127.0.0.1','localhost','::1'].includes(host)))) throw new Error('DB_PASSWORD is required outside local development');
  const port = Number(process.env.DB_PORT ?? 3306);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid DB_PORT');
  const remote=!['127.0.0.1','localhost','::1'].includes(host);
  const caPath=process.env.DB_SSL_CA_PATH;
  if(process.env.NODE_ENV==='production' && remote && !caPath) throw new Error('Remote production DB requires DB_SSL_CA_PATH');
  const ssl=caPath?{ca:readFileSync(caPath,'utf8'),rejectUnauthorized:true}:undefined;
  return { type:'mysql', host, port, username:required('DB_USER'), password, database:required('DB_NAME'), timezone:'Z', charset:'utf8mb4', synchronize:false, entities, migrations:[__dirname + '/migrations/*{.js,.ts}'], extra:{connectionLimit:10},ssl };
}
export async function initializeUtc(ds: DataSource): Promise<DataSource> {
  await ds.initialize();
  const pool = (ds.driver as any).pool;
  // mysql2 queues this statement before subsequent queries on every new connection.
  pool.on('connection', (connection: any) => connection.query("SET time_zone = '+00:00'"));
  await ds.query("SET time_zone = '+00:00'");
  return ds;
}
