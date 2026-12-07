import { Module } from '@nestjs/common';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';
import { ReportsService } from './reports.service';
@Module({controllers:[MetricsController],providers:[MetricsService,ReportsService]}) export class MetricsModule {}
