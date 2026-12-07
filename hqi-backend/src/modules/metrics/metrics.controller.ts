import { Controller, Get, Query, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiProduces, ApiTags, ApiOkResponse } from '@nestjs/swagger';
import { Require } from '../../common/decorators/access.decorator';
import { MetricsQueryDto } from './metrics.dto';
import { MetricsService } from './metrics.service';
import { Response } from 'express';
@ApiBearerAuth() @ApiTags('Metrics and reports') @Controller() export class MetricsController {
 constructor(private readonly service:MetricsService){}
 @Get('metrics') @Require('self') @ApiOkResponse({description:'Scoped aggregates; unauthorized source sections are null. Dates use Asia/Riyadh.'}) @ApiOperation({summary:'Scoped S05 KPI aggregates, by business date and hotel'}) metrics(@Req() r:any,@Query() f:MetricsQueryDto){return this.service.get(r.user,f);}
 @Get('reports/export') @Require('self') @ApiOkResponse({description:'XLSX of authorized aggregate data.'}) @ApiProduces('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet') @ApiOperation({summary:'Export the scoped reporting data as XLSX'}) async export(@Req() r:any,@Query() f:MetricsQueryDto,@Res() res:Response){const buffer=await this.service.spreadsheet(r.user,f);res.setHeader('Content-Type','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');res.setHeader('Content-Disposition','attachment; filename="hqi-report.xlsx"');res.send(buffer);}
 @Get('reports') @Require('self') @ApiOkResponse({description:'Same scoped data for reporting, with hotel and date filters.'}) @ApiOperation({summary:'Scoped reporting data for a selected period'}) report(@Req() r:any,@Query() f:MetricsQueryDto){return this.service.get(r.user,f);}
}
