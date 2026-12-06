import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog } from './entities/audit-log.entity';
import { AuditController } from './audit-logs.controller';
import { AuditLogsService } from './audit-logs.service';
import { AuditService } from './audit.service';
@Module({imports:[TypeOrmModule.forFeature([AuditLog])],controllers:[AuditController],providers:[AuditLogsService,AuditService],exports:[AuditService]})
export class AuditLogsModule {}
