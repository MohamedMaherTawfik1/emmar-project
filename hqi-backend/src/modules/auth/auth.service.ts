import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import * as argon2 from 'argon2';
import { randomUUID } from 'crypto';
import { Session } from './entities/session.entity';
import { User } from '../users/entities/user.entity';
import { Principal } from '../../common/interfaces/principal';
import { LoginDto } from './dto/login.dto';
import { PasswordDto } from './dto/password.dto';
import { AuditService } from '../audit-logs/audit.service';
const DUMMY_HASH='$argon2id$v=19$m=65536,t=3,p=4$TELQJtdeXB6iN60Dz1CwVw$5uDxOUF3ppQjt7ycSsjcnv9zhO4NpzntcU5rvnmYGOY';
@Injectable() export class AuthService {
 constructor(@InjectRepository(User) private users:Repository<User>, private db:DataSource, private jwt:JwtService, private audit:AuditService) {}
 async profile(p:Principal){const rows=p.departmentId?await this.db.query('SELECT name FROM departments WHERE id=?',[p.departmentId]):[];return {...p,departmentName:rows[0]?.name??null};}
 private async tokens(userId:string,sessionId:string) { const accessToken=await this.jwt.signAsync({sub:userId,sid:sessionId,typ:'access'},{secret:process.env.JWT_SECRET,algorithm:'HS256',expiresIn:'15m'}); const refreshToken=await this.jwt.signAsync({sub:userId,sid:sessionId,typ:'refresh',jti:randomUUID()},{secret:process.env.REFRESH_SECRET,algorithm:'HS256',expiresIn:'7d'}); return {accessToken,refreshToken,tokenType:'Bearer',expiresIn:900}; }
 async login(dto:LoginDto) {
  const user=await this.users.createQueryBuilder('u').addSelect('u.passwordHash').where('u.email = :email',{email:dto.email.trim().toLowerCase()}).getOne();
  const verified=await argon2.verify(user?.passwordHash || DUMMY_HASH,dto.password);
  if (!user || !user.active || !verified) throw new UnauthorizedException('Invalid credentials');
  const id=randomUUID(), tokens=await this.tokens(user.id,id); await this.db.getRepository(Session).save({id,userId:user.id,refreshHash:await argon2.hash(tokens.refreshToken,{type:argon2.argon2id}),expiresAt:new Date(Date.now()+7*86400000),revokedAt:null});
  await this.audit.record(user.id,'auth.login',user.id); return tokens;
 }
 async refresh(token:string) {
  let payload:any; try { payload=await this.jwt.verifyAsync(token,{secret:process.env.REFRESH_SECRET,algorithms:['HS256']}); } catch { throw new UnauthorizedException(); }
  if (payload.typ!=='refresh' || typeof payload.sid!=='string' || typeof payload.sub!=='string') throw new UnauthorizedException();
  const result=await this.db.transaction(async manager=>{ const repo=manager.getRepository(Session); const session=await repo.createQueryBuilder('s').addSelect('s.refreshHash').setLock('pessimistic_write').where('s.id = :id AND s.userId = :userId',{id:payload.sid,userId:payload.sub}).getOne();
   const user=await manager.getRepository(User).findOneBy({id:payload.sub,active:true});
   if (!session || !user || session.revokedAt || session.expiresAt<=new Date()) return null;
   if (!(await argon2.verify(session.refreshHash,token))) {session.revokedAt=new Date();await repo.save(session);return null;}
   const tokens=await this.tokens(user.id,session.id); session.refreshHash=await argon2.hash(tokens.refreshToken,{type:argon2.argon2id}); await repo.save(session); return tokens;
  }); if (!result) throw new UnauthorizedException(); return result;
 }
 async logout(p:Principal) { await this.db.getRepository(Session).update({id:p.sessionId,userId:p.id},{revokedAt:new Date()}); await this.audit.record(p.id,'auth.logout',p.id); }
 async password(p:Principal,dto:PasswordDto) { const user=await this.users.createQueryBuilder('u').addSelect('u.passwordHash').where('u.id = :id',{id:p.id}).getOne(); if (!user || !await argon2.verify(user.passwordHash,dto.currentPassword)) throw new UnauthorizedException('Invalid credentials'); const hash=await argon2.hash(dto.newPassword,{type:argon2.argon2id}); await this.db.transaction(async m=>{await m.getRepository(User).update(p.id,{passwordHash:hash,mustChange:false}); await m.getRepository(Session).update({userId:p.id},{revokedAt:new Date()});}); await this.audit.record(p.id,'auth.password',p.id); }
}
