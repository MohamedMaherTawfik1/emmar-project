import {Module} from '@nestjs/common';
import {TypeOrmModule} from '@nestjs/typeorm';
import {FilesModule} from '../files/files.module';
import {FileRecord} from '../files/entities/file-record.entity';
import {TrainingPlan} from '../training-plan/entities/training-plan.entity';
import {TrainingReport} from './entities/training-report.entity';
import {TrainingReportEvidence} from './entities/training-report-evidence.entity';
import {TrainingReportsController} from './training-reports.controller';
import {TrainingReportsService} from './training-reports.service';
@Module({imports:[TypeOrmModule.forFeature([TrainingReport,TrainingReportEvidence,TrainingPlan,FileRecord]),FilesModule],controllers:[TrainingReportsController],providers:[TrainingReportsService]})
export class TrainingReportsModule {}
