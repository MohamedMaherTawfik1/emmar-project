import { CanActivate, ExecutionContext, Injectable, UnauthorizedException, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RolePermission } from '../../modules/permissions/entities/role-permission.entity';
import { Session } from '../../modules/auth/entities/session.entity';
import { User } from '../../modules/users/entities/user.entity';
import { UserHotel } from '../../modules/users/entities/user-hotel.entity';
import { Principal } from '../interfaces/principal';
import { MANAGER_ALLOWED_PERMISSIONS } from '../utils/role-policy';
@Injectable() export class SecurityGuard implements CanActivate {
 constructor(private reflector:Reflector, private jwt:JwtService, @InjectRepository(User) private users:Repository<User>, @InjectRepository(Session) private sessions:Repository<Session>, @InjectRepository(UserHotel) private hotels:Repository<UserHotel>, @InjectRepository(RolePermission) private perms:Repository<RolePermission>) {}
 async canActivate(ctx:ExecutionContext):Promise<boolean> {
  if (this.reflector.getAllAndOverride<boolean>('public',[ctx.getHandler(),ctx.getClass()])) return true;
  const req=ctx.switchToHttp().getRequest(); const auth=String(req.headers.authorization || '');
  if (!auth.startsWith('Bearer ')) throw new UnauthorizedException();
  let payload:any; try { payload=await this.jwt.verifyAsync(auth.slice(7),{secret:process.env.JWT_SECRET,algorithms:['HS256']}); } catch { throw new UnauthorizedException(); }
  if (payload.typ !== 'access' || typeof payload.sub !== 'string' || typeof payload.sid !== 'string') throw new UnauthorizedException();
  const user=await this.users.findOneBy({id:payload.sub,active:true}); const session=await this.sessions.findOneBy({id:payload.sid,userId:payload.sub});
  if (!user || !session || session.revokedAt || session.expiresAt <= new Date()) throw new UnauthorizedException();
  const hotelIds=(await this.hotels.findBy({userId:user.id})).map(x=>x.hotelId);
  const permissions=(await this.perms.findBy({roleId:user.roleId})).map(x=>x.permissionId).filter(id=>user.roleId!=='manager'||MANAGER_ALLOWED_PERMISSIONS.includes(id));
  const principal:Principal={id:user.id,name:user.name,email:user.email,sessionId:session.id,roleId:user.roleId,departmentId:user.departmentId,globalScope:user.globalScope && ['admin','quality'].includes(user.roleId),hotelIds,permissions,mustChange:user.mustChange}; req.user=principal;
  if (user.mustChange && !this.reflector.getAllAndOverride<boolean>('allowChange',[ctx.getHandler(),ctx.getClass()])) throw new ForbiddenException('Password change required');
  const permission=this.reflector.getAllAndOverride<string>('permission',[ctx.getHandler(),ctx.getClass()]);
  if (!permission || !permissions.includes(permission)) throw new ForbiddenException();
  return true;
 }
}
