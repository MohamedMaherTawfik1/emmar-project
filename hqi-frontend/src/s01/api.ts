import { arabicError } from './i18n';
export type Principal = { id:string; name:string; email:string; roleId:string; departmentId:string|null; departmentName?:string|null; globalScope:boolean; hotelIds:string[]; permissions:string[]; mustChange:boolean };
export type Named = { id:string; name:string; active:boolean };
export type Role = { id:string; name:string; permissions:string[] };
export type User = { id:string; email:string; name:string; roleId:string; departmentId:string|null; hotelIds:string[]; active:boolean; globalScope:boolean; mustChange:boolean };
export type Tokens = { accessToken:string; refreshToken:string; tokenType:string; expiresIn:number };
export type UserInput = { email:string; name:string; password:string; roleId:string; departmentId?:string; hotelIds:string[]; globalScope:boolean };
type Envelope<T> = {data:T;meta?:{page:number;total:number}};
export class ApiError extends Error { constructor(public status:number,message:string) {super(message);} }
const storageKey='hqi-s01-session';
/** Memory mode avoids persisting bearer credentials across reloads. */
export function createSessionStore(mode:string|undefined):Storage {
 if(mode && mode!=='memory' && mode!=='session')throw new Error('Invalid VITE_SESSION_PERSISTENCE');
 if(mode!=='memory')return sessionStorage;
 const values=new Map<string,string>();
 return {get length(){return values.size;},clear(){values.clear();},getItem(k){return values.get(k)??null;},key(i){return [...values.keys()][i]??null;},removeItem(k){values.delete(k);},setItem(k,v){values.set(k,v);}};
}
export class ApiClient {
 private tokens:Tokens|null=null;
 private refreshing:Promise<void>|null=null;
 private generation=0;
 constructor(private base='/api/v1',private store:Storage=createSessionStore(import.meta.env.VITE_SESSION_PERSISTENCE),private fetcher:typeof fetch=globalThis.fetch.bind(globalThis)) {try {const raw=this.store.getItem(storageKey); if(raw) {const t=JSON.parse(raw); if(typeof t.accessToken==='string' && typeof t.refreshToken==='string') this.tokens=t;}} catch {this.tokens=null;} }
 hasSession(){return !!this.tokens;}
 private persist(tokens:Tokens){this.tokens=tokens;this.store.setItem(storageKey,JSON.stringify(tokens));}
 clear(){this.generation++;this.tokens=null;this.store.removeItem(storageKey);}
 private async responseError(res:Response):Promise<ApiError> {let message='تعذّر إكمال الطلب';try {const json=await res.json(); const m=json?.error?.message || json?.message; if(typeof m==='string')message=arabicError(m);else if(Array.isArray(m))message=m.map(x=>arabicError(String(x))).join('، ');}catch {} return new ApiError(res.status,message);}
 private async refresh() {if(!this.tokens)throw new ApiError(401,'انتهت الجلسة'); if(!this.refreshing) {const token=this.tokens.refreshToken, generation=this.generation;this.refreshing=(async()=>{const res=await this.fetcher(this.base+'/auth/refresh',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({refreshToken:token}),cache:'no-store'});if(!res.ok){if(res.status===401 && this.generation===generation)this.clear();throw await this.responseError(res);}const result=await res.json() as Envelope<Tokens>;if(this.generation!==generation)throw new ApiError(401,'انتهت الجلسة');this.persist(result.data);})().finally(()=>{this.refreshing=null;});}return this.refreshing;}
 private async send(path:string,options:RequestInit={},authenticated=true,retry=true):Promise<Response> {const headers=new Headers(options.headers);const sentToken=this.tokens?.accessToken;if(authenticated && sentToken)headers.set('Authorization','Bearer '+sentToken);if(options.body && !(options.body instanceof FormData))headers.set('Content-Type','application/json');const res=await this.fetcher(this.base+path,{...options,headers,cache:'no-store'});if(res.status===401 && authenticated && retry && this.tokens){if(sentToken===this.tokens.accessToken)await this.refresh();return this.send(path,options,authenticated,false);}if(!res.ok){if(res.status===401 && authenticated && !retry)this.clear();throw await this.responseError(res);}return res;}
 async json<T>(path:string,method='GET',body?:unknown):Promise<Envelope<T>> {const res=await this.send(path,{method,body:body===undefined?undefined:JSON.stringify(body)});return res.json();}
 async publicJson<T>(path:string,method='GET',body?:unknown):Promise<Envelope<T>> {const res=await this.send(path,{method,body:body===undefined?undefined:JSON.stringify(body)},false);return res.json();}
 async login(email:string,password:string){const generation=++this.generation;const res=await this.send('/auth/login',{method:'POST',body:JSON.stringify({email,password})},false);const data=(await res.json() as Envelope<Tokens>).data;if(generation!==this.generation)throw new ApiError(401,'انتهت الجلسة');this.persist(data);}
 async me(){return (await this.json<Principal>('/auth/me')).data;}
 async logout(){try {if(this.tokens)await this.json('/auth/logout','POST');} finally {this.clear();}}
 async changePassword(currentPassword:string,newPassword:string){await this.json('/auth/password','POST',{currentPassword,newPassword});this.clear();}
 async upload(file:File,hotelId:string,departmentId?:string){const body=new FormData();body.set('file',file);body.set('hotelId',hotelId);if(departmentId)body.set('departmentId',departmentId);return (await (await this.send('/files',{method:'POST',body})).json() as Envelope<{id:string;mime:string;sizeBytes:number}>).data;}
 async uploadSopEvidence(auditId:string,file:File){const body=new FormData();body.set('file',file);return (await (await this.send('/sop-audits/'+encodeURIComponent(auditId)+'/evidence',{method:'POST',body})).json() as Envelope<{id:string;mime:string;sizeBytes:number}>).data;}
 async downloadSopEvidence(auditId:string,fileId:string){return (await this.send('/sop-audits/'+encodeURIComponent(auditId)+'/evidence/'+encodeURIComponent(fileId))).blob();}
 async uploadTrainingEvidence(planId:string,file:File){const body=new FormData();body.set('file',file);return (await (await this.send('/training-reports/plans/'+encodeURIComponent(planId)+'/evidence',{method:'POST',body})).json() as Envelope<{id:string;mime:string;sizeBytes:number}>).data;}
 async downloadTrainingEvidence(reportId:string,fileId:string){return (await this.send('/training-reports/'+encodeURIComponent(reportId)+'/evidence/'+encodeURIComponent(fileId))).blob();}
 async downloadCapaEvidence(actionId:string,fileId:string){const response=await this.send('/capa/'+encodeURIComponent(actionId)+'/files/'+encodeURIComponent(fileId));return response.blob();}
 async reportWord(query:string){return (await this.send('/reports/word?'+query)).blob();}
 async reportSpreadsheet(query:string){return (await this.send('/reports/export?'+query)).blob();}
 async reviewTemplate(){return (await this.send('/review-import/template')).blob();}
 async reviewImportPreview<T>(hotelId:string,file:File){const body=new FormData();body.set('hotelId',hotelId);body.set('file',file);return (await (await this.send('/review-import/preview',{method:'POST',body})).json() as Envelope<T>).data;}
 async download(id:string){const response=await this.send('/files/'+encodeURIComponent(id));return response.blob();}
}
