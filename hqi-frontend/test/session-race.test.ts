import { expect, it, vi } from 'vitest';
import { ApiClient } from '../src/s01/api';
it('does not restore a session when a pending login completes after logout',async()=>{
 let finish!:(r:Response)=>void;const store={getItem:()=>null,setItem:vi.fn(),removeItem:vi.fn()} as unknown as Storage;
 const fetcher=vi.fn(()=>new Promise<Response>(resolve=>finish=resolve));const api=new ApiClient('/api/v1',store,fetcher as typeof fetch);
 const pending=api.login('a@example.com','password');api.clear();finish(new Response(JSON.stringify({data:{accessToken:'a',refreshToken:'r'}}),{status:200}));
 await expect(pending).rejects.toThrow();expect(api.hasSession()).toBe(false);expect(store.setItem).not.toHaveBeenCalled();
});
import { createSessionStore } from '../src/s01/api';
it('memory session mode is not shared with a newly constructed store',()=>{
 const first=createSessionStore('memory'),second=createSessionStore('memory');first.setItem('hqi-s01-session','sensitive');expect(first.getItem('hqi-s01-session')).toBe('sensitive');expect(second.getItem('hqi-s01-session')).toBeNull();
});

it('rejects a misspelled persistence mode rather than storing credentials',()=>{expect(()=>createSessionStore('memroy')).toThrow('Invalid VITE_SESSION_PERSISTENCE');});
