import 'dotenv/config';
import { isIP } from 'net';
export function trustedProxyCidrs(raw=process.env.TRUST_PROXY_CIDRS):string[] {
 if(!raw)return [];
 return raw.split(',').map(v=>{const cidr=v.trim();const [ip,bits,...extra]=cidr.split('/');const family=isIP(ip);if(extra.length||!family||(bits!==undefined&&(!/^\d+$/.test(bits)||Number(bits)>(family===4?32:128))))throw new Error('Invalid TRUST_PROXY_CIDRS');return cidr;});
}

export function validateConfig(): void {
  trustedProxyCidrs();
  for (const key of ['DB_HOST','DB_USER','DB_NAME','JWT_SECRET','REFRESH_SECRET']) if (!process.env[key]) throw new Error(`${key} is required`);
  if (process.env.DB_PASSWORD === undefined || (!process.env.DB_PASSWORD && (process.env.NODE_ENV === 'production' || !['127.0.0.1','localhost','::1'].includes(process.env.DB_HOST || '')))) throw new Error('DB_PASSWORD is required outside local development');
  for (const key of ['JWT_SECRET','REFRESH_SECRET']) if (process.env[key]!.length < 32) throw new Error(`${key} must contain at least 32 characters`);
  if (process.env.NODE_ENV === 'production' && ['JWT_SECRET','REFRESH_SECRET'].some(key=>/^replace[-_]/i.test(process.env[key]!))) throw new Error('Replace example token secrets');
  if (process.env.JWT_SECRET === process.env.REFRESH_SECRET) throw new Error('Token secrets must differ');
  const port = Number(process.env.PORT ?? 3001); if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
}
