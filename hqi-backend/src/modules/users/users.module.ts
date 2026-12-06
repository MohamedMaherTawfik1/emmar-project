import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity';
import { UserHotel } from './entities/user-hotel.entity';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
@Module({imports:[TypeOrmModule.forFeature([User,UserHotel]),AuditLogsModule],controllers:[UsersController],providers:[UsersService]})
export class UsersModule {}
