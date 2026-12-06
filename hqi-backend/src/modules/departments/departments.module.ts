import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Department } from './entities/department.entity';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { DepartmentsController } from './departments.controller';
import { DepartmentsService } from './departments.service';
@Module({imports:[TypeOrmModule.forFeature([Department]),AuditLogsModule],controllers:[DepartmentsController],providers:[DepartmentsService]})
export class DepartmentsModule {}
