import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Hotel } from './entities/hotel.entity';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { HotelsController } from './hotels.controller';
import { HotelsService } from './hotels.service';
@Module({imports:[TypeOrmModule.forFeature([Hotel]),AuditLogsModule],controllers:[HotelsController],providers:[HotelsService]})
export class HotelsModule {}
