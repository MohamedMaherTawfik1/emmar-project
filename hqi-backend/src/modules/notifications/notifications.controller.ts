import { Controller, Get, Param, Post, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Require } from '../../common/decorators/access.decorator';
import { NotificationsService } from './notifications.service';
@ApiBearerAuth() @ApiTags('Notifications') @Controller('notifications') export class NotificationsController {
 constructor(private readonly service:NotificationsService){}
 @Get() @Require('self') @ApiOperation({summary:'List authorized complaint alerts and unread count'}) list(@Req() req:any){return this.service.list(req.user);}
 @Post(':id/read') @Require('self') @ApiOperation({summary:'Mark an authorized alert read'}) read(@Req() req:any,@Param('id') id:string){return this.service.read(req.user,id);}
}
