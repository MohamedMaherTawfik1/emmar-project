import { describe,it,expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const html=readFileSync('index.html','utf8');
const script=html.match(/<script>\s*([\s\S]*?)<\/script>/)?.[1];
function initialTheme(saved:string|null,storageError=false){const attributes:Record<string,string>={};const root={setAttribute:(k:string,v:string)=>{attributes[k]=v;},lang:'ar',dir:'rtl'};runInNewContext(script!,{document:{documentElement:root},localStorage:{getItem:(k:string)=>{if(storageError)throw Error('blocked');return k==='qa-theme'?saved:null;}}});return attributes['data-theme'];}
describe('initial theme',()=>{it('defaults to light with no stored preference even when storage is unavailable',()=>{expect(initialTheme(null)).toBe('light');expect(initialTheme(null,true)).toBe('light');});it('honors manually stored theme',()=>{expect(initialTheme('dark')).toBe('dark');expect(initialTheme('light')).toBe('light');});it('ignores invalid stored values',()=>expect(initialTheme('system')).toBe('light'));});
