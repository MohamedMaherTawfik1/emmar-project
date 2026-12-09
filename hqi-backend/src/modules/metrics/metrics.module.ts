import { TrainingMetricsService } from './training-metrics.service';
import { KpiService } from './kpi.service';
import { Module } from '@nestjs/common';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';
import { ReportsService } from './reports.service';
@Module({controllers:[MetricsController],providers:[MetricsService,ReportsService,KpiService,TrainingMetricsService]}) export class MetricsModule {}
