import 'dotenv/config';
export function validateConfig(): void {
  for (const key of ['DB_HOST','DB_USER','DB_NAME','JWT_SECRET','REFRESH_SECRET']) if (!process.env[key]) throw new Error(`${key} is required`);
  if (process.env.DB_PASSWORD === undefined || (!process.env.DB_PASSWORD && (process.env.NODE_ENV === 'production' || !['127.0.0.1','localhost','::1'].includes(process.env.DB_HOST || '')))) throw new Error('DB_PASSWORD is required outside local development');
  for (const key of ['JWT_SECRET','REFRESH_SECRET']) if (process.env[key]!.length < 32) throw new Error(`${key} must contain at least 32 characters`);
  if (process.env.JWT_SECRET === process.env.REFRESH_SECRET) throw new Error('Token secrets must differ');
  const port = Number(process.env.PORT ?? 3001); if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
}
