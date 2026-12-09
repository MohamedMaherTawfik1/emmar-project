import { createHash } from 'node:crypto';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Restrict the API-mode static application without changing the legacy application's policy. */
function apiCsp(apiBase:string):Plugin {
 return {name:'hqi-api-csp',apply:'build',transformIndexHtml(html){
  const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).filter(Boolean);
  const hashes=scripts.map(s=>`'sha256-${createHash('sha256').update(s).digest('base64')}'`);
  let apiOrigin='';
  if(/^https?:\/\//i.test(apiBase)){const url=new URL(apiBase);if(!['https:','http:'].includes(url.protocol))throw new Error('Invalid API origin');apiOrigin=' '+url.origin;}
  const policy=["default-src 'self'",`script-src 'self' ${hashes.join(' ')}`,"object-src 'none'","base-uri 'self'","form-action 'self'",`connect-src 'self'${apiOrigin}`,"img-src 'self' data: blob:","media-src 'self' blob:","style-src 'self' 'unsafe-inline' https://fonts.googleapis.com","font-src 'self' https://fonts.gstatic.com","worker-src 'self' blob:"].join('; ');
  return html.replace('<head>',`<head>\n<meta http-equiv="Content-Security-Policy" content="${policy}">`);
 }};
}
export default defineConfig(({mode})=>{
 const env=loadEnv(mode,process.cwd(),'VITE_');
 return {
  plugins:[react(),...((env.VITE_APP_MODE||'api')==='api'?[apiCsp(env.VITE_API_BASE||'/api/v1')]:[])],
  server:{port:5173,proxy:{'/api':{target:'http://127.0.0.1:3001',changeOrigin:true}}},
  build:{target:'es2020',chunkSizeWarningLimit:4000},
 };
});
