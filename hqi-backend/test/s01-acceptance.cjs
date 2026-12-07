const assert = require('node:assert/strict');
const { randomBytes } = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const mysql = require('mysql2/promise');
require('dotenv').config({quiet:true});
const suffix=randomBytes(6).toString('hex'), dbName=`hqi_s01_acceptance_${suffix}`, restoreName=`hqi_s01_restore_${suffix}`;
const tempDir=fs.mkdtempSync(path.join(os.tmpdir(),'hqi-s01-')), backup=path.join(tempDir,'backup.sql');
const adminEmail=`acceptance-${suffix}@example.test`, adminPassword=`A!${randomBytes(16).toString('hex')}`, changedPassword=`B!${randomBytes(16).toString('hex')}`;
const env={...process.env,DB_NAME:dbName,SEED_ADMIN_EMAIL:adminEmail,SEED_ADMIN_PASSWORD:adminPassword,PORT:'3002',STORAGE_PATH:path.join(tempDir,'files'),CONFIRM_DISPOSABLE_DB:dbName};
let server, connection, madeDb=false, madeRestore=false;
function run(command,args,extra={}) {const r=spawnSync(command,args,{cwd:process.cwd(),env:{...env,...extra},encoding:'utf8',windowsHide:true});if(r.status!==0)throw Error(`${path.basename(command)} failed: ${(r.stderr||r.stdout||'').slice(-1500)}`);}
async function waitServer(){for(let i=0;i<100;i++){if(server.exitCode!==null)throw Error('Backend exited prematurely');try{const r=await fetch('http://127.0.0.1:3002/api/v1/health');if(r.ok)return;}catch{}await new Promise(r=>setTimeout(r,100));}throw Error('Backend startup timeout');}
async function start(){server=spawn(process.execPath,['dist/main.js'],{cwd:process.cwd(),env,stdio:'ignore',windowsHide:true});await waitServer();}
async function stop(){if(!server || server.exitCode!==null)return; await new Promise(resolve=>{server.once('exit',resolve);server.kill();});}
async function call(route,{method='GET',body,token,expected=200}={}){const headers={};if(token)headers.Authorization='Bearer '+token;if(body && !(body instanceof FormData))headers['Content-Type']='application/json';const response=await fetch('http://127.0.0.1:3002/api/v1'+route,{method,headers,body:body instanceof FormData?body:body===undefined?undefined:JSON.stringify(body)});if(response.status!==expected){const detail=await response.text();throw Error(`${method} ${route}: ${response.status}, expected ${expected}: ${detail.slice(0,300)}`);}if(response.headers.get('content-type')?.includes('application/json'))return (await response.json()).data;return response;}
(async()=>{
 try {
  connection=await mysql.createConnection({host:env.DB_HOST,port:Number(env.DB_PORT||3306),user:env.DB_USER,password:env.DB_PASSWORD});
  await connection.query(`CREATE DATABASE \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);madeDb=true;
  await connection.query(`CREATE DATABASE \`${restoreName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);madeRestore=true;
  run(process.execPath,['node_modules/typeorm/cli.js','migration:run','-d','dist/database/cli.js']);
  run(process.execPath,['dist/database/seeds/seed.js']);run(process.execPath,['dist/database/seeds/seed.js']);
  run(process.execPath,['test/mysql.integration.cjs']);
  await start();
  await call('/auth/login',{method:'POST',body:{email:adminEmail,password:'wrong'},expected:401});
  let auth=await call('/auth/login',{method:'POST',body:{email:adminEmail,password:adminPassword},expected:201});
  let me=await call('/auth/me',{token:auth.accessToken});assert.equal(me.mustChange,true);assert.equal(me.email,adminEmail);assert.ok(me.permissions.includes('users.write'));
  await call('/hotels',{token:auth.accessToken,expected:403});
  await call('/auth/password',{method:'POST',token:auth.accessToken,body:{currentPassword:adminPassword,newPassword:changedPassword},expected:201});
  await call('/auth/me',{token:auth.accessToken,expected:401});
  auth=await call('/auth/login',{method:'POST',body:{email:adminEmail,password:changedPassword},expected:201});
  const oldRefresh=auth.refreshToken;
  const rotated=await call('/auth/refresh',{method:'POST',body:{refreshToken:oldRefresh},expected:201});
  await call('/auth/refresh',{method:'POST',body:{refreshToken:oldRefresh},expected:401});
  await call('/auth/me',{token:rotated.accessToken,expected:401});
  auth=await call('/auth/login',{method:'POST',body:{email:adminEmail,password:changedPassword},expected:201});
  const admin=auth.accessToken;
  const roles=await call('/roles',{token:admin});assert.ok(roles.some(r=>r.id==='admin'));
  const hotel1=await call('/hotels',{method:'POST',token:admin,body:{name:'اختبار فندق أول'},expected:201});
  const hotel2=await call('/hotels',{method:'POST',token:admin,body:{name:'اختبار فندق ثان'},expected:201});
  const dept1=await call('/departments',{method:'POST',token:admin,body:{name:'قسم قبول أول'},expected:201});
  const dept2=await call('/departments',{method:'POST',token:admin,body:{name:'قسم قبول ثان'},expected:201});
  await call('/hotels/'+hotel1.id,{method:'PATCH',token:admin,body:{name:'اختبار فندق محدّث'}});
  await call('/departments/'+dept1.id,{method:'PATCH',token:admin,body:{name:'قسم قبول محدّث'}});
  await connection.query(`INSERT INTO \`${dbName}\`.roles (id,name) VALUES ('acceptance','Acceptance')`);
  for(const permission of ['self','hotels.read','departments.read','files.read','files.write','users.read'])await connection.execute(`INSERT INTO \`${dbName}\`.role_permissions (role_id,permission_id) VALUES ('acceptance',?)`,[permission]);
  async function makeUser(index,departmentId,hotelIds){const password=`U!${randomBytes(16).toString('hex')}`;const email=`member${index}-${suffix}@example.test`;const user=await call('/users',{method:'POST',token:admin,body:{name:`Member ${index}`,email,password,roleId:'acceptance',departmentId,hotelIds},expected:201});let session=await call('/auth/login',{method:'POST',body:{email,password},expected:201});const replacement=`N!${randomBytes(16).toString('hex')}`;await call('/auth/password',{method:'POST',token:session.accessToken,body:{currentPassword:password,newPassword:replacement},expected:201});session=await call('/auth/login',{method:'POST',body:{email,password:replacement},expected:201});return {user,session,email,password:replacement};}
  const a=await makeUser(1,dept1.id,[hotel1.id]);const b=await makeUser(2,dept2.id,[hotel1.id]);await stop();await start();const c=await makeUser(3,dept1.id,[hotel2.id]);
  const allUsers=await call('/users',{token:admin});assert.ok(allUsers.some(u=>u.id===a.user.id));const fetchedUser=await call('/users/'+a.user.id,{token:admin});assert.equal(fetchedUser.id,a.user.id);
  const list=await call('/hotels',{token:a.session.accessToken});assert.deepEqual(list.map(h=>h.id),[hotel1.id]);
  const depts=await call('/departments',{token:a.session.accessToken});assert.deepEqual(depts.map(d=>d.id),[dept1.id]);
  await call('/users/'+b.user.id,{token:a.session.accessToken,expected:404});
  await call('/users/'+c.user.id,{token:a.session.accessToken,expected:404});
  await call('/users',{method:'POST',token:a.session.accessToken,body:{},expected:403});
  const rejected=new FormData();rejected.set('hotelId',hotel2.id);rejected.set('file',new Blob([Buffer.from('bad')],{type:'image/png'}),'bad.png');await call('/files',{method:'POST',token:a.session.accessToken,body:rejected,expected:404});
  const wrongType=new FormData();wrongType.set('hotelId',hotel1.id);wrongType.set('file',new Blob([Buffer.from('not an image')],{type:'image/png'}),'bad.png');await call('/files',{method:'POST',token:a.session.accessToken,body:wrongType,expected:400});
  const oversized=new FormData();oversized.set('hotelId',hotel1.id);oversized.set('file',new Blob([Buffer.alloc(25*1024*1024+1)],{type:'image/png'}),'large.png');await call('/files',{method:'POST',token:a.session.accessToken,body:oversized,expected:413});
  const form=new FormData();form.set('hotelId',hotel1.id);form.set('departmentId',dept1.id);form.set('file',new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64')],{type:'image/png'}),'proof.png');
  const uploaded=await call('/files',{method:'POST',token:a.session.accessToken,body:form,expected:201});
  const file=await call('/files/'+uploaded.id,{token:a.session.accessToken});assert.equal(file.headers.get('content-type'),'image/png');assert.ok((await file.arrayBuffer()).byteLength>0);
  await call('/files/'+uploaded.id,{token:b.session.accessToken,expected:404});await call('/files/'+uploaded.id,{token:c.session.accessToken,expected:404});
  const audits=await call('/audit-log',{token:admin});assert.ok(audits.some(x=>x.action==='file.create'));await call('/audit-log',{token:a.session.accessToken,expected:403});
  await call('/users/'+c.user.id+'/reset-password',{method:'POST',token:admin,body:{password:`R!${randomBytes(16).toString('hex')}`},expected:201});await call('/auth/me',{token:c.session.accessToken,expected:401});
  await call('/users/'+a.user.id,{method:'PATCH',token:admin,body:{name:'Updated acceptance user'}});await call('/auth/me',{token:a.session.accessToken,expected:401});
  const expiring=await call('/auth/login',{method:'POST',body:{email:a.email,password:a.password},expected:201});const sid=JSON.parse(Buffer.from(expiring.accessToken.split('.')[1],'base64url').toString()).sid;await connection.execute(`UPDATE \`${dbName}\`.sessions SET expires_at=DATE_SUB(UTC_TIMESTAMP(),INTERVAL 1 MINUTE) WHERE id=?`,[sid]);await call('/auth/me',{token:expiring.accessToken,expected:401});await call('/auth/refresh',{method:'POST',body:{refreshToken:expiring.refreshToken},expected:401});
  const root=await fetch('http://127.0.0.1:3002/api/docs-json');assert.equal(root.status,200);const doc=await root.json();for(const route of ['/api/v1/auth/login','/api/v1/users','/api/v1/files','/api/v1/audit-log'])assert.ok(doc.paths[route]);
  const collection=JSON.parse(fs.readFileSync('postman/HQI-S01.postman_collection.json','utf8'));assert.ok(collection.item.length>=15);const flatten=items=>items.flatMap(item=>item.item?flatten(item.item):[item]);for(const item of flatten(collection.item)){const route=item.request.url.replace('{{baseUrl}}','/api/v1').replace(/\{\{(?:hotelId|departmentId|userId|fileId|importBatchId)\}\}/g,'{id}');assert.ok(doc.paths[route]?.[item.request.method.toLowerCase()],`Postman route missing from Swagger: ${item.name}`);}
  await stop();await start();const persisted=await call('/hotels',{token:admin});assert.ok(persisted.some(h=>h.id===hotel1.id&&h.name==='اختبار فندق محدّث'));
  const pathEnv=`C:\\xampp\\mysql\\bin;${process.env.PATH}`; const backupEnv={PATH:pathEnv,MYSQL_PWD:env.DB_PASSWORD||''};
  run('pwsh',['-NoProfile','-File','scripts/backup.ps1','-OutputFile',backup],backupEnv);
  run('pwsh',['-NoProfile','-File','scripts/restore.ps1','-InputFile',backup,'-ConfirmDatabase',restoreName],{...backupEnv,DB_NAME:restoreName});
  const [original]=await connection.query(`SELECT COUNT(*) n FROM \`${dbName}\`.users`);const [restored]=await connection.query(`SELECT COUNT(*) n FROM \`${restoreName}\`.users`);assert.equal(original[0].n,restored[0].n);
  const [unicode]=await connection.query(`SELECT name FROM \`${restoreName}\`.hotels WHERE id=?`,[hotel1.id]);assert.equal(unicode[0].name,'اختبار فندق محدّث');
  await call('/auth/logout',{method:'POST',token:admin,expected:201});await call('/auth/me',{token:admin,expected:401});
  console.log('PASS: migrations, idempotent seeds, UTC integration, auth, rotation/replay, forced password, RBAC, user CRUD, hotel/department isolation, protected files, audit, Swagger, collection, restart, backup and restore');
 } finally {
  await stop();if(connection){if(madeRestore)await connection.query(`DROP DATABASE \`${restoreName}\``);if(madeDb)await connection.query(`DROP DATABASE \`${dbName}\``);await connection.end();}
  fs.rmSync(tempDir,{recursive:true,force:true});
 }
})().catch(e=>{console.error('FAIL:',e.message);process.exitCode=1;});
