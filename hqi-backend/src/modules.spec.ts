import { Global, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import request from 'supertest';
import { DataSource } from 'typeorm';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { HotelsModule } from './modules/hotels/hotels.module';
import { DepartmentsModule } from './modules/departments/departments.module';
import { FilesModule } from './modules/files/files.module';
import { AuditLogsModule } from './modules/audit-logs/audit-logs.module';
import { HealthModule } from './modules/health/health.module';
import { UsersService } from './modules/users/users.service';
import { AuthService } from './modules/auth/auth.service';
import { FilesService } from './modules/files/files.service';

const fakeSource = { entityMetadatas: [], options: { type: 'mysql' }, getRepository: () => ({}) };
@Global() @Module({providers:[{provide:DataSource,useValue:fakeSource}],exports:[DataSource]}) class FakeDatabaseModule {}
describe('domain module dependency injection',()=>{
 it('compiles all S01 modules without a database connection',async()=>{
  const module = await Test.createTestingModule({imports:[FakeDatabaseModule,AuthModule,UsersModule,RolesModule,PermissionsModule,HotelsModule,DepartmentsModule,FilesModule,AuditLogsModule,HealthModule]}).compile();
  expect(module.get(AuthService)).toBeDefined(); expect(module.get(UsersService)).toBeDefined(); expect(module.get(FilesService)).toBeDefined();
  const app=module.createNestApplication(); app.setGlobalPrefix('api/v1'); await app.init();
  const health=await request(app.getHttpServer()).get('/api/v1/health'); expect(health.status).toBe(200); expect(health.body).toEqual({data:{status:'ok'}});
  const protectedRoute=await request(app.getHttpServer()).get('/api/v1/users'); expect(protectedRoute.status).toBe(401);
  const document=SwaggerModule.createDocument(app,new DocumentBuilder().addBearerAuth().build());
  for(const path of ['/api/v1/auth/login','/api/v1/users','/api/v1/hotels','/api/v1/departments','/api/v1/roles','/api/v1/files','/api/v1/files/{id}','/api/v1/audit-log']) expect(document.paths[path]).toBeDefined();
  expect(document.paths['/api/v1/files'].post?.requestBody).toBeDefined();
  await app.close();
 });
});
