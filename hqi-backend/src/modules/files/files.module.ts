import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FileRecord } from './entities/file-record.entity';
import { Hotel } from '../hotels/entities/hotel.entity';
import { Department } from '../departments/entities/department.entity';
import { AuditLogsModule } from '../audit-logs/audit-logs.module';
import { FilesController } from './files.controller';
import { FilesService } from './files.service';
@Module({imports:[TypeOrmModule.forFeature([FileRecord,Hotel,Department]),AuditLogsModule],controllers:[FilesController],providers:[FilesService],exports:[FilesService]})
export class FilesModule {}
