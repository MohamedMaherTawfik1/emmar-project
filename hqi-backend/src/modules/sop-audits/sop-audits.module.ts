import {Module} from '@nestjs/common';
import {TypeOrmModule} from '@nestjs/typeorm';
import {FilesModule} from '../files/files.module';
import {FileRecord} from '../files/entities/file-record.entity';
import {SopAudit} from './entities/sop-audit.entity';
import {SopAuditAnswer} from './entities/sop-audit-answer.entity';
import {SopAuditEvidence} from './entities/sop-audit-evidence.entity';
import {SopAuditsService} from './sop-audits.service';
import {SopAuditsController} from './sop-audits.controller';
import {SopAuditEnabledGuard} from './sop-audit-enabled.guard';
import {SopTestChecklistProvider} from './sop-test-checklist.provider';
@Module({imports:[TypeOrmModule.forFeature([SopAudit,SopAuditAnswer,SopAuditEvidence,FileRecord]),FilesModule],controllers:[SopAuditsController],providers:[SopAuditsService,SopAuditEnabledGuard,SopTestChecklistProvider]}) export class SopAuditsModule {}
