import { Controller, Get, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiTags, ApiOkResponse } from '@nestjs/swagger';
import { Require } from '../../common/decorators/access.decorator';
import { MetricsQueryDto,ReportQueryDto,KpiQueryDto } from './metrics.dto';
import { ReportsService } from './reports.service';
import { MetricsService } from './metrics.service';
import { KpiService } from './kpi.service';
import { Response } from 'express';
import { TrainingMetricsEnvelopeDto } from './training-metrics.dto';
import { TrainingMetricsService } from './training-metrics.service';
import { TrainingPlanFiltersDto } from '../training-plan/dto/training-plan.dto';
@ApiBearerAuth() @ApiTags('Metrics and reports') @Controller() export class MetricsController {
 constructor(private readonly service:MetricsService,private readonly reports:ReportsService,private readonly kpi:KpiService,private readonly training:TrainingMetricsService){}
 @Get('metrics/training') @Require('training.plan.read') @ApiOkResponse({type:TrainingMetricsEnvelopeDto,description:'Published plan counts, overdue, completed, execution percentage (null without eligible plans), and authorized report count. Scoped to hotel and department. Month filters scheduled date; no SOP audit records.'}) @ApiOperation({summary:'Actual monthly training KPIs'}) trainingMetrics(@Req() r:any,@Query() f:TrainingPlanFiltersDto){return this.training.get(r.user,f);}
 @Get('reports/training') @Require('training.report.read') @ApiOkResponse({type:TrainingMetricsEnvelopeDto,description:'Training plan summary for authorized training report readers.'}) @ApiOperation({summary:'Actual monthly training report summary'}) trainingReport(@Req() r:any,@Query() f:TrainingPlanFiltersDto){return this.training.get(r.user,f,true);}
 @Get('metrics/kpi') @Require('metrics.read') @ApiOperation({summary:'Hotel-scoped KPI history and current hotel aggregates'}) history(@Req() r:any,@Query() f:KpiQueryDto){return this.kpi.get(r.user,f);}
 @Get('metrics') @Require('metrics.read') @ApiOkResponse({description:'Scoped aggregates; unauthorized source sections are null. Dates use Asia/Riyadh.'}) @ApiOperation({summary:'Scoped S05 KPI aggregates, by business date and hotel'}) metrics(@Req() r:any,@Query() f:MetricsQueryDto){return this.service.get(r.user,f);}
 @Get('reports/layout') @Require('reports.read') @ApiOperation({summary:'Weekly or monthly scoped report by hotel'}) layout(@Req() r:any,@Query() f:ReportQueryDto){return this.reports.layout(r.user,f);}
 @Get('reports/word') @Require('reports.read') @ApiProduces('application/vnd.openxmlformats-officedocument.wordprocessingml.document') @ApiOperation({summary:'Download scoped weekly or monthly Word report'}) async word(@Req() r:any,@Query() f:ReportQueryDto,@Res() res:Response){const buffer=await this.reports.word(r.user,f);res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.wordprocessingml.document');res.setHeader('Content-Disposition','attachment; filename="hqi-report.docx"');res.send(buffer);}
 @Get('reports/export') @Require('reports.read') @ApiOkResponse({description:'XLSX of authorized aggregate data.'}) @ApiProduces('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') @ApiOperation({summary:'Export the scoped reporting data as XLSX'}) async export(@Req() r:any,@Query() f:ReportQueryDto,@Res() res:Response){const buffer=await this.reports.spreadsheet(r.user,f);res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');res.setHeader('Content-Disposition','attachment; filename="hqi-report.xlsx"');res.send(buffer);}
 @Get('reports') @Require('reports.read') @ApiOkResponse({description:'Same scoped data for reporting, with hotel and date filters.'}) @ApiOperation({summary:'Scoped reporting data for a selected period'}) report(@Req() r:any,@Query() f:MetricsQueryDto){return this.service.get(r.user,f);}
}
