import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SecurityGuard } from '../../common/guards/security.guard';
import { User } from '../users/entities/user.entity';
import { UserHotel } from '../users/entities/user-hotel.entity';
import { Session } from './entities/session.entity';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
@Module({imports:[TypeOrmModule.forFeature([User,UserHotel,Session]),JwtModule.register({}),AuditLogsModule,PermissionsModule],controllers:[AuthController],providers:[AuthService,{provide:APP_GUARD,useClass:SecurityGuard}]})
export class AuthModule {}
