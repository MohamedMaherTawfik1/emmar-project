import { Controller, Get, Query, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Require } from '../../common/decorators/access.decorator';
import { AuditLogsService } from './audit-logs.service';
@ApiBearerAuth() @ApiTags('Audit') @Controller('audit-log') export class AuditController {
 constructor(private readonly service:AuditLogsService) {}
 @Get() @Require('audit.read') async list(@Req() req:any,@Query('page') pg:any,@Query('hotelId') hotelId?:string) {return this.service.list(req.user,pg,hotelId);}
}
